// rules.json: resumo por regra para o enriquecimento (tamanho proporcional ao nº de regras) e aviso de cobertura do render.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { RULE_HINTS } from "../scripts/lib/rule-hints.mjs";
import { buildRulesSummary } from "../scripts/lib/rules-summary.mjs";
import { fixture, tmpDir } from "./helpers.mjs";

const AUDIT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "scripts", "audit.mjs");

test("3.000 issues em 40 regras viram 40 entradas com no máximo 3 mensagens e 3 arquivos", () => {
  const issues = [];
  for (let n = 0; n < 3000; n++) {
    issues.push({ rule: `java:S${n % 40}`, severity: "MAJOR", type: "CODE_SMELL", file: `src/F${n % 17}.java`, message: `msg ${n}` });
  }
  const s = buildRulesSummary({ issues, hotspots: [], rules: {} });
  assert.equal(s.rules.length, 40);
  for (const r of s.rules) {
    assert.equal(r.count, 75);
    assert.ok(r.sample_messages.length <= 3 && r.top_files.length <= 3);
  }
});

test("ordena por severidade máxima e contagem; hotspots vêm depois; known_hint só nas regras com orientação", () => {
  const issues = [
    { rule: "a:1", severity: "MINOR", type: "CODE_SMELL", file: "x", message: "m" },
    { rule: "a:1", severity: "MINOR", type: "CODE_SMELL", file: "x", message: "m" },
    { rule: "b:2", severity: "BLOCKER", type: "BUG", file: "y", message: "b" },
    { rule: "a:1", severity: "CRITICAL", type: "CODE_SMELL", file: "z", message: "n" },
    { rule: "Web:S5256", severity: "MAJOR", type: "CODE_SMELL", file: "t.html", message: "th" },
  ];
  const hotspots = [{ rule: "h:3", probability: "LOW", file: "q", message: "h", category: "c" }];
  const rules = { "a:1": { name: "Regra A", type: "CODE_SMELL", description: "d".repeat(900) } };
  const s = buildRulesSummary({ issues, hotspots, rules }).rules;
  assert.deepEqual(s.map((r) => r.rule), ["b:2", "a:1", "Web:S5256", "h:3"]);
  const a = s.find((r) => r.rule === "a:1");
  assert.equal(a.max_severity, "CRITICAL");
  assert.equal(a.count, 3);
  assert.equal(a.name, "Regra A");
  assert.equal(a.description.length, 600);
  assert.deepEqual(a.sample_messages, ["m", "n"]);
  assert.deepEqual(a.top_files, [{ file: "x", count: 2 }, { file: "z", count: 1 }]);
  assert.equal(a.known_hint, undefined);
  assert.equal(s.find((r) => r.rule === "Web:S5256").known_hint, RULE_HINTS["Web:S5256"]);
  const h = s.find((r) => r.rule === "h:3");
  assert.equal(h.hotspot, true);
  assert.equal(h.max_severity, null);
  assert.equal(h.type, "SECURITY_HOTSPOT");
});

function renderCli(enrich) {
  const dir = tmpDir("sqa-rs-");
  const issuesFile = path.join(dir, "issues.json");
  const data = fixture("report/sonar.json");
  fs.writeFileSync(issuesFile, JSON.stringify(data));
  const args = [AUDIT, "render", dir, "--issues", issuesFile];
  if (enrich) { const f = path.join(dir, "enrich.json"); fs.writeFileSync(f, JSON.stringify(enrich)); args.push("--enrich", f); }
  const present = [...new Set([...data.issues, ...data.hotspots].map((x) => x.rule))];
  return { r: spawnSync(process.execPath, args, { encoding: "utf8" }), present, dir };
}

test("render: enriquecimento incompleto gera AVISO no stderr, relatório gravado e stdout inalterado", () => {
  const probe = renderCli(null);
  const [first, ...others] = probe.present;
  const { r, present } = renderCli({ rules: { [first]: { como_corrigir: "ok" } } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^Relatório gerado: .+\.md\n$/);
  assert.match(r.stderr, new RegExp(`AVISO: ${present.length - 1} regra\\(s\\) sem como_corrigir: `));
  for (const o of others) assert.ok(r.stderr.includes(o));
  assert.ok(!r.stderr.includes(`${first},`) && !r.stderr.endsWith(`${first}\n`));
});

test("render: enriquecimento completo não emite aviso", () => {
  const probe = renderCli(null);
  const rules = Object.fromEntries(probe.present.map((k) => [k, { como_corrigir: "ok" }]));
  const { r } = renderCli({ rules });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stderr, "");
});
