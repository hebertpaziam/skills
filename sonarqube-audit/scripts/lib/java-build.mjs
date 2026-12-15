// Detecção de bytecode Java e compilação opcional (Maven/Gradle) para o scanner.
import fs from "node:fs";
import path from "node:path";
import { ALWAYS_EXCLUDE_DIRS, BUILD_TIMEOUT_MS } from "./config.mjs";
import { log, run } from "./util.mjs";

// Onde o Maven/Gradle/IDEs deixam as classes compiladas (relativo à raiz do projeto ou de um módulo).
const BINARY_DIRS = [/(^|\/)target\/classes$/, /(^|\/)build\/classes$/, /(^|\/)out\/production\/[^/]+$/];
const MAX_DEPTH = 6;
const SKIP = new Set([...ALWAYS_EXCLUDE_DIRS, "src"]);

// Percorre diretórios (sem descer em dependências nem em src); visit(rel) devolve true para não descer.
function walkDirs(root, visit, depth = 0, rel = "") {
  if (depth > MAX_DEPTH) return;
  let entries;
  try { entries = fs.readdirSync(path.join(root, rel), { withFileTypes: true }); } catch { return; }
  for (const ent of entries) {
    if (!ent.isDirectory() || SKIP.has(ent.name)) continue;
    const next = rel ? `${rel}/${ent.name}` : ent.name;
    if (!visit(next)) walkDirs(root, visit, depth + 1, next);
  }
}

function hasClassFiles(dir, depth = 0) {
  if (depth > 12) return false;
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return false; }
  for (const ent of entries) {
    if (ent.isFile() && ent.name.endsWith(".class")) return true;
    if (ent.isDirectory() && hasClassFiles(path.join(dir, ent.name), depth + 1)) return true;
  }
  return false;
}

// Diretórios (relativos, '/') com bytecode de verdade: raiz do projeto e módulos (multi-módulo).
export function findJavaBinaries(root) {
  const found = [];
  walkDirs(root, (rel) => {
    if (BINARY_DIRS.some((re) => re.test(rel)) && hasClassFiles(path.join(root, rel))) { found.push(rel); return true; }
    return false;
  });
  return found.sort();
}

const commandWorks = (cmd) => run(cmd, ["--version"]).status === 0;

// Comando de build do projeto (wrapper tem preferência). Sem ferramenta utilizável -> { build: null, note }.
export function buildCommand(root, { platform = process.platform, exists = (f) => fs.existsSync(path.join(root, f)), available = commandWorks } = {}) {
  const win = platform === "win32";
  const tool = exists("pom.xml") ? "maven"
    : ["build.gradle", "build.gradle.kts", "settings.gradle", "settings.gradle.kts"].some(exists) ? "gradle" : null;
  if (!tool) return { build: null, note: "não encontrei pom.xml nem build.gradle para compilar" };
  const wrapperFile = tool === "maven" ? (win ? "mvnw.cmd" : "mvnw") : (win ? "gradlew.bat" : "gradlew");
  const wrapper = exists(wrapperFile);
  const exe = wrapper ? (win ? wrapperFile : `./${wrapperFile}`) : (tool === "maven" ? "mvn" : "gradle");
  if (!wrapper && !available(exe)) return { build: null, note: `${exe} não encontrado no PATH e o projeto não tem wrapper` };
  const args = tool === "maven"
    ? ["-q", "-B", "-DskipTests", "compile", "dependency:build-classpath", "-Dmdep.outputFile=target/sonar-cp.txt"]
    : ["-q", "classes"];
  return { build: { tool, wrapper, exe, args, command: [exe, ...args].join(" ") }, note: null };
}

// Informações de Java para o `detect` e o scan. build só é preenchido quando falta bytecode.
export function detectJava(root, files) {
  if (!files.some((f) => f.endsWith(".java"))) return { has_java: false, binaries: "n/a", binaryDirs: [], build: null, note: null };
  const binaryDirs = findJavaBinaries(root);
  if (binaryDirs.length) return { has_java: true, binaries: "present", binaryDirs, build: null, note: null };
  return { has_java: true, binaries: "missing", binaryDirs, ...buildCommand(root) };
}

const summarize = (out) => out.trim().split("\n").slice(-8).join("\n").slice(-700);

// Entradas do classpath gravado pelo dependency:build-classpath em cada módulo (target/sonar-cp.txt).
export function readMavenClasspath(root) {
  const entries = new Set();
  const collect = (rel) => {
    try {
      const text = fs.readFileSync(path.join(root, rel, "sonar-cp.txt"), "utf8").trim();
      for (const e of text.split(path.delimiter)) if (e.trim()) entries.add(e.trim());
    } catch { /* módulo sem o arquivo */ }
  };
  collect("target");
  walkDirs(root, (rel) => { if (rel.endsWith("/target") || rel === "target") { collect(rel); return true; } return false; });
  return [...entries];
}

// Compila sem rodar testes. -> { status: "success", binaryDirs, libraries } | { status: "failed", error }
export function runJavaBuild(root, build, timeoutMs = BUILD_TIMEOUT_MS) {
  log(`compilando o projeto Java (${build.command}); isso executa o build do projeto, sem rodar testes...`);
  const spawn = build.wrapper && process.platform !== "win32" ? ["sh", [build.exe, ...build.args]] : [build.exe, build.args];
  const r = run(spawn[0], spawn[1], { cwd: root, timeout: timeoutMs, killSignal: "SIGKILL" });
  if (r.error?.code === "ETIMEDOUT") return { status: "failed", error: `o build excedeu ${Math.round(timeoutMs / 60000)} min e foi encerrado` };
  if (r.error) return { status: "failed", error: r.error.message };
  if (r.status !== 0) return { status: "failed", error: summarize(`${r.stdout || ""}\n${r.stderr || ""}`) || `código ${r.status}` };
  const binaryDirs = findJavaBinaries(root);
  if (!binaryDirs.length) return { status: "failed", error: "o build terminou sem gerar classes compiladas" };
  return { status: "success", binaryDirs, libraries: build.tool === "maven" ? readMavenClasspath(root).map((e) => path.resolve(root, e)) : [] };
}
