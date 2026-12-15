import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fixture, mockFetch, tmpDir } from "./helpers.mjs";

// Credenciais isoladas num diretório temporário: o teste nunca lê nem grava a home do usuário.
const CONFIG = tmpDir("sqa-config-");
process.env.SONARQUBE_AUDIT_CONFIG_DIR = CONFIG;
fs.writeFileSync(path.join(CONFIG, "credentials.json"), JSON.stringify({ password: "senha-de-teste" }));
const { SonarClient, bootstrap, revokeToken, staleTokenNames, tokenNameFor } = await import("../scripts/lib/sonar-api.mjs");

const client = () => new SonarClient("http://sonar.test", { token: "t" });

// ---- servidor sintético: issues com severidade/tipo/regra/diretório/arquivo, como o Sonar responde ----
// Facets limitados a 100 valores e janela de 10.000 resultados, iguais aos da API real.
const FIELD = { severities: "severity", types: "type", rules: "rule", directories: "dir", files: "path" };
function syntheticIssues(n, { dirs = 50, filesPerDir = 1, severities = 5, rules = 7 } = {}) {
  const sev = ["BLOCKER", "CRITICAL", "MAJOR", "MINOR", "INFO"].slice(0, severities);
  return Array.from({ length: n }, (_, i) => {
    const dir = `d${i % dirs}`;
    const path = `${dir}/F${Math.floor(i / dirs) % filesPerDir}.java`;
    return { key: `k${i}`, rule: `java:S${i % rules}`, severity: sev[i % sev.length], type: "CODE_SMELL", component: `p:${path}`, dir, path, message: "m" };
  });
}
function issuesHandler(all) {
  return (q) => {
    let list = all;
    for (const [param, field] of Object.entries(FIELD)) if (q[param]) list = list.filter((i) => i[field] === q[param]);
    const ps = Number(q.ps), p = Number(q.p || 1);
    if (p * ps > 10000 && ps > 1) return { status: 400, body: { errors: [{ msg: "Can return only the first 10000 results" }] } };
    const field = FIELD[q.facets];
    let facets = [];
    if (field) {
      const counts = new Map();
      for (const i of list) counts.set(i[field], (counts.get(i[field]) || 0) + 1);
      const values = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 100).map(([val, count]) => ({ val, count }));
      facets = [{ property: q.facets, values }];
    }
    return { paging: { pageIndex: p, pageSize: ps, total: list.length }, issues: list.slice((p - 1) * ps, p * ps), facets };
  };
}
function treeHandler(all) {
  return (q) => {
    const dirs = [...new Set(all.map((i) => i.dir))].map((d) => ({ key: `p:${d}`, path: d, qualifier: "DIR" }));
    let files = [...new Set(all.map((i) => i.path))].map((f) => ({ key: `p:${f}`, path: f, qualifier: "FIL" }));
    if (q.strategy === "children") files = files.filter((f) => f.path.startsWith(`${q.component.slice(2)}/`));
    const list = q.qualifiers === "DIR" ? dirs : files;
    const ps = Number(q.ps), p = Number(q.p || 1);
    return { paging: { pageIndex: p, pageSize: ps, total: list.length }, components: list.slice((p - 1) * ps, p * ps) };
  };
}
const synthetic = (all) => mockFetch([
  { path: "/api/issues/search", handler: issuesHandler(all) },
  { path: "/api/components/tree", handler: treeHandler(all) },
]);

test("coleta paginada com fixture real", async () => {
  const fx = fixture("api/issues-search.json");
  const m = mockFetch([{ path: "/api/issues/search", handler: () => fx }]);
  try {
    const r = await client().fetchIssues("demo-audit");
    assert.equal(r.issues.length, fx.paging.total);
    assert.equal(r.truncated, false);
  } finally { m.restore(); }
});

test("mais de 10.000 issues: particiona e coleta tudo sem duplicatas", async () => {
  const all = syntheticIssues(10_750);
  const m = synthetic(all);
  try {
    const r = await client().fetchIssues("p");
    assert.equal(r.total, all.length);
    assert.equal(r.issues.length, all.length);
    assert.equal(new Set(r.issues.map((i) => i.key)).size, all.length);
    assert.equal(r.truncated, false);
    assert.ok(m.calls.some((c) => c.query.severities), "particionou por severidade");
  } finally { m.restore(); }
});

test("facet de diretórios truncado (150 > 100): enumera por api/components/tree e coleta tudo", async () => {
  // uma só severidade/tipo/regra: força a partição por diretório
  const all = syntheticIssues(12_000, { dirs: 150, severities: 1, rules: 1 });
  const m = synthetic(all);
  try {
    const r = await client().fetchIssues("p");
    assert.equal(r.issues.length, 12_000);
    assert.equal(new Set(r.issues.map((i) => i.key)).size, 12_000);
    assert.equal(r.truncated, false);
    assert.ok(m.calls.some((c) => c.path === "/api/components/tree" && c.query.qualifiers === "DIR"), "enumerou os diretórios");
  } finally { m.restore(); }
});

test("um diretório com mais de 10.000 issues e 200 arquivos: enumera os arquivos do diretório", async () => {
  const all = syntheticIssues(11_000, { dirs: 1, filesPerDir: 200, severities: 1, rules: 1 });
  const m = synthetic(all);
  try {
    const r = await client().fetchIssues("p");
    assert.equal(r.issues.length, 11_000);
    assert.equal(r.truncated, false);
    const tree = m.calls.find((c) => c.path === "/api/components/tree");
    assert.equal(tree.query.qualifiers, "FIL");
    assert.equal(tree.query.strategy, "children");
    assert.equal(tree.query.component, "p:d0");
  } finally { m.restore(); }
});

test("não particionável (um único arquivo com 10.500 issues): coleta 10.000 e sinaliza o que faltou", async () => {
  const all = syntheticIssues(10_500, { dirs: 1, filesPerDir: 1, severities: 1, rules: 1 });
  const m = synthetic(all);
  try {
    const r = await client().fetchIssues("p");
    assert.equal(r.issues.length, 10_000);
    assert.deepEqual(r.truncated, { collected: 10_000, total: 10_500 });
  } finally { m.restore(); }
});

test("falha de rede transitória: nova tentativa e sucesso", async () => {
  const m = mockFetch([{ path: "/api/server/version", handler: (_q, _b, call) => { if (call.n === 1) throw new TypeError("fetch failed"); return "26.11.0.134175"; } }]);
  try {
    assert.equal(await client().version(), "26.11.0.134175");
    assert.equal(m.calls.length, 2);
  } finally { m.restore(); }
});

test("HTTP de erro vira AuditError com status", async () => {
  const m = mockFetch([{ path: "/api/issues/search", handler: () => ({ status: 403, body: { errors: [{ msg: "Insufficient privileges" }] } }) }]);
  try {
    await assert.rejects(client().fetchIssues("p"), /HTTP 403/);
  } finally { m.restore(); }
});

test("hotspots e measures com fixtures reais", async () => {
  const m = mockFetch([
    { path: "/api/hotspots/search", handler: () => fixture("api/hotspots-search.json") },
    { path: "/api/measures/component", handler: () => fixture("api/measures-component.json") },
  ]);
  try {
    const c = client();
    assert.deepEqual(await c.fetchHotspots("demo-audit"), fixture("api/hotspots-search.json").hotspots);
    const ms = await c.measures("demo-audit");
    assert.equal(ms.files, "3");
  } finally { m.restore(); }
});

test("waitForTask: SUCCESS retorna, FAILED gera erro", async () => {
  let status = "SUCCESS";
  const m = mockFetch([{ path: "/api/ce/task", handler: () => ({ task: { id: "t", status } }) }]);
  try {
    await client().waitForTask("t");
    status = "FAILED";
    await assert.rejects(client().waitForTask("t"), /FAILED/);
  } finally { m.restore(); }
});

test("waitForProjectIdle: ignora task SUCCESS anterior ao scan e aceita a desta execução", async () => {
  const fx = fixture("api/ce-component.json"); // task real, já concluída
  const scanStart = Date.parse(fx.current.submittedAt.replace(/(\d\d)(\d\d)$/, "$1:$2")) + 60_000;
  const newer = new Date(scanStart + 5_000).toISOString().replace(/\.\d+Z$/, "+0000");
  const m = mockFetch([{ path: "/api/ce/component", handler: (_q, _b, call) =>
    call.n < 3 ? fx : { queue: [], current: { ...fx.current, id: "nova", submittedAt: newer, status: "SUCCESS" } } }]);
  try {
    await client().waitForProjectIdle("demo-audit", scanStart, { pollMs: 1 });
    assert.equal(m.calls.length, 3, "continuou esperando enquanto só havia a task antiga");
  } finally { m.restore(); }
});

test("waitForProjectIdle: task desta execução com FAILED gera erro", async () => {
  const now = Date.now();
  const m = mockFetch([{ path: "/api/ce/component", handler: () => ({ queue: [], current: { status: "FAILED", submittedAt: new Date(now + 1000).toISOString().replace(/\.\d+Z$/, "+0000") } }) }]);
  try {
    await assert.rejects(client().waitForProjectIdle("p", now, { pollMs: 1 }), /FAILED/);
  } finally { m.restore(); }
});

test("tokens: nome único por execução e limpeza só de execuções encerradas", () => {
  assert.match(tokenNameFor(123, 456), /^sonarqube-audit-123-456$/);
  const alive = (pid) => pid === 111;
  assert.deepEqual(
    staleTokenNames(["sonarqube-audit", "sonarqube-audit-111-1", "sonarqube-audit-222-1", "outro-token", "sonarqube-audit-x"], alive),
    ["sonarqube-audit", "sonarqube-audit-222-1"],
  );
});

test("bootstrap: gera token único, revoga tokens de execuções mortas e devolve cliente admin", async () => {
  const revoked = [];
  let generated;
  const m = mockFetch([
    { path: "/api/authentication/validate", handler: () => ({ valid: true }) },
    { path: "/api/projects/create", handler: () => ({ status: 400, body: { errors: [{ msg: "already exists" }] } }) },
    { path: "/api/user_tokens/search", handler: () => ({ userTokens: [{ name: "sonarqube-audit" }, { name: `sonarqube-audit-${process.pid}-1` }, { name: "sonarqube-audit-4194304999-1" }] }) },
    { path: "/api/user_tokens/revoke", handler: (_q, b) => { revoked.push(b.name); return ""; } },
    { path: "/api/user_tokens/generate", handler: (_q, b) => { generated = b.name; return { token: "squ_x" }; } },
  ]);
  try {
    const s = await bootstrap("http://sonar.test", "p-1", "p");
    assert.ok(m.calls.every((c) => c.path !== "/api/users/change_password"), "usou a credencial isolada");
    assert.equal(s.token, "squ_x");
    assert.equal(s.tokenName, generated);
    assert.match(generated, new RegExp(`^sonarqube-audit-${process.pid}-\\d+$`));
    assert.deepEqual(revoked.sort(), ["sonarqube-audit", "sonarqube-audit-4194304999-1"], "não revoga token de processo vivo");
    await revokeToken(s.admin, s.tokenName);
    assert.equal(revoked.at(-1), generated);
  } finally { m.restore(); }
});
