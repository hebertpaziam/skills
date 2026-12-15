// Propriedades do scanner (funções puras): mesclam a configuração da skill com o sonar-project.properties do projeto.
import fs from "node:fs";
import path from "node:path";
import { SCANNER_ARGS_LIMIT } from "./config.mjs";
import { AuditError, toPosix } from "./util.mjs";

const csv = (v) => String(v || "").split(",").map((s) => s.trim()).filter(Boolean);

// Chaves que a skill SEMPRE define (o resto do projeto é respeitado):
//  projectKey/host.url: apontam para o servidor usado; working.directory: onde ler o report-task.txt;
//  scm.disabled: com SCM ligado o Sonar retroage a creationDate e quebra o diff entre execuções.
// Só define se o projeto não definiu: sources, sourceEncoding, java.binaries, java.libraries.
// sonar.exclusions: união das exclusões do projeto com as da skill.
// -> { overrides, full }: `overrides` = o que vai na linha de comando; `full` = projeto + overrides (arquivo mesclado).
export function buildScannerProps({ projectProps = {}, projectKey, hostUrl, workingDir, exclusions = [], javaBinaries = [], javaLibraries = [] }) {
  const overrides = {
    "sonar.projectKey": projectKey,
    "sonar.host.url": hostUrl,
    "sonar.working.directory": workingDir,
    "sonar.scm.disabled": "true",
  };
  if (!("sonar.sources" in projectProps)) overrides["sonar.sources"] = ".";
  if (!("sonar.sourceEncoding" in projectProps)) overrides["sonar.sourceEncoding"] = "UTF-8";
  const excl = [...new Set([...csv(projectProps["sonar.exclusions"]), ...exclusions])];
  if (excl.length) overrides["sonar.exclusions"] = excl.join(",");
  if (javaBinaries.length && !("sonar.java.binaries" in projectProps)) overrides["sonar.java.binaries"] = javaBinaries.join(",");
  if (javaLibraries.length && !("sonar.java.libraries" in projectProps)) overrides["sonar.java.libraries"] = javaLibraries.join(",");
  return { overrides, full: { ...projectProps, ...overrides } };
}

export const scannerArgs = (props) => Object.entries(props).map(([k, v]) => `-D${k}=${v}`);
export const argsLength = (args) => args.reduce((a, x) => a + x.length + 1, 0);
export const exceedsArgsLimit = (args) => argsLength(args) > SCANNER_ARGS_LIMIT;

export const serializeProperties = (props) =>
  Object.entries(props).map(([k, v]) => `${k}=${String(v).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n")}`).join("\n") + "\n";

// Servidor em localhost não é alcançável de dentro do container: usa host.docker.internal.
export function dockerHostUrl(url) {
  let u;
  try { u = new URL(url); } catch { return { url, addHost: false }; }
  if (["localhost", "127.0.0.1", "[::1]", "0.0.0.0"].includes(u.hostname)) {
    u.hostname = "host.docker.internal";
    return { url: u.toString().replace(/\/$/, ""), addHost: true };
  }
  return { url: u.toString().replace(/\/$/, ""), addHost: false };
}

const isInside = (p, base) => {
  const r = path.relative(base, p);
  return Boolean(r) && !r.startsWith("..") && !path.isAbsolute(r);
};

// Caminhos do host -> caminhos dentro do container do scanner (/usr/src = projeto, /m2 = ~/.m2/repository).
// Bibliotecas fora dos dois são descartadas e contadas.
export function containerPaths({ projectRoot, binariesRel = [], libraries = [], m2Dir = null }) {
  const out = { binaries: binariesRel.map((r) => `/usr/src/${toPosix(r)}`), libraries: [], dropped: 0 };
  for (const lib of libraries) {
    const abs = path.resolve(lib);
    if (m2Dir && isInside(abs, m2Dir)) out.libraries.push(`/m2/${toPosix(path.relative(m2Dir, abs))}`);
    else if (isInside(abs, projectRoot)) out.libraries.push(`/usr/src/${toPosix(path.relative(projectRoot, abs))}`);
    else out.dropped++;
  }
  return out;
}

// Id da task de processamento: da saída do scanner ou do report-task.txt do diretório de trabalho.
export function readCeTaskId(workDir) {
  try {
    const m = /^ceTaskId=(.+)$/m.exec(fs.readFileSync(path.join(workDir, "report-task.txt"), "utf8"));
    return m ? m[1].trim() : null;
  } catch { return null; }
}
export function ceTaskIdFrom(output, workDir) {
  const m = /api\/ce\/task\?id=([\w-]+)/.exec(output);
  return m ? m[1] : readCeTaskId(workDir);
}

// Erro acionável para falha do scanner (permissão, Java ausente ou genérica).
export function scannerFailure({ code, output, projectKey }) {
  if (/not authorized to analyze|insufficient privileges|HTTP 403|\b403\b.*forbidden/i.test(output)) {
    return new AuditError(
      `o token não tem permissão para analisar o projeto "${projectKey}" no servidor (HTTP 403). ` +
      "Use um token de usuário com a permissão \"Execute Analysis\" nesse projeto (e \"Create Projects\" se ele ainda não existir).",
    );
  }
  const tail = output.split("\n").slice(-25).join("\n");
  const javaHint = /\bjre\b|java_home|java: not found|no java/i.test(output)
    ? "\nDica: sem Docker o scanner precisa de um JRE: instale o Java 17+ ou use um SonarQube >= 10.6 (que fornece o JRE ao scanner)." : "";
  return new AuditError(`sonar-scanner falhou (código ${code}):\n${tail}${javaHint}`);
}
