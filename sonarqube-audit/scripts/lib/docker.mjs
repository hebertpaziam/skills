// Ciclo de vida do SonarQube Community e do scanner via Docker.
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import {
  CONTAINER_NAME, DEFAULT_PORT, NETWORK_NAME, SCANNER_CACHE_VOLUME,
  SCANNER_CONTAINER_PREFIX, SCANNER_IMAGE, SCANNER_TIMEOUT_MS, SCANNER_USER_HOME, SONAR_IMAGE,
  STARTUP_TIMEOUT_MS, VOLUMES, WORK_ROOT,
} from "./config.mjs";
import { AuditError, fetchWithTimeout, log, run, sleep } from "./util.mjs";
import {
  buildScannerProps, ceTaskIdFrom, containerPaths, exceedsArgsLimit, scannerArgs, scannerFailure, serializeProperties,
} from "./scanner-props.mjs";

const docker = (...args) => run("docker", args);

// -> { ok, reason }
export function dockerStatus() {
  const r = docker("info", "--format", "{{.ServerVersion}}");
  if (r.error) return { ok: false, reason: "docker não encontrado no PATH" };
  if (r.status === 0) return { ok: true };
  const err = `${r.stderr || ""}`;
  if (/permission denied/i.test(err)) {
    return { ok: false, reason: "sem permissão no socket do Docker (adicione o usuário ao grupo `docker` ou use sudo)" };
  }
  return { ok: false, reason: "daemon do Docker não está em execução" };
}

function isPortFree(port) {
  return new Promise((resolve) => {
    const s = net.createServer().once("error", () => resolve(false))
      .once("listening", () => s.close(() => resolve(true))).listen(port, "127.0.0.1");
  });
}

async function pickPort(preferred) {
  if (await isPortFree(preferred)) return preferred;
  return new Promise((resolve, reject) => {
    const s = net.createServer().once("error", reject).listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}

// -> null (não existe) | { running, image, port }
export function containerState() {
  const r = docker("inspect", "--format", "{{.State.Running}}|{{.Config.Image}}|{{json .HostConfig.PortBindings}}", CONTAINER_NAME);
  if (r.status !== 0) return null;
  const [running, image, bindings] = r.stdout.trim().split("|");
  let port = null;
  try { port = Number(JSON.parse(bindings)?.["9000/tcp"]?.[0]?.HostPort) || null; } catch { /* sem binding */ }
  return { running: running === "true", image, port };
}

// Decisão pura do que fazer com o container dedicado.
//   create   : não existe
//   recreate : existe com imagem diferente da fixada (volumes preservados) ou sem porta publicada
//   reuse    : já está rodando com a imagem certa
//   start    : parado com a imagem certa
export function planContainer(state, image = SONAR_IMAGE) {
  if (!state) return "create";
  if (state.image !== image || !state.port) return "recreate";
  return state.running ? "reuse" : "start";
}

// Só para o container se foi esta execução que o iniciou e não pediram para mantê-lo.
export const shouldStop = ({ startedByUs, keep }) => Boolean(startedByUs) && !keep;

export async function fetchStatus(baseUrl) {
  try {
    const res = await fetchWithTimeout(`${baseUrl}/api/system/status`, {}, 5000);
    return (await res.json()).status;
  } catch { return null; }
}

// Baixa a imagem se ainda não existir localmente (sem timeout: o primeiro download pode ser longo).
export function ensureImage(image) {
  if (docker("image", "inspect", image).status === 0) return;
  log(`baixando a imagem ${image} (somente na primeira vez; pode demorar)...`);
  const r = run("docker", ["pull", image], { stdio: ["ignore", "ignore", "pipe"] });
  if (r.status !== 0) throw new AuditError(`falha ao baixar a imagem ${image}: ${(r.stderr || "").trim().slice(-400)}`);
}

function createContainer(port) {
  log(`criando container SonarQube Community (${SONAR_IMAGE}) na porta ${port}...`);
  const r = docker(
    "run", "-d", "--name", CONTAINER_NAME, "--network", NETWORK_NAME,
    "-p", `127.0.0.1:${port}:9000`,
    "-v", `${VOLUMES.data}:/opt/sonarqube/data`,
    "-v", `${VOLUMES.extensions}:/opt/sonarqube/extensions`,
    "-v", `${VOLUMES.logs}:/opt/sonarqube/logs`,
    SONAR_IMAGE,
  );
  if (r.status !== 0) throw new AuditError(`falha ao criar o container: ${r.stderr}`);
}

// Garante o container rodando e `UP`. Retorna { baseUrl, port, startedByUs }.
export async function ensureServer(preferredPort = DEFAULT_PORT) {
  ensureImage(SONAR_IMAGE);
  docker("network", "create", NETWORK_NAME); // idempotente (falha se já existe)
  const st = containerState();
  let plan = planContainer(st);
  let port = st?.port;
  let startedByUs = plan !== "reuse";

  if (plan === "recreate") {
    log(st.image !== SONAR_IMAGE
      ? `container usa ${st.image}; recriando com ${SONAR_IMAGE} (os volumes preservam os dados; o SonarQube migra o banco)...`
      : "container sem porta publicada; recriando...");
    docker("rm", "-f", CONTAINER_NAME);
    plan = "create";
  }
  if (plan === "start") {
    log("iniciando container SonarQube existente...");
    const r = docker("start", CONTAINER_NAME);
    if (r.status !== 0) {
      if (!/port is already allocated|address already in use/i.test(r.stderr || "")) throw new AuditError(`falha ao iniciar o container: ${r.stderr}`);
      // porta original ocupada: recria o container (os volumes nomeados preservam os dados) em porta livre
      log(`porta ${port} ocupada; recriando o container em outra porta...`);
      docker("rm", "-f", CONTAINER_NAME);
      plan = "create";
    }
  }
  if (plan === "create") {
    port = await pickPort(preferredPort);
    createContainer(port);
  }

  const baseUrl = `http://127.0.0.1:${port}`;
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const status = await fetchStatus(baseUrl);
    if (status === "UP") return { baseUrl, port, startedByUs };
    if (status === "DB_MIGRATION_NEEDED") {
      await fetchWithTimeout(`${baseUrl}/api/system/migrate_db`, { method: "POST" }, 10000).catch(() => {});
    }
    const s = containerState();
    if (!s?.running) throw serverFailure("o container encerrou antes de ficar UP");
    await sleep(3000);
  }
  throw serverFailure("timeout aguardando o SonarQube ficar UP");
}

function serverFailure(reason) {
  const logs = docker("logs", "--tail", "30", CONTAINER_NAME);
  return new AuditError(
    `${reason}.\nÚltimos logs:\n${(logs.stdout || "") + (logs.stderr || "")}\n` +
    "Dicas: o Elasticsearch embutido exige `vm.max_map_count >= 262144` no host e ~2-4 GB de RAM livres. " +
    "Linux/WSL2: `sudo sysctl -w vm.max_map_count=262144` (para persistir, grave `vm.max_map_count=262144` em /etc/sysctl.d/). " +
    "Windows com Docker Desktop: adicione `kernelCommandLine = \"sysctl.vm.max_map_count=262144\"` na seção `[wsl2]` de %USERPROFILE%\\.wslconfig e rode `wsl --shutdown`. " +
    "Se a imagem foi rebaixada para uma versão anterior, o banco não volta de versão: " +
    `remova os volumes (docker rm -f ${CONTAINER_NAME}; docker volume rm ${Object.values(VOLUMES).join(" ")}) e rode novamente.`,
  );
}

export function stopServer() {
  docker("stop", CONTAINER_NAME);
}

// ---------------------------------------------------------------------------
// Scanner
// ---------------------------------------------------------------------------
// Executa o scanner em container. Retorna { ceTaskId, javaBinaries: "project"|"empty"|"n/a", startedAt }.
//   hostUrl/network/addHost: modo Docker usa a rede do servidor local; modo servidor usa a URL do servidor
//   (localhost reescrito para host.docker.internal) na rede padrão.
//   java: { binaries: [rel...] (classes compiladas no projeto), libraries: [abs...] (jars) }
export function runScanner({
  projectRoot, projectKey, token, hasJava = false, hostUrl = `http://${CONTAINER_NAME}:9000`, network = NETWORK_NAME, addHost = false,
  projectProps = {}, exclusions = [], java = { binaries: [], libraries: [] }, timeoutMs = SCANNER_TIMEOUT_MS,
}) {
  ensureImage(SCANNER_IMAGE);
  // Diretório de trabalho do scanner no host: permite ler o report-task.txt ao final.
  const keyDir = path.join(WORK_ROOT, projectKey);
  const workDir = path.join(keyDir, "scannerwork");
  fs.rmSync(workDir, { recursive: true, force: true });
  fs.mkdirSync(workDir, { recursive: true });
  fs.chmodSync(workDir, 0o777); // o scanner roda com outro uid dentro do container
  const mounts = [
    "--mount", `type=bind,src=${projectRoot},dst=/usr/src,readonly`,
    "--mount", `type=bind,src=${workDir},dst=/scannerwork`,
    "--mount", `type=volume,src=${SCANNER_CACHE_VOLUME},dst=${SCANNER_USER_HOME}`,
  ];

  const m2 = path.join(os.homedir(), ".m2", "repository");
  const mapped = containerPaths({ projectRoot, binariesRel: java.binaries, libraries: java.libraries, m2Dir: fs.existsSync(m2) ? m2 : null });
  if (mapped.libraries.some((l) => l.startsWith("/m2/"))) mounts.push("--mount", `type=bind,src=${m2},dst=/m2,readonly`);
  if (mapped.dropped) log(`${mapped.dropped} biblioteca(s) fora de ~/.m2 e do projeto não foram informadas ao scanner`);

  let javaBinaries = "n/a";
  let binaries = mapped.binaries;
  if (hasJava) {
    if (binaries.length || "sonar.java.binaries" in projectProps) javaBinaries = "project";
    else {
      const empty = path.join(WORK_ROOT, "empty-bin");
      fs.mkdirSync(empty, { recursive: true });
      mounts.push("--mount", `type=bind,src=${empty},dst=/opt/empty-bin,readonly`);
      binaries = ["/opt/empty-bin"];
      javaBinaries = "empty";
    }
  }

  const { overrides, full } = buildScannerProps({
    projectProps, projectKey, hostUrl, workingDir: "/scannerwork", exclusions, javaBinaries: binaries, javaLibraries: mapped.libraries,
  });
  let args = scannerArgs(overrides);
  if (exceedsArgsLimit(args)) {
    const file = path.join(keyDir, "scanner.properties");
    fs.writeFileSync(file, serializeProperties(full));
    mounts.push("--mount", `type=bind,src=${file},dst=/scanner/scanner.properties,readonly`);
    args = ["-Dproject.settings=/scanner/scanner.properties"];
    log("muitas propriedades para a linha de comando: usando um scanner.properties mesclado");
  }

  const name = `${SCANNER_CONTAINER_PREFIX}-${process.pid}`;
  docker("rm", "-f", name); // sobra de uma execução anterior com o mesmo pid
  log(`executando sonar-scanner (pode levar alguns minutos; limite ${Math.round(timeoutMs / 60000)} min)...`);
  const startedAt = Date.now();
  const r = run("docker", [
    "run", "--rm", "--name", name, ...(network ? ["--network", network] : []), ...(addHost ? ["--add-host=host.docker.internal:host-gateway"] : []),
    "-e", `SONAR_TOKEN=${token}`,
    "-e", `SONAR_USER_HOME=${SCANNER_USER_HOME}`,
    ...mounts, SCANNER_IMAGE, ...args,
  ], { timeout: timeoutMs, killSignal: "SIGKILL" });
  if (r.error?.code === "ETIMEDOUT" || (r.signal && r.status === null)) {
    docker("rm", "-f", name);
    throw new AuditError(
      `o sonar-scanner excedeu o limite de ${Math.round(timeoutMs / 60000)} min e foi encerrado. ` +
      "Para projetos grandes, aumente o limite com `--scanner-timeout <minutos>`.",
    );
  }
  const out = `${r.stdout || ""}\n${r.stderr || ""}`;
  if (r.status !== 0) throw scannerFailure({ code: r.status, output: out, projectKey });
  return { ceTaskId: ceTaskIdFrom(out, workDir), javaBinaries, startedAt };
}
