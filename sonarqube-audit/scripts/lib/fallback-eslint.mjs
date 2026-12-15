// Modo aproximado: eslint-plugin-sonarjs sobre JS/TS, em versões exatas. Nunca instala globalmente.
// As regras ativas e a classificação (código Sonar, severidade, tipo, hotspot) vêm de sonarjs-map.json,
// gerado a partir de um SonarQube real por scripts/maintenance/gen-sonarjs-map.mjs.
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FALLBACK_DEPS, WORK_ROOT } from "./config.mjs";
import { AuditError, listProjectFiles, log, run, sha1 } from "./util.mjs";

export const JS_TS_EXT = new Set(["js", "jsx", "mjs", "cjs", "ts", "tsx"]);
export const MAP_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "sonarjs-map.json");
const PROB = { BLOCKER: "HIGH", CRITICAL: "HIGH", MAJOR: "MEDIUM", MINOR: "LOW", INFO: "LOW" };

// fingerprint estável entre execuções: regra + arquivo + mensagem + ocorrência.
function addFingerprints(list) {
  const seen = new Map();
  for (const i of list) {
    const base = `${i.rule}|${i.file}|${i.message}`;
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    i.fingerprint = sha1(`${base}|${n}`);
  }
  return list;
}

export function loadMap(file = MAP_FILE) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

// Falha quando a tabela foi gerada para outra versão do plugin que a fixada.
export function assertMapMatches(map, deps = FALLBACK_DEPS) {
  if (map.plugin_version !== deps["eslint-plugin-sonarjs"]) {
    throw new AuditError(
      `a tabela scripts/lib/sonarjs-map.json foi gerada para eslint-plugin-sonarjs ${map.plugin_version}, mas a versão fixada é ${deps["eslint-plugin-sonarjs"]}.\n` +
      "Regenere com: node scripts/maintenance/gen-sonarjs-map.mjs (precisa de Docker) e versione a tabela.");
  }
}

// Regras a ativar: perfil "Sonar way" presente na tabela, sem as que exigem informação de tipos (não há tsconfig aqui).
export function activeRules(map) {
  return Object.entries(map.rules).filter(([, r]) => r.sonar_way && !r.requires_type_checking).map(([name]) => name).sort();
}

// Regras de teste (ex.: no-empty-test-file) só valem em arquivos de teste, como no SonarQube (que as aplica só aos "tests").
const isTestRule = (name) => name.includes("test");
const TEST_FILES = ["**/*.{test,spec}.{js,jsx,mjs,cjs,ts,tsx}", "**/__tests__/**/*.{js,jsx,mjs,cjs,ts,tsx}"];

export function eslintConfig(map) {
  const names = activeRules(map);
  const toRules = (list) => Object.fromEntries(list.map((n) => [`sonarjs/${n}`, "error"]));
  return `import sonarjs from "eslint-plugin-sonarjs";
import tseslint from "typescript-eslint";
export default [{
  files: ["**/*.{js,jsx,mjs,cjs,ts,tsx}"],
  languageOptions: { parser: tseslint.parser, parserOptions: { ecmaFeatures: { jsx: true } } },
  linterOptions: { reportUnusedDisableDirectives: "off" },
  plugins: { sonarjs },
  rules: ${JSON.stringify(toRules(names.filter((n) => !isTestRule(n))), null, 2)},
}, {
  files: ${JSON.stringify(TEST_FILES)},
  plugins: { sonarjs },
  rules: ${JSON.stringify(toRules(names.filter(isTestRule)), null, 2)},
}];
`;
}

const installedVersion = (dir, pkg) => {
  try { return JSON.parse(fs.readFileSync(path.join(dir, "node_modules", pkg, "package.json"), "utf8")).version; } catch { return null; }
};

// Instala (ou reinstala, se a versão diferir) as versões fixas em diretório temporário. Sem scripts, sem global.
export function installToolchain(deps = FALLBACK_DEPS) {
  const dir = path.join(WORK_ROOT, "eslint-env");
  fs.mkdirSync(dir, { recursive: true });
  const bin = path.join(dir, "node_modules", "eslint", "bin", "eslint.js");
  const stale = Object.entries(deps).filter(([pkg, v]) => installedVersion(dir, pkg) !== v);
  if (stale.length || !fs.existsSync(bin)) {
    log("instalando eslint + eslint-plugin-sonarjs (versões fixas) em diretório temporário (sem instalação global)...");
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: "sonarqube-audit-eslint", private: true, type: "module" }));
    const r = run("npm", ["install", "--prefix", dir, "--no-audit", "--no-fund", "--ignore-scripts", "--save-exact", "--loglevel=error",
      ...Object.entries(deps).map(([pkg, v]) => `${pkg}@${v}`)]);
    if (r.status !== 0 || !fs.existsSync(bin)) {
      throw new AuditError(`falha ao instalar o toolchain do modo aproximado:\n${(r.stderr || "").slice(-600)}`);
    }
  }
  return { dir, bin };
}

function ensureToolchain(map) {
  assertMapMatches(map);
  const { dir, bin } = installToolchain();
  const cfg = path.join(dir, "eslint.config.mjs");
  fs.writeFileSync(cfg, eslintConfig(map));
  return { dir, bin, cfg };
}

// URL da documentação da regra no plugin (de onde sai o código Sonar das regras fora da tabela).
function pluginUrls(dir) {
  const plugin = createRequire(path.join(dir, "package.json"))("eslint-plugin-sonarjs");
  const rules = (plugin.default || plugin).rules || {};
  return (name) => rules[name]?.meta?.docs?.url || null;
}

// Classifica uma regra do ESLint. Fora da tabela: severidade padrão MAJOR e mapped=false (nunca em silêncio).
export function classifyRule(name, map, urlOf = () => null) {
  const e = map.rules[name];
  if (e) return { code: e.code, severity: e.severity, type: e.hotspot ? "HOTSPOT" : e.type, mapped: true };
  const m = /\/(S\d+)(\/|$)/.exec(urlOf(name) || "");
  return { code: m ? m[1] : `sonarjs/${name}`, severity: "MAJOR", type: "CODE_SMELL", mapped: false };
}

// Saída JSON do ESLint -> issues/hotspots no schema de issues.json (função pura).
export function normalizeEslint(report, projectRoot, map, urlOf) {
  const issues = [], hotspots = [];
  const unmapped = new Map();
  for (const res of report) {
    const file = path.relative(projectRoot, res.filePath).split(path.sep).join("/");
    for (const m of res.messages) {
      if (!m.ruleId || !m.ruleId.startsWith("sonarjs/")) continue; // ignora erros de parse
      const name = m.ruleId.slice("sonarjs/".length);
      const { code, severity, type, mapped } = classifyRule(name, map, urlOf);
      if (!mapped) unmapped.set(code, m.ruleId);
      const base = { rule: code, file, line: m.line ?? null, message: m.message, source: "eslint-sonarjs", eslintRule: m.ruleId, ...(mapped ? {} : { mapped: false }) };
      if (type === "HOTSPOT") {
        hotspots.push({ key: null, ...base, category: null, probability: PROB[severity], status: "TO_REVIEW" });
      } else {
        issues.push({ key: null, ...base, type, severity, impacts: [], status: "OPEN", effort: null, effortMinutes: null });
      }
    }
  }
  return { issues, hotspots, unmapped: [...unmapped.keys()] };
}

export function detectLanguages(projectRoot) {
  const files = listProjectFiles(projectRoot);
  const counts = {};
  for (const f of files) {
    const ext = path.extname(f).slice(1).toLowerCase() || "(sem extensão)";
    counts[ext] = (counts[ext] || 0) + 1;
  }
  return { files, counts };
}

export function runEslintFallback(projectRoot, files) {
  const targets = files.filter((f) => JS_TS_EXT.has(path.extname(f).slice(1).toLowerCase()));
  if (!targets.length) throw new AuditError("o modo aproximado só analisa JS/TS e o projeto não possui esses arquivos");
  const map = loadMap();
  const { dir, bin, cfg } = ensureToolchain(map);
  const urlOf = pluginUrls(dir);

  const issues = [], hotspots = [];
  const unmapped = new Set();
  for (let i = 0; i < targets.length; i += 80) {
    const chunk = targets.slice(i, i + 80);
    const r = run(process.execPath, [bin, "--config", cfg, "--format", "json", "--no-warn-ignored", ...chunk],
      { cwd: projectRoot, shell: false });
    let report;
    try { report = JSON.parse(r.stdout); } catch {
      throw new AuditError(`falha ao executar o ESLint:\n${(r.stderr || r.stdout || "").slice(-600)}`);
    }
    const n = normalizeEslint(report, projectRoot, map, urlOf);
    issues.push(...n.issues); hotspots.push(...n.hotspots);
    n.unmapped.forEach((u) => unmapped.add(u));
  }
  addFingerprints(issues);
  addFingerprints(hotspots);
  for (const x of [...issues, ...hotspots]) x.key = `fb:${x.fingerprint}`;
  return { issues, hotspots, analyzedFiles: targets.length, unmappedRules: [...unmapped].sort(), plugin: { plugin_version: map.plugin_version, sonar_version: map.sonar_version } };
}
