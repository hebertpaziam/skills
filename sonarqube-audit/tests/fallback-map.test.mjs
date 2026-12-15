// Modo aproximado reprodutível: versões fixas, tabela gerada pelo SonarQube real e regras sem mapeamento sinalizadas.
import assert from "node:assert/strict";
import test from "node:test";
import { FALLBACK_DEPS } from "../scripts/lib/config.mjs";
import { activeRules, assertMapMatches, classifyRule, eslintConfig, loadMap, normalizeEslint } from "../scripts/lib/fallback-eslint.mjs";

const map = loadMap();

test("a tabela versionada foi gerada para a versão fixada do plugin", () => {
  assert.equal(map.plugin_version, FALLBACK_DEPS["eslint-plugin-sonarjs"]);
  assert.doesNotThrow(() => assertMapMatches(map));
  for (const v of Object.values(FALLBACK_DEPS)) assert.match(v, /^\d+\.\d+\.\d+$/, "versões exatas, sem ^ ou ~");
});

test("tabela desatualizada aborta com a instrução de regenerar", () => {
  assert.throws(() => assertMapMatches({ ...map, plugin_version: "0.0.1" }), /gen-sonarjs-map\.mjs/);
});

test("o ESLint ativa só as regras do Sonar way da tabela, sem as que exigem informação de tipos", () => {
  const active = activeRules(map);
  assert.ok(active.length > 50);
  for (const n of active) assert.ok(map.rules[n].sonar_way && !map.rules[n].requires_type_checking, n);
  const cfg = eslintConfig(map);
  assert.ok(cfg.includes('"sonarjs/pseudo-random": "error"'));
  assert.ok(!cfg.includes("recommended"));
  // regras de teste ficam restritas a arquivos de teste
  const [general, tests] = cfg.split("}, {");
  assert.ok(!general.includes("no-empty-test-file") && tests.includes("no-empty-test-file"));
});

test("regra mapeada usa código, severidade e tipo da tabela", () => {
  assert.deepEqual(classifyRule("pseudo-random", map), { code: "S2245", severity: "MAJOR", type: "VULNERABILITY", mapped: true });
});

test("regra fora da tabela: MAJOR, mapped=false e código extraído da URL do plugin", () => {
  const url = () => "https://sonarsource.github.io/rspec/#/rspec/S9999/javascript";
  assert.deepEqual(classifyRule("regra-nova", map, url), { code: "S9999", severity: "MAJOR", type: "CODE_SMELL", mapped: false });
  assert.equal(classifyRule("sem-url", map).code, "sonarjs/sem-url");
});

test("saída simulada do ESLint: mapeada, não mapeada e erro de parse", () => {
  const report = [{
    filePath: "/p/src/a.js",
    messages: [
      { ruleId: "sonarjs/pseudo-random", line: 3, message: "Make sure that using this pseudorandom number generator is safe here." },
      { ruleId: "sonarjs/regra-nova", line: 7, message: "nova" },
      { ruleId: null, line: 1, message: "Parsing error" },
      { ruleId: "no-unused-vars", line: 2, message: "outra" },
    ],
  }];
  const r = normalizeEslint(report, "/p", map, () => "https://x/rspec/S9999/javascript");
  assert.equal(r.issues.length, 2);
  const [a, b] = r.issues;
  assert.equal(a.rule, "S2245"); assert.equal(a.severity, "MAJOR"); assert.equal(a.mapped, undefined);
  assert.equal(b.rule, "S9999"); assert.equal(b.severity, "MAJOR"); assert.equal(b.mapped, false);
  assert.equal(a.file, "src/a.js");
  assert.deepEqual(r.unmapped, ["S9999"]);
  assert.equal(r.hotspots.length, 0);
});

test("regra de hotspot da tabela vira hotspot com probabilidade derivada da severidade", () => {
  const m = { ...map, rules: { ...map.rules, "no-ip-x": { code: "S1313", severity: "MINOR", type: "SECURITY_HOTSPOT", hotspot: true, sonar_way: true } } };
  const r = normalizeEslint([{ filePath: "/p/a.js", messages: [{ ruleId: "sonarjs/no-ip-x", line: 1, message: "m" }] }], "/p", m);
  assert.equal(r.issues.length, 0);
  assert.equal(r.hotspots[0].probability, "LOW");
});
