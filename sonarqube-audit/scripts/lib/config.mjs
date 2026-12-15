// Constantes centrais da skill. Alterar versões de imagem apenas aqui.
import os from "node:os";
import path from "node:path";

export const SONAR_IMAGE = "sonarqube:26.11.0.134175-community";
export const SCANNER_IMAGE = "sonarsource/sonar-scanner-cli:12.4.0.4321_8.4.0";

export const CONTAINER_NAME = "sonarqube-audit-server";
export const NETWORK_NAME = "sonarqube-audit-net";
export const VOLUMES = {
  data: "sonarqube-audit-data",
  extensions: "sonarqube-audit-extensions",
  logs: "sonarqube-audit-logs",
};
// Cache do scanner (plugins de análise baixados do servidor), reaproveitado entre execuções.
export const SCANNER_CACHE_VOLUME = "sonarqube-audit-scanner-cache";
export const SCANNER_USER_HOME = "/opt/sonar-scanner/.sonar";
export const SCANNER_CONTAINER_PREFIX = "sonarqube-audit-scanner";

export const DEFAULT_PORT = 9000;
export const STARTUP_TIMEOUT_MS = 5 * 60 * 1000;
export const ANALYSIS_TIMEOUT_MS = 10 * 60 * 1000;
export const SCANNER_TIMEOUT_MS = 60 * 60 * 1000; // completude acima de velocidade; ajustável com --scanner-timeout <min>
export const POLL_MS = 2000;

// SONARQUBE_AUDIT_CONFIG_DIR: isola credenciais/lock (usado pelos testes para nunca tocar a home do usuário).
export const CONFIG_DIR = process.env.SONARQUBE_AUDIT_CONFIG_DIR || path.join(os.homedir(), ".config", "sonarqube-audit");
export const CREDENTIALS_FILE = path.join(CONFIG_DIR, "credentials.json");
export const LOCK_FILE = path.join(CONFIG_DIR, "server.lock");
export const LOCK_WAIT_MS = 10 * 60 * 1000;
export const LOCK_STALE_MS = 6 * 60 * 60 * 1000;
export const TOKEN_PREFIX = "sonarqube-audit";
export const WORK_ROOT = path.join(os.tmpdir(), "sonarqube-audit");

// Exclusões. Em repositórios git, o git decide o que é ignorado; só estas pastas valem sempre
// (saída da própria skill, metadados do git e dependências instaladas, que nunca são código do projeto).
export const ALWAYS_EXCLUDE_DIRS = [".git", "sonarqube-reports", "node_modules", "bower_components"];
// Fora de um repositório git não há .gitignore confiável: também saem as pastas usuais de build/dependências.
export const FALLBACK_EXCLUDE_DIRS = ["vendor", "dist", "build", "target", ".angular", "coverage"];
export const EXCLUDE_DIRS = [...ALWAYS_EXCLUDE_DIRS, ...FALLBACK_EXCLUDE_DIRS];
export const EXCLUDE_FILE_GLOBS = ["**/*.min.js", "**/*.min.css", "**/jquery*.js", "**/jquery*.css"];

// Linha de comando do scanner: acima disso (limite de ~32k no Windows) as propriedades vão para um arquivo.
export const SCANNER_ARGS_LIMIT = 24000;
export const BUILD_TIMEOUT_MS = 30 * 60 * 1000;
// Scanner sem Docker (modo servidor com --publish): linha 4.x, que ainda aceita Node >= 18 (a 5.x exige Node >= 22.12).
export const SCANNER_NPM_VERSION = "4.3.5";

export const SEVERITIES = ["BLOCKER", "CRITICAL", "MAJOR", "MINOR", "INFO"];

// Modo aproximado: versões EXATAS (reprodutível). A tabela scripts/lib/sonarjs-map.json é gerada para a versão do plugin
// daqui; ao mudar qualquer versão, rode scripts/maintenance/gen-sonarjs-map.mjs e versione a tabela (ver tests/README.md).
export const FALLBACK_DEPS = {
  eslint: "9.39.5",
  "eslint-plugin-sonarjs": "4.2.3",
  "typescript-eslint": "8.76.0",
  typescript: "6.0.3",
};
