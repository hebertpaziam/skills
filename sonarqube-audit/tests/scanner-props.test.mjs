import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildScannerProps, ceTaskIdFrom, containerPaths, dockerHostUrl, exceedsArgsLimit, scannerArgs, scannerFailure, serializeProperties,
} from "../scripts/lib/scanner-props.mjs";
import { readProperties } from "../scripts/lib/util.mjs";
import { tmpDir } from "./helpers.mjs";

const base = { projectKey: "k", hostUrl: "http://h", workingDir: "/w" };

test("sem sonar-project.properties: a skill define sources e encoding", () => {
  const { overrides } = buildScannerProps({ ...base, exclusions: ["**/dist/**"] });
  assert.equal(overrides["sonar.sources"], ".");
  assert.equal(overrides["sonar.sourceEncoding"], "UTF-8");
  assert.equal(overrides["sonar.exclusions"], "**/dist/**");
  assert.equal(overrides["sonar.scm.disabled"], "true");
});

test("configuração do projeto preservada: sources, java.* e demais chaves não são sobrescritos; exclusões somadas", () => {
  const projectProps = {
    "sonar.sources": "src", "sonar.sourceEncoding": "ISO-8859-1", "sonar.exclusions": "**/generated/**, **/dist/**",
    "sonar.java.binaries": "out/classes", "sonar.java.libraries": "libs/*.jar", "sonar.issue.ignore.multicriteria": "e1", "sonar.tests": "test",
  };
  const { overrides, full } = buildScannerProps({ ...base, projectProps, exclusions: ["**/dist/**", "**/node_modules/**"], javaBinaries: ["/usr/src/target/classes"], javaLibraries: ["/m2/a.jar"] });
  for (const k of ["sonar.sources", "sonar.sourceEncoding", "sonar.java.binaries", "sonar.java.libraries", "sonar.issue.ignore.multicriteria", "sonar.tests"]) {
    assert.ok(!(k in overrides), `${k} não deve ser sobrescrito`);
    assert.equal(full[k], projectProps[k]);
  }
  assert.deepEqual(overrides["sonar.exclusions"].split(","), ["**/generated/**", "**/dist/**", "**/node_modules/**"]);
});

test("sempre sobrescreve projectKey, host, working directory e scm.disabled, mesmo se o projeto definir", () => {
  const { overrides } = buildScannerProps({ ...base, projectProps: { "sonar.projectKey": "outro", "sonar.host.url": "http://x", "sonar.scm.disabled": "false" } });
  assert.equal(overrides["sonar.projectKey"], "k");
  assert.equal(overrides["sonar.host.url"], "http://h");
  assert.equal(overrides["sonar.scm.disabled"], "true");
});

test("bytecode e bibliotecas informados quando o projeto não define", () => {
  const { overrides } = buildScannerProps({ ...base, javaBinaries: ["/usr/src/a", "/usr/src/b"], javaLibraries: ["/m2/x.jar"] });
  assert.equal(overrides["sonar.java.binaries"], "/usr/src/a,/usr/src/b");
  assert.equal(overrides["sonar.java.libraries"], "/m2/x.jar");
});

test("linha de comando acima de 24k caracteres exige arquivo mesclado", () => {
  const small = scannerArgs(buildScannerProps({ ...base }).overrides);
  assert.equal(exceedsArgsLimit(small), false);
  const huge = scannerArgs(buildScannerProps({ ...base, exclusions: Array.from({ length: 2000 }, (_, i) => `some/long/ignored/path/number-${i}/**`) }).overrides);
  assert.equal(exceedsArgsLimit(huge), true);
});

test("arquivo mesclado: serialização e leitura de volta preservam os valores (barras e quebras)", () => {
  const props = { "sonar.a": "C:\\dir\\x", "sonar.b": "linha1\nlinha2", "sonar.c": "a,b,c" };
  const f = path.join(tmpDir(), "scanner.properties");
  fs.writeFileSync(f, serializeProperties(props));
  assert.deepEqual(readProperties(f), props);
});

test("dockerHostUrl: localhost vira host.docker.internal; remoto fica", () => {
  assert.deepEqual(dockerHostUrl("http://localhost:9000"), { url: "http://host.docker.internal:9000", addHost: true });
  assert.deepEqual(dockerHostUrl("http://127.0.0.1:9000/"), { url: "http://host.docker.internal:9000", addHost: true });
  assert.deepEqual(dockerHostUrl("https://sonar.acme.com/"), { url: "https://sonar.acme.com", addHost: false });
});

test("containerPaths: ~/.m2 e projeto mapeados; o resto descartado", () => {
  const r = containerPaths({
    projectRoot: "/work/proj", m2Dir: "/home/u/.m2/repository", binariesRel: ["target/classes", "mod/target/classes"],
    libraries: ["/home/u/.m2/repository/org/a/a.jar", "/work/proj/mod/target/classes", "/opt/other/x.jar"],
  });
  assert.deepEqual(r.binaries, ["/usr/src/target/classes", "/usr/src/mod/target/classes"]);
  assert.deepEqual(r.libraries, ["/m2/org/a/a.jar", "/usr/src/mod/target/classes"]);
  assert.equal(r.dropped, 1);
});

test("ceTaskIdFrom: saída do scanner ou report-task.txt", () => {
  assert.equal(ceTaskIdFrom("... api/ce/task?id=AY-1_x ...", "/nao-existe"), "AY-1_x");
  const dir = tmpDir();
  fs.writeFileSync(path.join(dir, "report-task.txt"), "ceTaskId=ZZ-9\n");
  assert.equal(ceTaskIdFrom("sem id", dir), "ZZ-9");
});

test("scannerFailure: 403 vira mensagem sobre permissão; Java ausente ganha dica", () => {
  assert.match(scannerFailure({ code: 1, output: "You're not authorized to analyze this project", projectKey: "acme" }).message, /Execute Analysis/);
  assert.match(scannerFailure({ code: 1, output: "Error: HTTP 403", projectKey: "acme" }).message, /permissão/);
  assert.match(scannerFailure({ code: 1, output: "java: not found", projectKey: "k" }).message, /JRE/);
  assert.match(scannerFailure({ code: 2, output: "boom", projectKey: "k" }).message, /código 2/);
});
