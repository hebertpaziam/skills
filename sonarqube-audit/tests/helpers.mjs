// Helpers de teste (somente node:*): fetch simulado por rotas e snapshots.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const FIXTURES = path.join(HERE, "fixtures");
export const fixture = (name) => JSON.parse(fs.readFileSync(path.join(FIXTURES, name), "utf8"));

// Substitui globalThis.fetch por um roteador: cada rota é { method?, path, handler(query, body, call) }.
// handler devolve objeto (JSON), string (texto), { status, body } ou lança um erro (falha de rede).
// Retorna { calls, restore }.
export function mockFetch(routes) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const u = new URL(url);
    const method = init.method || "GET";
    const query = Object.fromEntries(u.searchParams);
    const body = init.body ? Object.fromEntries(new URLSearchParams(init.body)) : {};
    const call = { method, path: u.pathname, query, body, n: calls.filter((c) => c.path === u.pathname).length + 1 };
    calls.push(call);
    const route = routes.find((r) => r.path === u.pathname && (!r.method || r.method === method));
    if (!route) return new Response(JSON.stringify({ errors: [{ msg: `rota não simulada: ${method} ${u.pathname}` }] }), { status: 404 });
    const res = await route.handler(query, body, call);
    if (res && typeof res === "object" && "status" in res && "body" in res) {
      return new Response(typeof res.body === "string" ? res.body : JSON.stringify(res.body), { status: res.status });
    }
    return new Response(typeof res === "string" ? res : JSON.stringify(res), { status: 200 });
  };
  return { calls, restore: () => { globalThis.fetch = original; } };
}

// Compara com tests/__snapshots__/<name>; grava quando ausente ou com UPDATE_SNAPSHOTS=1.
export function matchSnapshot(name, actual) {
  const file = path.join(HERE, "__snapshots__", name);
  if (process.env.UPDATE_SNAPSHOTS === "1" || !fs.existsSync(file)) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, actual);
    return;
  }
  assert.equal(actual, fs.readFileSync(file, "utf8"), `snapshot ${name} divergiu (UPDATE_SNAPSHOTS=1 para atualizar)`);
}

export function tmpDir(prefix = "sqa-test-") {
  return fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR || "/tmp"), prefix));
}
