import assert from "node:assert/strict";
import test from "node:test";
import { effortToMinutes, formatMinutes, sanitizeKey } from "../scripts/lib/util.mjs";
import { ratingLetter, ratingsFrom } from "../scripts/lib/sonar-api.mjs";
import { fixture } from "./helpers.mjs";

test("effortToMinutes: formatos do Sonar (dia = 8h)", () => {
  assert.equal(effortToMinutes("5min"), 5);
  assert.equal(effortToMinutes("1h30min"), 90);
  assert.equal(effortToMinutes("2d"), 960);
  assert.equal(effortToMinutes("1d 2h 3min"), 603);
  assert.equal(effortToMinutes(null), null);
  assert.equal(effortToMinutes("0min"), null);
});

test("formatMinutes", () => {
  assert.equal(formatMinutes(0), "0min");
  assert.equal(formatMinutes(74), "1h 14min");
  assert.equal(formatMinutes(480), "1d");
  assert.equal(formatMinutes(545), "1d 1h 5min");
});

test("sanitizeKey", () => {
  assert.equal(sanitizeKey("meu projeto (v2)"), "meu-projeto--v2");
  assert.equal(sanitizeKey("***"), "project");
});

test("ratings: letras a partir das métricas reais, MQR preferido", () => {
  assert.equal(ratingLetter("1.0"), "A");
  assert.equal(ratingLetter("5.0"), "E");
  assert.equal(ratingLetter(undefined), null);
  assert.equal(ratingLetter("9"), null);
  const m = {};
  for (const x of fixture("api/measures-component.json").component.measures) m[x.metric] = x.value;
  const r = ratingsFrom(m);
  for (const k of ["maintainability", "reliability", "security", "security_review"]) assert.match(r[k], /^[A-E]$/);
  assert.equal(ratingsFrom({ sqale_rating: "2.0", software_quality_maintainability_rating: "1.0" }).maintainability, "A");
  assert.equal(ratingsFrom({}).security_review, null);
});
