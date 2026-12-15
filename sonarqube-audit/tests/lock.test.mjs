import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { acquireLock, isStale } from "../scripts/lib/lock.mjs";
import { tmpDir } from "./helpers.mjs";

const lockIn = () => path.join(tmpDir(), "server.lock");

test("adquire e libera", async () => {
  const f = lockIn();
  const release = await acquireLock(f, { projectRoot: "/x" });
  const info = JSON.parse(fs.readFileSync(f, "utf8"));
  assert.equal(info.pid, process.pid);
  assert.equal(info.projectRoot, "/x");
  release();
  assert.equal(fs.existsSync(f), false);
  release(); // idempotente
});

test("lock de pid morto é abandonado e substituído", async () => {
  const f = lockIn();
  fs.writeFileSync(f, JSON.stringify({ pid: 2 ** 22 + 12345, startedAt: new Date().toISOString() }));
  const release = await acquireLock(f, { waitMs: 1000, pollMs: 10 });
  assert.equal(JSON.parse(fs.readFileSync(f, "utf8")).pid, process.pid);
  release();
});

test("lock ocupado por processo vivo: aguarda e falha com mensagem acionável", async () => {
  const f = lockIn();
  fs.writeFileSync(f, JSON.stringify({ pid: process.ppid, startedAt: new Date().toISOString(), projectRoot: "/outro" }));
  await assert.rejects(acquireLock(f, { waitMs: 50, pollMs: 10 }), /outra auditoria .*\/outro/);
  assert.equal(JSON.parse(fs.readFileSync(f, "utf8")).pid, process.ppid, "não remove o lock alheio");
});

test("isStale", () => {
  const now = Date.parse("2026-12-15T12:00:00Z");
  const alive = () => true, dead = () => false;
  assert.equal(isStale(null), true);
  assert.equal(isStale({ pid: 1, startedAt: "2026-12-15T11:00:00Z" }, { now, alive }), false);
  assert.equal(isStale({ pid: 1, startedAt: "2026-12-15T11:00:00Z" }, { now, alive: dead }), true);
  assert.equal(isStale({ pid: 1, startedAt: "2026-12-15T05:00:00Z" }, { now, alive }), true, "mais de 6h");
  assert.equal(isStale({ pid: 1, startedAt: "lixo" }, { now, alive }), true);
});
