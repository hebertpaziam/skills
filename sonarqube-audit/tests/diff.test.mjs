import assert from "node:assert/strict";
import test from "node:test";
import { computeDiff } from "../scripts/lib/diff.mjs";

const issue = (key, creationDate) => ({ key, creationDate });
const BASE = "2026-11-15T10:00:00+0000";

test("modo aproximado: sem histórico, diff marcado como indisponível", () => {
  const d = computeDiff({ issues: [issue("a", null)], history: undefined });
  assert.ok(d.skipped);
});

test("primeira auditoria: diff nulo", () => {
  assert.equal(computeDiff({ issues: [issue("a", BASE)], history: null }), null);
});

test("persiste/nova pela creationDate e corrigida/REMOVED pelas fechadas", () => {
  const d = computeDiff({
    issues: [issue("old", "2026-11-01T10:00:00+0000"), issue("same", BASE), issue("new", "2026-12-01T10:00:00+0000")],
    history: {
      baseline: BASE,
      closed: [
        { key: "f1", rule: "java:S1", file: "A.java", line: 1, resolution: "FIXED" },
        { key: "r1", rule: "java:S2", file: "B.java", line: 2, resolution: "REMOVED" },
      ],
    },
  });
  assert.equal(d.status.get("old"), "persiste");
  assert.equal(d.status.get("same"), "persiste", "criada exatamente no baseline ainda conta como anterior");
  assert.equal(d.status.get("new"), "nova");
  assert.deepEqual(d.counts, { corrigidas: 1, persistem: 2, na: 1, novas: 1 });
  assert.equal(d.corrigidas[0].key, "f1");
  assert.equal(d.na[0].key, "r1");
});

test("issue sem creationDate é tratada como nova", () => {
  const d = computeDiff({ issues: [issue("x", null)], history: { baseline: BASE, closed: [] } });
  assert.equal(d.status.get("x"), "nova");
});
