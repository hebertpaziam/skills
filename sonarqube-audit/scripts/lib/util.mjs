// Utilitários compartilhados: processos, logging, varredura de arquivos com .gitignore.
import { spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { ALWAYS_EXCLUDE_DIRS, EXCLUDE_DIRS, EXCLUDE_FILE_GLOBS, FALLBACK_EXCLUDE_DIRS } from "./config.mjs";

const IS_WIN = process.platform === "win32";

export const log = (msg) => process.stderr.write(`[sonarqube-audit] ${msg}\n`);

export class AuditError extends Error {}

export function run(cmd, args, opts = {}) {
  return spawnSync(cmd, args, {
    encoding: "utf8",
    maxBuffer: 256 * 1024 * 1024,
    shell: IS_WIN, // resolve shims .cmd (npm/npx) no Windows
    ...opts,
  });
}

// fetch com timeout "referenciado": AbortSignal.timeout é unref e deixava o Node sair (exit 13) com a requisição pendente.
export async function fetchWithTimeout(url, init = {}, ms = 60000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try { return await fetch(url, { ...init, signal: ac.signal }); } finally { clearTimeout(t); }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const sha1 = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 16);
export const toPosix = (p) => p.split(path.sep).join("/");

export function sanitizeKey(name) {
  return name.replace(/[^A-Za-z0-9_.:-]/g, "-").replace(/^-+|-+$/g, "") || "project";
}

// Chave estável e única por diretório: nome legível + hash do caminho real.
// Pastas homônimas em caminhos diferentes não colidem; symlink e caminho real geram a mesma chave.
export function projectKeyFor(root) {
  let real;
  try { real = fs.realpathSync(root); } catch { real = path.resolve(root); }
  return `${sanitizeKey(path.basename(real))}-${crypto.createHash("sha1").update(real).digest("hex").slice(0, 8)}`;
}

// Escapes do formato .properties em valores: \\, \n, \t, \r e \uXXXX.
const unescapeValue = (v) => v.replace(/\\(u[0-9a-fA-F]{4}|.)/g, (_, c) =>
  c.length === 5 ? String.fromCharCode(parseInt(c.slice(1), 16)) : ({ n: "\n", t: "\t", r: "\r" }[c] ?? c));

// Lê um arquivo .properties (key=value ou key:value, continuação com "\", comentários # e !). Ausente -> {}.
export function readProperties(file) {
  let text;
  try { text = fs.readFileSync(file, "utf8"); } catch { return {}; }
  const props = {};
  let pending = "";
  for (const raw of text.split(/\r?\n/)) {
    let line = pending + raw.replace(/^\s+/, "");
    pending = "";
    if (!line || line.startsWith("#") || line.startsWith("!")) continue;
    if (/(^|[^\\])(\\\\)*\\$/.test(line)) { pending = line.slice(0, -1); continue; }
    const m = /^((?:\\.|[^=:\s\\])+)\s*[=:\s]\s*(.*)$/.exec(line);
    if (m) props[m[1].replace(/\\(.)/g, "$1")] = unescapeValue(m[2].trim());
    else props[line.trim()] = "";
  }
  if (pending) {
    const m = /^((?:\\.|[^=:\s\\])+)\s*[=:\s]\s*(.*)$/.exec(pending);
    if (m) props[m[1]] = unescapeValue(m[2].trim());
  }
  return props;
}

// Chave do projeto no Sonar. Servidor: SONAR_PROJECT_KEY > sonar.projectKey do projeto > derivada.
export function resolveProjectKey({ root, mode, env = process.env }) {
  if (mode === "server") {
    return env.SONAR_PROJECT_KEY
      || readProperties(path.join(root, "sonar-project.properties"))["sonar.projectKey"]
      || projectKeyFor(root);
  }
  return projectKeyFor(root);
}

export function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; }
}

// "1h30min" | "45min" | "2d" -> minutos (dia = 8h, como no Sonar).
export function effortToMinutes(effort) {
  if (!effort) return null;
  let total = 0;
  for (const [, n, unit] of String(effort).matchAll(/(\d+)\s*(d|h|min)/g)) {
    total += Number(n) * (unit === "d" ? 480 : unit === "h" ? 60 : 1);
  }
  return total || null;
}

export function formatMinutes(min) {
  if (!min) return "0min";
  const d = Math.floor(min / 480), h = Math.floor((min % 480) / 60), m = min % 60;
  return [d && `${d}d`, h && `${h}h`, m && `${m}min`].filter(Boolean).join(" ");
}

const BINARY_EXT = new Set(["class","jar","war","ear","zip","gz","rar","png","jpg","jpeg","gif","svg","ico","bmp","woff","woff2","ttf","eot","pyc","o","so","dll","pdf","lock"]);
const VENDORED = (n) => /\.min\.(js|css)$/i.test(n) || /^jquery.*\.(js|css)$/i.test(n);

const gitOut = (root, args) => {
  const r = run("git", ["-C", root, ...args], { shell: false });
  return r.status === 0 ? r.stdout.split("\0").filter(Boolean) : null;
};

export function isGitRepo(root) {
  const r = run("git", ["-C", root, "rev-parse", "--is-inside-work-tree"], { shell: false });
  return r.status === 0 && r.stdout.trim() === "true";
}

const eligible = (rel) => {
  const name = rel.slice(rel.lastIndexOf("/") + 1);
  return !BINARY_EXT.has(path.extname(name).slice(1).toLowerCase()) && !VENDORED(name);
};

// Fora do git: percorre o disco ignorando as pastas padrão de dependências/build.
function walkFiles(root) {
  const out = [];
  const stack = [root];
  while (stack.length) {
    const dir = stack.pop();
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { continue; }
    for (const ent of entries) {
      const abs = path.join(dir, ent.name);
      if (ent.isDirectory()) { if (!EXCLUDE_DIRS.includes(ent.name)) stack.push(abs); }
      else if (ent.isFile()) {
        const rel = toPosix(path.relative(root, abs));
        if (eligible(rel)) out.push(rel);
      }
    }
  }
  return out;
}

// Lista arquivos elegíveis (relativos, '/'). Em repositório git: tudo que o git não ignora
// (versionados + não rastreados), inclusive .gitignore aninhados e negações; senão, pastas padrão excluídas.
export function listProjectFiles(root) {
  const listed = isGitRepo(root) ? gitOut(root, ["ls-files", "-co", "--exclude-standard", "-z"]) : null;
  if (!listed) return walkFiles(root).sort();
  const out = new Set();
  for (const rel of listed) {
    if (rel.split("/").some((seg) => ALWAYS_EXCLUDE_DIRS.includes(seg)) || !eligible(rel)) continue;
    try { if (fs.lstatSync(path.join(root, rel)).isFile()) out.add(rel); } catch { /* removido do disco, ainda no índice */ }
  }
  return [...out].sort();
}

// Globs de `sonar.exclusions` da skill. Git: caminhos ignorados pelo próprio git; fora dele: pastas padrão.
// -> { source: "git"|"default", globs, skipped }  (skipped: entradas com `,` `*` `?`, que quebrariam o padrão)
export function scanExclusions(root) {
  const globs = [...ALWAYS_EXCLUDE_DIRS.map((d) => `**/${d}/**`), ...EXCLUDE_FILE_GLOBS];
  const ignored = isGitRepo(root) ? gitOut(root, ["ls-files", "-o", "-i", "--exclude-standard", "--directory", "-z"]) : null;
  if (!ignored) {
    globs.push(...FALLBACK_EXCLUDE_DIRS.map((d) => `**/${d}/**`));
    return { source: "default", globs: [...new Set(globs)], skipped: 0 };
  }
  let skipped = 0;
  for (const p of ignored) {
    if (/[,*?]/.test(p)) { skipped++; continue; }
    globs.push(p.endsWith("/") ? `${p}**` : p);
  }
  return { source: "git", globs: [...new Set(globs)], skipped };
}

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}
