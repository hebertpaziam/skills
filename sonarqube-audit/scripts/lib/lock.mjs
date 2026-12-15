// Lock de arquivo para uso exclusivo do SonarQube local (uma execução por vez).
import fs from "node:fs";
import path from "node:path";
import { LOCK_STALE_MS, LOCK_WAIT_MS } from "./config.mjs";
import { AuditError, isPidAlive, log, sleep } from "./util.mjs";

function readLock(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; }
}

// Abandonado: conteúdo ilegível, processo morto ou mais antigo que staleMs.
export function isStale(info, { now = Date.now(), staleMs = LOCK_STALE_MS, alive = isPidAlive } = {}) {
  if (!info || !Number.isInteger(info.pid)) return true;
  if (!alive(info.pid)) return true;
  return !(now - Date.parse(info.startedAt) < staleMs);
}

function tryCreate(file, info) {
  try {
    const fd = fs.openSync(file, "wx", 0o600);
    fs.writeSync(fd, JSON.stringify(info));
    fs.closeSync(fd);
    return true;
  } catch (e) {
    if (e.code === "EEXIST") return false;
    throw e;
  }
}

// Adquire o lock; aguarda enquanto outro processo vivo o detém. Retorna release().
export async function acquireLock(file, { projectRoot, waitMs = LOCK_WAIT_MS, staleMs = LOCK_STALE_MS, pollMs = 5000 } = {}) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const info = { pid: process.pid, startedAt: new Date().toISOString(), projectRoot };
  const deadline = Date.now() + waitMs;
  let warned = false;
  for (;;) {
    if (tryCreate(file, info)) break;
    const holder = readLock(file);
    if (isStale(holder, { staleMs })) {
      log("lock abandonado de uma execução anterior; removendo");
      try { fs.unlinkSync(file); } catch { /* outro processo pode ter removido */ }
      continue;
    }
    if (Date.now() >= deadline) {
      throw new AuditError(
        `outra auditoria (pid ${holder.pid}, projeto ${holder.projectRoot || "?"}) está usando o SonarQube local desde ${holder.startedAt}. ` +
        `Aguarde ela terminar e rode novamente (ou remova ${file} se tiver certeza de que não há outra execução).`,
      );
    }
    if (!warned) { log(`aguardando outra auditoria em andamento (pid ${holder.pid}) liberar o SonarQube local...`); warned = true; }
    await sleep(pollMs);
  }

  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    if (readLock(file)?.pid === process.pid) { try { fs.unlinkSync(file); } catch { /* já removido */ } }
    process.off("exit", release);
  };
  process.on("exit", release);
  return release;
}
