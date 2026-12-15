import assert from "node:assert/strict";
import test from "node:test";
import { computeDiff } from "../scripts/lib/diff.mjs";
import { renderReport } from "../scripts/lib/render.mjs";
import { fixture, matchSnapshot } from "./helpers.mjs";

const ctx = (hasOpenspec) => ({ projectName: "demo", date: "2026-12-15", fileName: "demo_2026-12-15T120000.md", hasOpenspec });
const render = (name, hasOpenspec = false) => {
  const data = fixture(`report/${name}.json`);
  return renderReport({ data, diff: computeDiff(data), enrich: { rules: { "java:S2095": { como_corrigir: "Use `try (var in = ...)` em vez de <fechar manualmente>." } } }, ctx: ctx(hasOpenspec) });
};

test("snapshot: SonarQube com histórico e OpenSpec", () => matchSnapshot("report-sonar.md", render("sonar", true)));
test("snapshot: primeira auditoria", () => matchSnapshot("report-first.md", render("first")));
test("snapshot: modo aproximado", () => matchSnapshot("report-approx.md", render("approx")));

test("tabelas mantêm o número de colunas mesmo com | e HTML nas mensagens", () => {
  for (const name of ["sonar", "first", "approx"]) {
    let cols = 0;
    for (const line of render(name).split("\n")) {
      if (!line.startsWith("|")) { cols = 0; continue; }
      const n = line.replace(/\\\|/g, "").split("|").length;
      if (!cols) cols = n; else assert.equal(n, cols, `${name}: ${line}`);
    }
  }
});

test("REMOVED aparece com o rótulo abrangente", () => {
  assert.match(render("sonar"), /➖ N\/A \(removida pelo SonarQube: arquivo removido\/excluído ou regra desativada\) \| 1 \|/);
});

test("impacto MQR traduz todas as severidades, inclusive BLOCKER e INFO", () => {
  const data = fixture("report/first.json");
  data.issues[0].impacts = [{ quality: "MAINTAINABILITY", severity: "BLOCKER" }, { quality: "SECURITY", severity: "INFO" }];
  const md = renderReport({ data, diff: computeDiff(data), enrich: {}, ctx: ctx(false) });
  assert.match(md, /_\(Manut\.:Bloqueador, Seg\.:Info\)_/);
  assert.doesNotMatch(md, /:BLOCKER|:INFO/);
});

test("Metodologia: build Java falho, publicação no servidor e coleta incompleta", () => {
  const data = fixture("report/first.json");
  Object.assign(data.meta, {
    mode: "server", java_binaries: "empty", java_build: "failed", java_build_command: "./mvnw -q compile",
    java_build_error: "ERROR: cannot find symbol <Foo>", server_scan: "published", analysis_date: "2026-12-15T10:00:00+0000",
  });
  const md = renderReport({ data, diff: computeDiff(data), enrich: {}, ctx: ctx(false) });
  assert.match(md, /o build automático \(`\.\/mvnw -q compile`\) falhou.*cannot find symbol &lt;Foo&gt;/);
  assert.match(md, /nova análise foi publicada.*2026-12-15T10:00:00\+0000/);
  assert.doesNotMatch(md, /a compilação não foi autorizada/);

  data.meta.server_scan = "last-analysis";
  const last = renderReport({ data, diff: computeDiff(data), enrich: {}, ctx: ctx(false) });
  assert.match(last, /última análise existente no servidor \(2026-12-15T10:00:00\+0000\).*--no-scan/);
  assert.doesNotMatch(last, /nova análise foi publicada/);
});

test("hotspots: ordem Alta > Média > Baixa, categoria visível e nenhuma severidade", () => {
  const md = renderReport({ data: fixture("report/sonar.json"), diff: null, enrich: {}, ctx: ctx(false) });
  const rows = md.split("\n").filter((l) => /^\| \d \| `src\/[RWH]\.java`/.test(l));
  assert.deepEqual(rows.map((l) => l.match(/🔴 Alta|🟡 Média|🟢 Baixa/)[0]), ["🔴 Alta", "🟡 Média", "🟢 Baixa"]);
  assert.match(rows[1], /\| cors \|/);
});

test("Metodologia do modo aproximado cita a tabela do SonarQube e lista regras sem mapeamento", () => {
  const out = render("approx");
  assert.match(out, /tabela gerada a partir do SonarQube 26\.11\.0\.134175, para o `eslint-plugin-sonarjs` 4\.2\.3/);
  assert.match(out, /Severidade não mapeada \(assumida como MAJOR; regra ausente da tabela\): `S9999`\./);
  const data = fixture("report/approx.json");
  data.meta.unmapped_rules = [];
  assert.doesNotMatch(renderReport({ data, diff: computeDiff(data), enrich: {}, ctx: ctx(false) }), /Severidade não mapeada/);
});
