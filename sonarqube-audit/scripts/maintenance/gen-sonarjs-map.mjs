#!/usr/bin/env node
// Manutenção (rodar manualmente, precisa de Docker): gera scripts/lib/sonarjs-map.json para as versões fixadas em
// FALLBACK_DEPS. Sobe o SonarQube real (mesmo lock/ciclo de vida da auditoria), lê as regras JS/TS e o perfil "Sonar way"
// e liga cada regra do eslint-plugin-sonarjs ao código Sonar (extraído de meta.docs.url).
//   node scripts/maintenance/gen-sonarjs-map.mjs [--port N] [--keep]
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { DEFAULT_PORT, FALLBACK_DEPS, LOCK_FILE } from "../lib/config.mjs";
import { ensureServer, shouldStop, stopServer } from "../lib/docker.mjs";
import { MAP_FILE, installToolchain } from "../lib/fallback-eslint.mjs";
import { acquireLock } from "../lib/lock.mjs";
import { SonarClient, bootstrap, revokeToken } from "../lib/sonar-api.mjs";
import { AuditError, log } from "../lib/util.mjs";

const args = process.argv.slice(2);
const opt = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };

// Todas as páginas de api/rules/search (limite de 500 por página).
async function searchRules(admin, params) {
  const out = [];
  for (let p = 1; ; p++) {
    const r = await admin.get("/api/rules/search", { ...params, ps: 500, p });
    out.push(...(r.rules || []));
    if (p * 500 >= r.total) return out;
  }
}

// Códigos `S\d+` ativos no perfil padrão do servidor (js e ts): é o perfil que um scan do SonarQube usa ("Sonar way core" na 26.x).
async function sonarWayCodes(admin) {
  const profiles = (await admin.get("/api/qualityprofiles/search", {})).profiles || [];
  const codes = new Set();
  for (const lang of ["js", "ts"]) {
    const prof = profiles.find((x) => x.language === lang && x.isDefault);
    if (!prof) throw new AuditError(`perfil padrão de ${lang} não encontrado no SonarQube (perfis: ${profiles.map((x) => `${x.language}/${x.name}`).join(", ")})`);
    log(`perfil padrão de ${lang}: ${prof.name}`);
    for (const r of await searchRules(admin, { qprofile: prof.key, activation: "true", languages: lang })) {
      const m = /:(S\d+)$/.exec(r.key);
      if (m) codes.add(m[1]);
    }
  }
  return codes;
}

async function main() {
  const { dir } = installToolchain();
  const plugin = createRequire(path.join(dir, "package.json"))("eslint-plugin-sonarjs");
  const pluginRules = (plugin.default || plugin).rules;
  const pluginVersion = JSON.parse(fs.readFileSync(path.join(dir, "node_modules", "eslint-plugin-sonarjs", "package.json"), "utf8")).version;
  if (pluginVersion !== FALLBACK_DEPS["eslint-plugin-sonarjs"]) throw new AuditError("toolchain instalado difere de FALLBACK_DEPS");

  const keep = args.includes("--keep");
  const releaseLock = await acquireLock(LOCK_FILE, { projectRoot: "gen-sonarjs-map" });
  let srv, session;
  try {
    srv = await ensureServer(Number(opt("port")) || DEFAULT_PORT);
    session = await bootstrap(srv.baseUrl, "sonarqube-audit-maintenance", "sonarqube-audit-maintenance");
    const admin = session.admin;
    const sonarVersion = await new SonarClient(srv.baseUrl, { token: session.token }).version();

    log("lendo as regras JS/TS do SonarQube...");
    const sonar = new Map(); // S-code -> { severity, type }
    for (const r of await searchRules(admin, { languages: "js,ts" })) {
      const m = /:(S\d+)$/.exec(r.key);
      if (m && !sonar.has(m[1])) sonar.set(m[1], { severity: r.severity, type: r.type });
    }
    const way = await sonarWayCodes(admin);
    const rules = {};
    const skipped = [];
    for (const name of Object.keys(pluginRules).sort()) {
      const docs = pluginRules[name].meta?.docs || {};
      const code = /\/(S\d+)(\/|$)/.exec(docs.url || "")?.[1];
      const info = code && sonar.get(code);
      if (!info) { skipped.push(name); continue; } // sem equivalente no SonarQube: fica fora da tabela (não é ativada)
      rules[name] = {
        code, severity: info.severity, type: info.type, hotspot: info.type === "SECURITY_HOTSPOT", // na 26.x (MQR) as regras JS/TS já vêm como issues (S2245, S1313...)
        sonar_way: way.has(code), requires_type_checking: docs.requiresTypeChecking === true,
      };
    }
    const map = { plugin_version: pluginVersion, sonar_version: sonarVersion, generated_at: new Date().toISOString(), rules };
    fs.writeFileSync(MAP_FILE, `${JSON.stringify(map, null, 2)}\n`);
    const active = Object.values(rules).filter((r) => r.sonar_way && !r.requires_type_checking).length;
    log(`tabela gravada: ${Object.keys(rules).length} regras (${active} ativas: Sonar way sem verificação de tipos); ${skipped.length} regras do plugin sem equivalente no SonarQube`);
  } finally {
    if (session) await session.admin.post("/api/projects/delete", { project: "sonarqube-audit-maintenance" }, { allow: [400, 404] }).catch(() => {});
    if (session) await revokeToken(session.admin, session.tokenName).catch(() => log("aviso: não foi possível revogar o token desta execução"));
    if (srv && shouldStop({ startedByUs: srv.startedByUs, keep })) stopServer();
    releaseLock();
  }
}

try { await main(); } catch (e) {
  if (e instanceof AuditError) { process.stderr.write(`ERRO: ${e.message}\n`); process.exit(1); }
  throw e;
}
