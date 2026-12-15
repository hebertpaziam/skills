// Contrato do CLI (processo real, sem Docker e sem rede: servidor apontando para uma porta fechada).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { tmpDir } from "./helpers.mjs";

const AUDIT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "scripts", "audit.mjs");
const CLOSED = "http://127.0.0.1:1";
const cli = (args, env = {}) => spawnSync(process.execPath, [AUDIT, ...args], {
  encoding: "utf8", env: { ...process.env, SONAR_URL: CLOSED, SONAR_TOKEN: "t", SONAR_PROJECT_KEY: "acme_api", ...env },
});
const javaProject = () => {
  const root = tmpDir("sqa-cli-");
  fs.mkdirSync(path.join(root, "src"));
  fs.writeFileSync(path.join(root, "src", "A.java"), "class A {}\n");
  fs.writeFileSync(path.join(root, "pom.xml"), "<project/>\n");
  fs.writeFileSync(path.join(root, "mvnw"), "#!/bin/sh\n");
  return root;
};

test("detect no modo servidor: informa servidor, chave do projeto e como compilar o Java (sem token)", () => {
  const r = cli(["detect", javaProject(), "--mode", "server"]);
  assert.equal(r.status, 0, r.stderr);
  const out = JSON.parse(r.stdout);
  assert.equal(out.mode, "server");
  assert.deepEqual(out.server, { url: CLOSED, project_key: "acme_api", last_analysis: null });
  assert.equal(out.java.binaries, "missing");
  assert.equal(out.java.build.tool, "maven");
  assert.match(out.java.build.command, /^\.\/mvnw /);
  assert.ok(!r.stdout.includes('"t"'), "o token nunca é impresso");
});

test("scan no modo servidor sem --publish nem --no-scan: erro que cita as duas opções, a URL e o projeto", () => {
  const r = cli(["scan", javaProject(), "--mode", "server"]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /ERRO: .*--publish/);
  assert.match(r.stderr, /--no-scan/);
  assert.ok(r.stderr.includes(CLOSED));
  assert.match(r.stderr, /acme_api/);
});

test("scan no modo servidor com --publish e --no-scan juntos: erro", () => {
  const r = cli(["scan", javaProject(), "--mode", "server", "--publish", "--no-scan"]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /apenas um/);
});
