import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { projectKeyFor, readProperties, resolveProjectKey } from "../scripts/lib/util.mjs";
import { tmpDir } from "./helpers.mjs";

test("pastas homônimas em caminhos diferentes geram chaves diferentes", () => {
  const root = tmpDir();
  const a = path.join(root, "a", "api"), b = path.join(root, "b", "api");
  fs.mkdirSync(a, { recursive: true });
  fs.mkdirSync(b, { recursive: true });
  const ka = projectKeyFor(a), kb = projectKeyFor(b);
  assert.notEqual(ka, kb);
  assert.match(ka, /^api-[0-9a-f]{8}$/);
  assert.equal(projectKeyFor(a), ka, "estável entre chamadas");
});

test("symlink e caminho real geram a mesma chave", () => {
  const root = tmpDir();
  const real = path.join(root, "proj");
  fs.mkdirSync(real);
  const link = path.join(root, "atalho");
  fs.symlinkSync(real, link, "dir");
  assert.equal(projectKeyFor(link), projectKeyFor(real));
});

test("modo servidor: SONAR_PROJECT_KEY > sonar.projectKey do projeto > derivada", () => {
  const root = tmpDir();
  assert.equal(resolveProjectKey({ root, mode: "server", env: {} }), projectKeyFor(root));
  fs.writeFileSync(path.join(root, "sonar-project.properties"), "# comentário\nsonar.projectKey=acme_api\nsonar.sources=src\n");
  assert.equal(resolveProjectKey({ root, mode: "server", env: {} }), "acme_api");
  assert.equal(resolveProjectKey({ root, mode: "server", env: { SONAR_PROJECT_KEY: "from-env" } }), "from-env");
  assert.equal(resolveProjectKey({ root, mode: "docker", env: { SONAR_PROJECT_KEY: "ignored" } }), projectKeyFor(root), "docker sempre usa a chave derivada");
});

test("readProperties: separadores, comentários e continuação", () => {
  const root = tmpDir();
  const f = path.join(root, "x.properties");
  fs.writeFileSync(f, [
    "! comentário", "a=1", "b : 2", "c 3", "d=linha1,\\", "   linha2", "e.f=com espaço  ", "",
  ].join("\n"));
  assert.deepEqual(readProperties(f), { a: "1", b: "2", c: "3", d: "linha1,linha2", "e.f": "com espaço" });
  assert.deepEqual(readProperties(path.join(root, "nao-existe")), {});
});
