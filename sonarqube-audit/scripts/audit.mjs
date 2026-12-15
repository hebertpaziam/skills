#!/usr/bin/env node
// SonarQube Audit - orquestrador.
//   node audit.mjs detect <projeto>                     -> JSON com o modo, o Java (bytecode/build) e o servidor
//   node audit.mjs scan   <projeto> [opções]            -> executa análise, imprime {"issues": <issues.json>, "rules": <rules.json>}
//   node audit.mjs render <projeto> --issues <arq> [--enrich <arq>]  -> grava o relatório
// Opções (scan): --mode docker|server|approximate  --keep  --port N  --scanner-timeout <min>
//   --build-java   compila o projeto Java (sem testes) quando falta bytecode (só com autorização do usuário)
//   --publish | --no-scan   (modo servidor, obrigatório): publica uma nova análise | usa a última análise existente
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_PORT, LOCK_FILE, SCANNER_TIMEOUT_MS, WORK_ROOT } from "./lib/config.mjs";
import { dockerStatus, ensureServer, runScanner, shouldStop, stopServer } from "./lib/docker.mjs";
import { detectJava, runJavaBuild } from "./lib/java-build.mjs";
import { acquireLock } from "./lib/lock.mjs";
import { dockerHostUrl } from "./lib/scanner-props.mjs";
import { runNpmScanner } from "./lib/scanner-npm.mjs";
import { JS_TS_EXT, detectLanguages, runEslintFallback } from "./lib/fallback-eslint.mjs";
import { computeDiff } from "./lib/diff.mjs";
import { fileOf, normalizeSonar } from "./lib/normalize.mjs";
import { renderReport } from "./lib/render.mjs";
import { buildRulesSummary } from "./lib/rules-summary.mjs";
import { SonarClient, bootstrap, parseSonarDate, ratingsFrom, revokeToken } from "./lib/sonar-api.mjs";
import { AuditError, log, readJson, readProperties, resolveProjectKey, run, scanExclusions } from "./lib/util.mjs";

const [cmd, projectArg, ...rest] = process.argv.slice(2);
const opt = (name) => { const i = rest.indexOf(`--${name}`); return i >= 0 ? rest[i + 1] : undefined; };
const flag = (name) => rest.includes(`--${name}`);

function usage() {
  process.stderr.write("Uso: node audit.mjs <detect|scan|render> <projeto> [opções]\n");
  process.exit(2);
}
if (!cmd || !projectArg) usage();

const projectRoot = path.resolve(projectArg);
const projectName = path.basename(projectRoot);
const reportsDir = path.join(projectRoot, "sonarqube-reports");

function detectMode(files) {
  const forced = opt("mode");
  const hasJsTs = files.some((f) => JS_TS_EXT.has(path.extname(f).slice(1).toLowerCase()));
  const notes = [];
  const serverOk = Boolean(process.env.SONAR_URL && process.env.SONAR_TOKEN);
  const dk = dockerStatus();
  if (!dk.ok) notes.push(`Docker indisponível: ${dk.reason}`);
  const npmOk = run("npm", ["--version"]).status === 0;

  let mode = forced;
  if (!mode) mode = serverOk ? "server" : dk.ok ? "docker" : "approximate";
  if (mode === "server" && !serverOk) throw new AuditError("modo server exige as variáveis SONAR_URL e SONAR_TOKEN");
  if (mode === "docker" && !dk.ok) throw new AuditError(`modo docker indisponível: ${dk.reason}`);
  if (mode === "approximate") {
    if (!npmOk) throw new AuditError("nenhum modo disponível: instale o Docker (recomendado) ou o Node.js com npm para o modo aproximado");
    if (!hasJsTs) throw new AuditError("nenhum modo disponível: sem Docker/servidor o modo aproximado só analisa JS/TS e o projeto não possui esses arquivos. Habilite o Docker.");
  }
  return { mode, notes };
}

// Informações para o agente perguntar ao usuário antes de ações com efeito colateral.
async function detect() {
  const { files } = detectLanguages(projectRoot);
  const { mode, notes } = detectMode(files);
  const out = { mode, notes };
  if (mode !== "approximate") {
    const j = detectJava(projectRoot, files);
    if (j.has_java) {
      out.java = { has_java: true, binaries: j.binaries, build: j.build && { tool: j.build.tool, command: j.build.command, wrapper: j.build.wrapper } };
      if (j.binaries === "missing" && !j.build && j.note) notes.push(`Java sem bytecode e sem como compilar: ${j.note}`);
    }
  }
  if (mode === "server") {
    const key = resolveProjectKey({ root: projectRoot, mode });
    let last = null;
    try { last = (await new SonarClient(process.env.SONAR_URL, { token: process.env.SONAR_TOKEN }).analysisDates(key, 1))[0] ?? null; } catch { /* servidor inacessível: a pergunta segue sem a data */ }
    out.server = { url: process.env.SONAR_URL, project_key: key, last_analysis: last };
  }
  process.stdout.write(JSON.stringify(out) + "\n");
}

// Estado do Java para o scan e para o relatório (meta.java_build: not_needed | skipped | success | failed).
function prepareJava(files, meta) {
  const j = detectJava(projectRoot, files);
  const state = { hasJava: j.has_java, binaries: j.binaryDirs, libraries: [] };
  meta.java_build = "not_needed";
  if (!j.has_java || j.binaries === "present") return state;
  if (!flag("build-java")) { meta.java_build = "skipped"; return state; }
  if (!j.build) { // pediram para compilar mas não há como
    meta.java_build = "failed";
    meta.java_build_error = j.note;
    log(`não foi possível compilar: ${j.note}`);
    return state;
  }
  meta.java_build_command = j.build.command;
  const r = runJavaBuild(projectRoot, j.build);
  if (r.status === "success") {
    meta.java_build = "success";
    meta.java_libraries = r.libraries.length;
    state.binaries = r.binaryDirs;
    state.libraries = r.libraries;
  } else {
    meta.java_build = "failed";
    meta.java_build_error = r.error;
    log(`o build falhou; o scan segue sem bytecode:\n${r.error}`);
  }
  return state;
}

async function scan() {
  const { files, counts } = detectLanguages(projectRoot);
  const { mode, notes } = detectMode(files);
  for (const n of notes) log(n);
  log(`modo de análise: ${mode}`);
  const projectKey = resolveProjectKey({ root: projectRoot, mode });
  const meta = { mode, timestamp: new Date().toISOString(), project_root: projectRoot, project_key: projectKey };
  let issues, hotspots, rules = {}, history; // history: undefined = sem histórico (aproximado), null = 1ª análise

  if (mode === "approximate") {
    const r = runEslintFallback(projectRoot, files);
    ({ issues, hotspots } = r);
    meta.files_analyzed = r.analyzedFiles;
    meta.fallback_map = r.plugin;
    meta.unmapped_rules = r.unmappedRules;
    meta.languages = ["JavaScript/TypeScript"];
    meta.not_analyzed = Object.entries(counts)
      .filter(([ext]) => !JS_TS_EXT.has(ext)).map(([ext, count]) => ({ ext, count }))
      .sort((a, b) => b.count - a.count).slice(0, 15);
    for (const x of [...issues, ...hotspots]) rules[x.rule] ||= { name: x.eslintRule || x.rule };
  } else {
    let client, srv, session, releaseLock;
    const keep = flag("keep");
    const publish = flag("publish");
    const minutes = Number(opt("scanner-timeout"));
    const timeoutMs = minutes > 0 ? minutes * 60000 : SCANNER_TIMEOUT_MS;
    try {
      let sc = null; // resultado do scanner (null: nenhum scan nesta execução)
      // Insumos do scanner (só quando esta execução roda o scanner).
      const scanInputs = () => {
        const excl = scanExclusions(projectRoot);
        if (excl.skipped) log(`${excl.skipped} caminho(s) ignorado(s) pelo git têm vírgula ou curinga no nome e não foram excluídos do scan`);
        const projectProps = readProperties(path.join(projectRoot, "sonar-project.properties"));
        meta.exclusions_source = excl.source;
        meta.project_properties = Object.keys(projectProps).length > 0;
        const java = prepareJava(files, meta);
        return { projectRoot, projectKey, hasJava: java.hasJava, projectProps, exclusions: excl.globs, java, timeoutMs };
      };
      const javaState = (i) => (!i.hasJava ? "n/a" : i.java.binaries.length || "sonar.java.binaries" in i.projectProps ? "project" : "empty");

      if (mode === "server") {
        if (publish === flag("no-scan")) {
          let last = null;
          try { last = (await new SonarClient(process.env.SONAR_URL, { token: process.env.SONAR_TOKEN }).analysisDates(projectKey, 1))[0] ?? null; } catch { /* sem data na mensagem */ }
          throw new AuditError(publish
            ? "use apenas um de --publish ou --no-scan"
            : `o modo servidor exige escolher: --publish (executa o scanner e publica uma nova análise em ${process.env.SONAR_URL}, substituindo a análise atual do projeto ${projectKey}) ` +
              `ou --no-scan (usa a última análise existente${last ? `, de ${last}` : ""}).`);
        }
        client = new SonarClient(process.env.SONAR_URL, { token: process.env.SONAR_TOKEN });
        meta.server_scan = publish ? "published" : "last-analysis";
        if (!publish) {
          meta.analysis_date = (await client.analysisDates(projectKey, 1))[0] ?? null;
          if (!meta.analysis_date) throw new AuditError(`o projeto ${projectKey} não tem nenhuma análise no servidor; use --publish para analisar agora.`);
        } else {
          const inputs = scanInputs();
          if (dockerStatus().ok) {
            const h = dockerHostUrl(process.env.SONAR_URL);
            sc = runScanner({ ...inputs, token: process.env.SONAR_TOKEN, hostUrl: h.url, network: null, addHost: h.addHost });
          } else {
            sc = runNpmScanner({ ...inputs, token: process.env.SONAR_TOKEN, hostUrl: process.env.SONAR_URL });
          }
          meta.java_binaries = javaState(inputs);
        }
      } else {
        releaseLock = await acquireLock(LOCK_FILE, { projectRoot });
        srv = await ensureServer(Number(opt("port")) || DEFAULT_PORT);
        session = await bootstrap(srv.baseUrl, projectKey, projectName);
        client = new SonarClient(srv.baseUrl, { token: session.token });
        const inputs = scanInputs();
        sc = runScanner({ ...inputs, token: session.token });
        meta.java_binaries = javaState(inputs);
      }
      if (sc) {
        if (sc.ceTaskId) await client.waitForTask(sc.ceTaskId);
        else await client.waitForProjectIdle(projectKey, sc.startedAt);
      }
      meta.sonar_version = await client.version();
      const key = meta.project_key;
      const col = await client.fetchIssues(key);
      const rawHotspots = await client.fetchHotspots(key);
      ({ issues, hotspots } = normalizeSonar({ issues: col.issues, hotspots: rawHotspots, projectKey: key }));
      meta.truncated = col.truncated;
      // histórico vem do Sonar: baseline = análise anterior à mais recente
      const dates = await client.analysisDates(key, 2);
      if (mode === "server" && publish) meta.analysis_date = dates[0] || null;
      if (dates.length >= 2) {
        const closed = await client.fetchClosedSince(key, parseSonarDate(dates[1]));
        history = {
          baseline: dates[1],
          closed: closed.map((x) => ({ key: x.key, rule: x.rule, file: fileOf(x.component, key), line: x.line ?? x.textRange?.startLine ?? null, resolution: x.resolution })),
        };
      } else history = null;
      const m = await client.measures(key);
      meta.files_analyzed = m.files ? Number(m.files) : null;
      meta.ratings = ratingsFrom(m);
      meta.languages = (m.ncloc_language_distribution || "").split(";").map((s) => s.split("=")[0]).filter(Boolean);
      for (const r of new Set([...issues, ...hotspots].map((x) => x.rule))) {
        rules[r] = (await client.ruleInfo(r)) || { name: r };
      }
    } finally {
      if (session) await revokeToken(session.admin, session.tokenName).catch(() => log("aviso: não foi possível revogar o token desta execução"));
      if (srv && shouldStop({ startedByUs: srv.startedByUs, keep })) stopServer();
      releaseLock?.();
    }
  }

  const out = path.join(WORK_ROOT, projectKey);
  fs.mkdirSync(out, { recursive: true });
  const file = path.join(out, "issues.json");
  fs.writeFileSync(file, JSON.stringify({ meta, issues, hotspots, rules, history }, null, 2));
  const rulesFile = path.join(out, "rules.json");
  fs.writeFileSync(rulesFile, JSON.stringify(buildRulesSummary({ issues, hotspots, rules }), null, 2));
  log(`${issues.length} issues, ${hotspots.length} hotspots`);
  process.stdout.write(`${JSON.stringify({ issues: file, rules: rulesFile })}\n`);
}

function validateEnrich(e) {
  if (e == null || typeof e !== "object") throw new AuditError("arquivo de enriquecimento inválido (esperado objeto JSON)");
  const clean = {};
  if (e.rules && typeof e.rules === "object") clean.rules = e.rules;
  if (Array.isArray(e.glossario)) clean.glossario = e.glossario.filter((g) => g?.termo && g?.significado);
  if (typeof e.prompt === "string" && e.prompt.trim()) clean.prompt = e.prompt;
  return clean; // só texto: contagens/issues nunca vêm do enriquecimento
}

function render() {
  const issuesFile = opt("issues");
  if (!issuesFile) throw new AuditError("render exige --issues <arquivo>");
  const data = readJson(issuesFile);
  const enrich = opt("enrich") ? validateEnrich(readJson(opt("enrich"))) : {};
  const diff = computeDiff(data);
  const missing = [...new Set([...data.issues, ...data.hotspots].map((x) => x.rule))].filter((r) => !enrich.rules?.[r]?.como_corrigir);
  if (missing.length) process.stderr.write(`AVISO: ${missing.length} regra(s) sem como_corrigir: ${missing.join(", ")}\n`);

  const now = new Date();
  const p = (n) => String(n).padStart(2, "0");
  const date = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
  const stamp = `${date}T${p(now.getHours())}${p(now.getMinutes())}${p(now.getSeconds())}`;
  const fileName = `${projectName}_${stamp}.md`;
  const ctx = {
    projectName, date, fileName,
    hasOpenspec: fs.existsSync(path.join(projectRoot, "openspec")),
  };
  fs.mkdirSync(reportsDir, { recursive: true });
  fs.writeFileSync(path.join(reportsDir, fileName), renderReport({ data, diff, enrich, ctx }));
  process.stdout.write(`Relatório gerado: ${fileName}\n`);
}

// Ctrl+C/kill: sai pelo caminho normal de "exit", que libera o lock.
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => process.exit(sig === "SIGINT" ? 130 : 143));

try {
  if (cmd === "detect") await detect();
  else if (cmd === "scan") await scan();
  else if (cmd === "render") render();
  else usage();
} catch (e) {
  if (e instanceof AuditError) { process.stderr.write(`ERRO: ${e.message}\n`); process.exit(1); }
  throw e;
}
