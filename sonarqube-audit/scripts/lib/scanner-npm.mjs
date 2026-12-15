// Scanner sem Docker (modo servidor com --publish): @sonar/scan instalado em diretório temporário, nunca global.
import fs from "node:fs";
import path from "node:path";
import { SCANNER_NPM_VERSION, SCANNER_TIMEOUT_MS, WORK_ROOT } from "./config.mjs";
import { AuditError, log, run } from "./util.mjs";
import { buildScannerProps, ceTaskIdFrom, exceedsArgsLimit, scannerArgs, scannerFailure, serializeProperties } from "./scanner-props.mjs";

const DIR = path.join(WORK_ROOT, "scanner-npm");
const PKG = path.join(DIR, "node_modules", "@sonar", "scan");

const installedVersion = () => { try { return JSON.parse(fs.readFileSync(path.join(PKG, "package.json"), "utf8")).version; } catch { return null; } };

export function ensureNpmScanner() {
  const bin = path.join(PKG, "bin", "sonar-scanner.js");
  if (fs.existsSync(bin) && installedVersion() === SCANNER_NPM_VERSION) return bin;
  log(`instalando @sonar/scan@${SCANNER_NPM_VERSION} em diretório temporário (sem instalação global)...`);
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, "package.json"), JSON.stringify({ name: "sonarqube-audit-scanner", private: true }));
  const r = run("npm", ["install", "--prefix", DIR, "--no-audit", "--no-fund", "--loglevel=error", "--ignore-scripts", "--save-exact", `@sonar/scan@${SCANNER_NPM_VERSION}`]);
  if (r.status !== 0 || !fs.existsSync(bin)) throw new AuditError(`falha ao instalar o scanner npm:\n${(r.stderr || "").slice(-600)}`);
  return bin;
}

// java: { binaries: [rel...], libraries: [abs...] }  ->  { ceTaskId, startedAt }
export function runNpmScanner({ projectRoot, projectKey, token, hostUrl, hasJava = false, projectProps = {}, exclusions = [], java = { binaries: [], libraries: [] }, timeoutMs = SCANNER_TIMEOUT_MS }) {
  const bin = ensureNpmScanner();
  const keyDir = path.join(WORK_ROOT, projectKey);
  const workDir = path.join(keyDir, "scannerwork-npm");
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });
  let binaries = java.binaries.map((b) => path.join(projectRoot, b));
  if (hasJava && !binaries.length && !("sonar.java.binaries" in projectProps)) { // sem bytecode: diretório vazio, como no Docker
    const empty = path.join(WORK_ROOT, "empty-bin");
    fs.mkdirSync(empty, { recursive: true });
    binaries = [empty];
  }
  const { overrides, full } = buildScannerProps({
    projectProps, projectKey, hostUrl, workingDir: workDir, exclusions, javaBinaries: binaries, javaLibraries: java.libraries,
  });
  let args = scannerArgs(overrides);
  if (exceedsArgsLimit(args)) {
    const file = path.join(keyDir, "scanner.properties");
    fs.writeFileSync(file, serializeProperties(full));
    args = [`-Dproject.settings=${file}`];
    log("muitas propriedades para a linha de comando: usando um scanner.properties mesclado");
  }
  log(`executando o scanner npm contra o servidor (limite ${Math.round(timeoutMs / 60000)} min)...`);
  const startedAt = Date.now();
  const r = run(process.execPath, [bin, ...args], {
    cwd: projectRoot, env: { ...process.env, SONAR_TOKEN: token }, shell: false, timeout: timeoutMs, killSignal: "SIGKILL",
  });
  if (r.error?.code === "ETIMEDOUT") {
    throw new AuditError(`o scanner excedeu o limite de ${Math.round(timeoutMs / 60000)} min e foi encerrado (aumente com --scanner-timeout <minutos>).`);
  }
  const out = `${r.stdout || ""}\n${r.stderr || ""}`;
  if (r.status !== 0) throw scannerFailure({ code: r.status, output: out, projectKey });
  return { ceTaskId: ceTaskIdFrom(out, workDir), startedAt };
}
