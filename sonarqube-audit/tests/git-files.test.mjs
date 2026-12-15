import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { isGitRepo, listProjectFiles, scanExclusions } from "../scripts/lib/util.mjs";
import { tmpDir } from "./helpers.mjs";

const hasGit = spawnSync("git", ["--version"]).status === 0;
const write = (root, rel, content = "x\n") => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), content);
};

function layout(root) {
  write(root, ".gitignore", "dist/\n*.log\n");
  write(root, "sub/.gitignore", "gen/\n");
  write(root, "src/app.js");
  write(root, "src/build/Real.java"); // pasta "build" versionada: é código do projeto
  write(root, "sub/ok.js");
  write(root, "sub/gen/x.js"); // ignorada pelo .gitignore aninhado
  write(root, "dist/out.js");
  write(root, "debug.log");
  write(root, "img.png");
  write(root, "lib/jquery-3.js");
  write(root, "node_modules/pkg/i.js");
  write(root, "sonarqube-reports/old.md");
}

test("repositório git: lista o que o git não ignora (aninhado e pasta build versionada incluídos)", { skip: !hasGit }, () => {
  const root = tmpDir("sqa-git-");
  assert.equal(spawnSync("git", ["init", "-q"], { cwd: root }).status, 0);
  layout(root);
  spawnSync("git", ["add", "src/app.js"], { cwd: root });
  assert.equal(isGitRepo(root), true);
  const files = listProjectFiles(root);
  assert.ok(files.includes("src/app.js"), "versionado");
  assert.ok(files.includes("sub/ok.js"), "não rastreado e não ignorado");
  assert.ok(files.includes("src/build/Real.java"), "src/build é código versionado");
  for (const gone of ["sub/gen/x.js", "dist/out.js", "debug.log", "img.png", "lib/jquery-3.js", "node_modules/pkg/i.js", "sonarqube-reports/old.md"]) {
    assert.ok(!files.includes(gone), `${gone} não deveria ser listado`);
  }
});

test("repositório git: exclusões do scanner vêm do próprio git", { skip: !hasGit }, () => {
  const root = tmpDir("sqa-git-");
  spawnSync("git", ["init", "-q"], { cwd: root });
  layout(root);
  const ex = scanExclusions(root);
  assert.equal(ex.source, "git");
  for (const g of ["dist/**", "sub/gen/**", "debug.log", "**/node_modules/**", "**/sonarqube-reports/**", "**/*.min.js"]) assert.ok(ex.globs.includes(g), `faltou ${g}`);
  assert.ok(!ex.globs.some((g) => g.includes("build")), "build não é excluída em repositório git");
});

test("entradas ignoradas com vírgula ou curinga no nome não viram glob (quebrariam o padrão)", { skip: !hasGit }, () => {
  const root = tmpDir("sqa-git-");
  spawnSync("git", ["init", "-q"], { cwd: root });
  write(root, ".gitignore", "*.tmp\n");
  write(root, "a,b.tmp");
  write(root, "ok.tmp");
  const ex = scanExclusions(root);
  assert.equal(ex.skipped, 1);
  assert.ok(ex.globs.includes("ok.tmp"));
  assert.ok(!ex.globs.some((g) => g.includes("a,b")));
});

test("fora do git: pastas padrão de dependências e build são excluídas", () => {
  const root = tmpDir("sqa-nogit-");
  layout(root);
  assert.equal(isGitRepo(root), false);
  const files = listProjectFiles(root);
  assert.ok(files.includes("src/app.js") && files.includes("sub/ok.js"));
  assert.ok(!files.includes("src/build/Real.java"), "sem git, build/ é excluída");
  assert.ok(!files.includes("dist/out.js") && !files.includes("node_modules/pkg/i.js"));
  const ex = scanExclusions(root);
  assert.equal(ex.source, "default");
  for (const g of ["**/build/**", "**/dist/**", "**/target/**", "**/vendor/**", "**/node_modules/**"]) assert.ok(ex.globs.includes(g), `faltou ${g}`);
});
