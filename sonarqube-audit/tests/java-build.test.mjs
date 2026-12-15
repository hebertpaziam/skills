import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { buildCommand, detectJava, findJavaBinaries, readMavenClasspath, runJavaBuild } from "../scripts/lib/java-build.mjs";
import { tmpDir } from "./helpers.mjs";

const write = (root, rel, content = "x") => {
  fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
  fs.writeFileSync(path.join(root, rel), content);
};
const posix = process.platform !== "win32";

test("findJavaBinaries: só diretórios com .class; multi-módulo; ignora dependências", () => {
  const root = tmpDir("sqa-java-");
  write(root, "target/classes/a/B.class");
  write(root, "m1/target/classes/X.class");
  write(root, "m2/build/classes/java/main/Y.class");
  write(root, "vazio/target/classes/.keep");
  write(root, "node_modules/lib/target/classes/Z.class");
  assert.deepEqual(findJavaBinaries(root), ["m1/target/classes", "m2/build/classes", "target/classes"]);
});

test("buildCommand: wrapper preferido, mvn/gradle no PATH como alternativa, sem ferramenta -> null", () => {
  const files = (list) => ({ exists: (f) => list.includes(f), available: () => true });
  const mvnw = buildCommand("/x", { platform: "linux", ...files(["pom.xml", "mvnw"]) }).build;
  assert.equal(mvnw.exe, "./mvnw");
  assert.equal(mvnw.wrapper, true);
  assert.match(mvnw.command, /^\.\/mvnw -q -B -DskipTests compile dependency:build-classpath -Dmdep\.outputFile=target\/sonar-cp\.txt$/);
  assert.equal(buildCommand("/x", { platform: "win32", ...files(["pom.xml", "mvnw.cmd"]) }).build.exe, "mvnw.cmd");
  assert.equal(buildCommand("/x", { platform: "linux", ...files(["pom.xml"]) }).build.exe, "mvn");
  const g = buildCommand("/x", { platform: "linux", ...files(["build.gradle.kts", "gradlew"]) }).build;
  assert.equal(g.command, "./gradlew -q classes");
  assert.equal(g.tool, "gradle");
  const none = buildCommand("/x", { platform: "linux", ...files([]) });
  assert.equal(none.build, null);
  assert.match(none.note, /pom\.xml nem build\.gradle/);
  const noMvn = buildCommand("/x", { platform: "linux", exists: (f) => f === "pom.xml", available: () => false });
  assert.equal(noMvn.build, null);
  assert.match(noMvn.note, /mvn não encontrado/);
});

test("detectJava: sem Java, com bytecode e sem bytecode", () => {
  const root = tmpDir("sqa-java-");
  assert.equal(detectJava(root, ["a.js"]).has_java, false);
  write(root, "pom.xml");
  write(root, "mvnw");
  const missing = detectJava(root, ["src/A.java"]);
  assert.equal(missing.binaries, "missing");
  assert.equal(missing.build.tool, "maven");
  write(root, "target/classes/A.class");
  const present = detectJava(root, ["src/A.java"]);
  assert.equal(present.binaries, "present");
  assert.equal(present.build, null);
});

test("readMavenClasspath: une o classpath de todos os módulos sem repetir", () => {
  const root = tmpDir("sqa-java-");
  write(root, "target/sonar-cp.txt", ["/m2/a.jar", "/m2/b.jar"].join(path.delimiter));
  write(root, "mod/target/sonar-cp.txt", ["/m2/b.jar", "/m2/c.jar"].join(path.delimiter));
  assert.deepEqual(readMavenClasspath(root).sort(), ["/m2/a.jar", "/m2/b.jar", "/m2/c.jar"]);
});

test("runJavaBuild com wrapper simulado: sucesso devolve bytecode e bibliotecas", { skip: !posix }, () => {
  const root = tmpDir("sqa-java-");
  write(root, "pom.xml");
  write(root, "mvnw", '#!/bin/sh\nmkdir -p target/classes && : > target/classes/A.class\nprintf "/m2/a.jar:/m2/b.jar" > target/sonar-cp.txt\n');
  const { build } = buildCommand(root);
  const r = runJavaBuild(root, build);
  assert.equal(r.status, "success");
  assert.deepEqual(r.binaryDirs, ["target/classes"]);
  assert.deepEqual(r.libraries, ["/m2/a.jar", "/m2/b.jar"]);
});

test("runJavaBuild: falha do build e build sem classes viram failed com o motivo", { skip: !posix }, () => {
  const root = tmpDir("sqa-java-");
  write(root, "pom.xml");
  write(root, "mvnw", "#!/bin/sh\necho 'ERROR: cannot find symbol Foo' >&2\nexit 1\n");
  const failed = runJavaBuild(root, buildCommand(root).build);
  assert.equal(failed.status, "failed");
  assert.match(failed.error, /cannot find symbol Foo/);
  write(root, "mvnw", "#!/bin/sh\nexit 0\n");
  const empty = runJavaBuild(root, buildCommand(root).build);
  assert.equal(empty.status, "failed");
  assert.match(empty.error, /sem gerar classes/);
});
