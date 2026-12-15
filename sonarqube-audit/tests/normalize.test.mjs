import assert from "node:assert/strict";
import test from "node:test";
import { normalizeSonar } from "../scripts/lib/normalize.mjs";
import { fixture } from "./helpers.mjs";

const REQUIRED = ["key", "rule", "type", "severity", "impacts", "status", "file", "line", "message", "effort", "source"];

test("issues reais do Sonar: todos os campos obrigatórios presentes", () => {
  const raw = fixture("api/issues-search.json");
  const { issues } = normalizeSonar({ issues: raw.issues, hotspots: [], projectKey: "demo-audit" });
  assert.equal(issues.length, raw.issues.length);
  for (const i of issues) {
    for (const f of REQUIRED) assert.ok(f in i, `campo ${f} ausente em ${i.key}`);
    assert.equal(i.source, "sonarqube");
    assert.ok(!i.file.startsWith("demo-audit:"), "arquivo relativo, sem prefixo da chave do projeto");
    assert.equal(typeof i.effortMinutes, "number");
  }
});

test("campos ausentes viram null e impacts MQR é normalizado", () => {
  const { issues } = normalizeSonar({
    issues: [{ key: "k", rule: "r", type: "BUG", severity: "MAJOR", component: "p:a.js", message: "m", impacts: [{ softwareQuality: "RELIABILITY", severity: "HIGH" }] }],
    hotspots: [],
    projectKey: "p",
  });
  const [i] = issues;
  assert.equal(i.line, null);
  assert.equal(i.effort, null);
  assert.equal(i.effortMinutes, null);
  assert.equal(i.creationDate, null);
  assert.deepEqual(i.impacts, [{ quality: "RELIABILITY", severity: "HIGH" }]);
  assert.equal(i.file, "a.js");
});

test("hotspots normalizados em lista própria", () => {
  const { hotspots } = normalizeSonar({
    issues: [],
    hotspots: [{ key: "h", ruleKey: "java:S2245", securityCategory: "weak-cryptography", vulnerabilityProbability: "MEDIUM", status: "TO_REVIEW", component: "p:R.java", line: 3, message: "x" }],
    projectKey: "p",
  });
  assert.equal(hotspots[0].rule, "java:S2245");
  assert.equal(hotspots[0].probability, "MEDIUM");
  assert.equal(hotspots[0].file, "R.java");
});
