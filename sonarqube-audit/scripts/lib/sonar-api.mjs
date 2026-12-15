// Cliente da API web do SonarQube (fetch nativo, Node >= 18).
import fs from "node:fs";
import crypto from "node:crypto";
import { ANALYSIS_TIMEOUT_MS, CONFIG_DIR, CREDENTIALS_FILE, POLL_MS, TOKEN_PREFIX } from "./config.mjs";
import { AuditError, fetchWithTimeout, isPidAlive, log, sleep } from "./util.mjs";

const PAGE = 500;
// Contagens + ratings (MQR e clássicos; o que o servidor não conhecer simplesmente não volta).
const MEASURE_KEYS = [
  "files", "ncloc", "ncloc_language_distribution",
  "software_quality_maintainability_rating", "software_quality_reliability_rating", "software_quality_security_rating",
  "sqale_rating", "reliability_rating", "security_rating", "security_review_rating",
].join(",");

// "1.0"|"1" -> "A" … "5.0" -> "E"; ausente/inválido -> null
export const ratingLetter = (v) => {
  const n = Math.round(Number(v));
  return v != null && n >= 1 && n <= 5 ? "ABCDE"[n - 1] : null;
};

// Ratings do projeto vindos do Sonar (MQR preferido; clássico como alternativa).
export function ratingsFrom(m) {
  return {
    maintainability: ratingLetter(m.software_quality_maintainability_rating ?? m.sqale_rating),
    reliability: ratingLetter(m.software_quality_reliability_rating ?? m.reliability_rating),
    security: ratingLetter(m.software_quality_security_rating ?? m.security_rating),
    security_review: ratingLetter(m.security_review_rating),
  };
}

// "2026-11-19T15:52:57+0000" -> epoch ms
export const parseSonarDate = (d) => Date.parse(String(d).replace(/([+-]\d\d)(\d\d)$/, "$1:$2"));
const MAX_WINDOW = 10000;
// Ordem do particionamento quando uma consulta passa de 10.000 issues.
const PARTITION_DIMS = ["severities", "types", "rules", "directories", "files"];

export class SonarClient {
  constructor(baseUrl, auth) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.auth = auth; // { token } | { login, password }
  }

  headers() {
    if (this.auth.token) return { Authorization: `Bearer ${this.auth.token}` };
    const b = Buffer.from(`${this.auth.login}:${this.auth.password}`).toString("base64");
    return { Authorization: `Basic ${b}` };
  }

  async request(method, pathname, params = {}, { raw = false, allow = [] } = {}) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) qs.set(k, String(v));
    const isGet = method === "GET";
    const url = `${this.baseUrl}${pathname}${isGet && qs.size ? `?${qs}` : ""}`;
    let res;
    for (let attempt = 1; ; attempt++) {
      try {
        res = await fetchWithTimeout(url, {
          method,
          headers: { ...this.headers(), ...(isGet ? {} : { "Content-Type": "application/x-www-form-urlencoded" }) },
          body: isGet ? undefined : qs.toString(),
        }, 60000);
        break;
      } catch (e) { // falha de rede transitória (ex.: "other side closed" durante o processamento do CE)
        if (attempt >= 4) throw new AuditError(`falha de rede em ${method} ${pathname}: ${e.cause?.code || e.message}`);
        await sleep(1500 * attempt);
      }
    }
    if (!res.ok && !allow.includes(res.status)) {
      throw new AuditError(`SonarQube API ${method} ${pathname} -> HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    }
    if (raw) return res;
    const text = await res.text();
    try { return text ? JSON.parse(text) : {}; } catch { return { _text: text, _status: res.status }; }
  }

  get(p, params, opts) { return this.request("GET", p, params, opts); }
  post(p, params, opts) { return this.request("POST", p, params, opts); }

  async version() {
    const res = await this.get("/api/server/version", {}, { raw: true });
    return (await res.text()).trim();
  }

  // ----- coleta -----------------------------------------------------------
  // Coleta todas as issues abertas. -> { issues, total, truncated }, truncated = false | { collected, total }.
  // O número coletado é sempre conferido contra o total informado pelo Sonar.
  async fetchIssues(projectKey) {
    const byKey = new Map();
    const total = await this.collect({ componentKeys: projectKey, resolved: "false" }, PARTITION_DIMS, byKey);
    const truncated = byKey.size < total ? { collected: byKey.size, total } : false;
    if (truncated) log(`AVISO: coletadas ${byKey.size} de ${total} issues (o particionamento não conseguiu cobrir tudo)`);
    return { issues: [...byKey.values()], total, truncated };
  }

  // Pagina; acima de 10.000 resultados particiona pela próxima dimensão. Devolve o total desta consulta.
  async collect(filters, dims, byKey) {
    const first = await this.get("/api/issues/search", { ...filters, ps: PAGE, p: 1, facets: dims[0] });
    const total = first.paging.total;
    const add = (list) => { for (const i of list) byKey.set(i.key, i); };
    if (total <= MAX_WINDOW || !dims.length) {
      // Sem mais dimensões para particionar, só a janela de 10.000 é alcançável; a conferência final sinaliza o resto.
      add(first.issues);
      for (let p = 2; (p - 1) * PAGE < Math.min(total, MAX_WINDOW); p++) {
        add((await this.get("/api/issues/search", { ...filters, ps: PAGE, p })).issues);
      }
      return total;
    }
    const [dim, ...rest] = dims;
    const values = await this.partitionValues(dim, filters, first);
    if (!values?.length) return this.collect(filters, rest, byKey);
    log(`particionando issues por ${dim} (${values.length} valores)`);
    for (const v of values) await this.collect({ ...filters, [dim]: v }, rest, byKey);
    return total;
  }

  // Valores de uma dimensão que cobrem TODAS as issues da consulta, ou null se a dimensão não serve.
  // Facet completo (soma das contagens = total): usa os valores do facet. Facet truncado (limite de 100 valores):
  // diretórios e arquivos são enumerados por api/components/tree; outras dimensões (ex.: regras) são puladas.
  async partitionValues(dim, filters, first) {
    const vals = first.facets?.find((f) => f.property === dim)?.values || [];
    const covered = vals.reduce((a, v) => a + (v.count || 0), 0);
    if (vals.length && covered >= first.paging.total) return vals.map((v) => v.val);
    if (dim === "directories") return (await this.componentTree(filters.componentKeys, "DIR", "all")).map((c) => c.path);
    if (dim === "files") {
      const inDir = filters.directories;
      return (await this.componentTree(inDir ? `${filters.componentKeys}:${inDir}` : filters.componentKeys, "FIL", inDir ? "children" : "all")).map((c) => c.path);
    }
    return null;
  }

  // Componentes (DIR/FIL) do projeto, paginados (a API também limita a 10.000).
  async componentTree(component, qualifier, strategy) {
    const out = [];
    for (let p = 1; ; p++) {
      const page = await this.get("/api/components/tree", { component, qualifiers: qualifier, strategy, ps: PAGE, p }, { allow: [404] });
      out.push(...(page.components || []).filter((c) => c.path));
      if (!page.paging || p * PAGE >= Math.min(page.paging.total, MAX_WINDOW)) break;
    }
    return out;
  }

  async fetchHotspots(projectKey) {
    const out = [];
    for (let p = 1; ; p++) {
      const page = await this.get("/api/hotspots/search", { project: projectKey, ps: PAGE, p, status: "TO_REVIEW" });
      out.push(...page.hotspots);
      if (p * PAGE >= page.paging.total) break;
    }
    return out;
  }

  async ruleInfo(key) {
    const r = await this.get("/api/rules/show", { key }, { allow: [404] });
    if (!r.rule) return null;
    const text = (r.rule.mdDesc || r.rule.htmlDesc || (r.rule.descriptionSections || []).map((s) => s.content).join("\n") || "")
      .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 600);
    return { name: r.rule.name, type: r.rule.type, description: text };
  }

  async measures(projectKey) {
    const r = await this.get("/api/measures/component", { component: projectKey, metricKeys: MEASURE_KEYS }, { allow: [404] });
    const m = {};
    for (const x of r.component?.measures || []) m[x.metric] = x.value;
    return m;
  }

  // Datas das análises, da mais recente para a mais antiga.
  async analysisDates(projectKey, ps = 2) {
    const r = await this.get("/api/project_analyses/search", { project: projectKey, ps }, { allow: [404] });
    return (r.analyses || []).map((a) => a.date);
  }

  // Issues fechadas (FIXED/REMOVED) depois de `sinceMs`; pára de paginar ao passar do baseline.
  async fetchClosedSince(projectKey, sinceMs) {
    const out = [];
    for (let p = 1; ; p++) {
      const page = await this.get("/api/issues/search", {
        componentKeys: projectKey, resolved: "true", resolutions: "FIXED,REMOVED",
        s: "CLOSE_DATE", asc: "false", ps: PAGE, p,
      });
      let older = false;
      for (const i of page.issues) {
        if (i.closeDate && parseSonarDate(i.closeDate) > sinceMs) out.push(i); else older = true;
      }
      if (older || p * PAGE >= page.paging.total) break;
    }
    return out;
  }

  async waitForTask(ceTaskId, { pollMs = POLL_MS } = {}) {
    const deadline = Date.now() + ANALYSIS_TIMEOUT_MS;
    while (Date.now() < deadline) {
      const { task } = await this.get("/api/ce/task", { id: ceTaskId });
      if (task.status === "SUCCESS") return;
      if (task.status === "FAILED" || task.status === "CANCELED") {
        throw new AuditError(`processamento do relatório no SonarQube terminou com status ${task.status}`);
      }
      await sleep(pollMs);
    }
    throw new AuditError("timeout aguardando o processamento da análise no SonarQube");
  }

  // Sem o id da task: espera a task DESTA execução (submetida a partir de sinceMs) terminar.
  // Uma task SUCCESS anterior ao scan nunca é aceita, para não coletar o resultado antigo.
  async waitForProjectIdle(projectKey, sinceMs, { pollMs = POLL_MS } = {}) {
    const deadline = Date.now() + ANALYSIS_TIMEOUT_MS;
    const since = Math.floor(sinceMs / 1000) * 1000; // datas do Sonar têm precisão de segundos
    while (Date.now() < deadline) {
      const r = await this.get("/api/ce/component", { component: projectKey });
      const cur = r.current;
      const ours = cur && parseSonarDate(cur.submittedAt) >= since;
      if (ours && !r.queue?.length) {
        if (cur.status === "SUCCESS") return;
        if (cur.status === "FAILED" || cur.status === "CANCELED") {
          throw new AuditError(`processamento da análise no SonarQube terminou com status ${cur.status}`);
        }
      }
      await sleep(pollMs);
    }
    throw new AuditError("timeout aguardando o processamento da análise no SonarQube");
  }
}

// ---------------------------------------------------------------------------
// Credenciais do SonarQube local (fora do repositório do projeto).
// ---------------------------------------------------------------------------
function readCreds() {
  try { return JSON.parse(fs.readFileSync(CREDENTIALS_FILE, "utf8")); } catch { return {}; }
}

function writeCreds(c) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true, mode: 0o700 });
  fs.writeFileSync(CREDENTIALS_FILE, JSON.stringify(c, null, 2), { mode: 0o600 });
}

// Nome do token desta execução: único por processo, para que execuções não revoguem o token umas das outras.
export const tokenNameFor = (pid = process.pid, now = Date.now()) => `${TOKEN_PREFIX}-${pid}-${now}`;

// Tokens da skill que podem ser revogados: o nome fixo antigo ou de processos que não existem mais.
export function staleTokenNames(names, alive = isPidAlive) {
  return names.filter((n) => {
    if (n === TOKEN_PREFIX) return true;
    const m = new RegExp(`^${TOKEN_PREFIX}-(\\d+)-\\d+$`).exec(n);
    return Boolean(m) && !alive(Number(m[1]));
  });
}

// Bootstrap idempotente: senha admin, token e projeto. Retorna { token, tokenName, admin }.
// `admin` (cliente com a senha do admin) serve para revogar o token ao final: revokeToken(admin, tokenName).
export async function bootstrap(baseUrl, projectKey, projectName) {
  const creds = readCreds();
  let password = creds.password;
  let client = new SonarClient(baseUrl, { login: "admin", password: password || "admin" });

  const valid = async (c) => (await c.get("/api/authentication/validate", {}, { allow: [401] })).valid === true;

  if (!(password && (await valid(client)))) {
    const def = new SonarClient(baseUrl, { login: "admin", password: "admin" });
    if (await valid(def)) {
      password = `${crypto.randomBytes(18).toString("base64url")}aA1!`;
      await def.post("/api/users/change_password", { login: "admin", previousPassword: "admin", password });
      writeCreds({ ...creds, password });
      client = new SonarClient(baseUrl, { login: "admin", password });
      log("senha padrão do admin trocada (credenciais em ~/.config/sonarqube-audit/)");
    } else {
      throw new AuditError(
        "não foi possível autenticar como admin no SonarQube local (senha padrão alterada e credencial salva inválida).\n" +
        "Remova o container e os volumes `sonarqube-audit-*` (docker rm -f sonarqube-audit-server; docker volume rm sonarqube-audit-data sonarqube-audit-extensions sonarqube-audit-logs) e rode novamente.",
      );
    }
  }

  await client.post("/api/projects/create", { project: projectKey, name: projectName }, { allow: [400] });
  const existing = await client.get("/api/user_tokens/search", {}, { allow: [404] });
  for (const name of staleTokenNames((existing.userTokens || []).map((t) => t.name))) {
    await revokeToken(client, name);
  }
  const tokenName = tokenNameFor();
  const gen = await client.post("/api/user_tokens/generate", { name: tokenName, type: "USER_TOKEN" });
  return { token: gen.token, tokenName, admin: client };
}

export async function revokeToken(admin, name) {
  await admin.post("/api/user_tokens/revoke", { name }, { allow: [400, 404] });
}
