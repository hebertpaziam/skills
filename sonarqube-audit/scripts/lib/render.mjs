// Renderiza o relatório Markdown (formato em references/report-template.md).
import { formatMinutes } from "./util.mjs";
import { SCANNER_IMAGE, SEVERITIES } from "./config.mjs";
import { RULE_HINTS } from "./rule-hints.mjs";

const SEV_ICON = { BLOCKER: "🔴", CRITICAL: "🟠", MAJOR: "🟡", MINOR: "🔵", INFO: "⚪" };
const SEV_MEANING = {
  BLOCKER: "Bugs ou vulnerabilidades que podem causar falhas em produção",
  CRITICAL: "Problemas de segurança ou bugs com alto impacto",
  MAJOR: "Code smells significativos que dificultam manutenção",
  MINOR: "Pequenos desvios de convenção ou boas práticas",
  INFO: "Sugestões de melhoria e observações",
};
const EMPTY = "Nenhuma violação encontrada nesta fase.";
// Probabilidade de vulnerabilidade do hotspot (do Sonar), em pt-BR.
const PROB_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 };
const PROB_TEXT = { HIGH: "🔴 Alta", MEDIUM: "🟡 Média", LOW: "🟢 Baixa" };
const RATING_ICON = { A: "🟢", B: "🟢", C: "🟡", D: "🟠", E: "🔴" };

// Chaves de linguagem do SonarQube (ncloc_language_distribution) -> nome legível. Desconhecida: exibe a chave.
const LANG_NAMES = {
  java: "Java", jsp: "JSP", js: "JavaScript", ts: "TypeScript", web: "HTML", css: "CSS", xml: "XML",
  py: "Python", kotlin: "Kotlin", cs: "C#", go: "Go", php: "PHP", ruby: "Ruby", scala: "Scala",
  vbnet: "VB.NET", yaml: "YAML", json: "JSON", docker: "Dockerfile", terraform: "Terraform",
  cloudformation: "CloudFormation", kubernetes: "Kubernetes", secrets: "Secrets", text: "Texto", flex: "Flex",
};

// Títulos: fonte única para o texto dos cabeçalhos e para as âncoras do Índice.
const TITLE = {
  index: "📋 Índice",
  summary: "📊 Resumo Executivo",
  previous: "🔁 Estado das Issues Anteriores",
  method: "⚠️ Metodologia e Limitações",
  severity: "🎯 Visão Geral por Severidade",
  files: "📁 Arquivos com Violações",
  rules: "📏 Regras Mais Violadas",
  hotspots: "🔥 Security Hotspots (a revisar)",
  plan: "🚀 Plano de Ação",
  glossary: "📖 Glossário",
  prompt: "🤖 Prompt para Correção Automatizada",
};

const PHASES = [
  { n: 1, icon: "🔴", title: "Correções Urgentes e Rápidas", desc: "🔴🟠 BLOCKER + CRITICAL | ⚡ Esforço ≤ 5min por item", sev: ["BLOCKER", "CRITICAL"], easy: true },
  { n: 2, icon: "🟠", title: "Correções Urgentes com Refatoração", desc: "🔴🟠 BLOCKER + CRITICAL | 🔧 Esforço > 5min por item", sev: ["BLOCKER", "CRITICAL"], easy: false },
  { n: 3, icon: "🟡", title: "Melhorias de Qualidade Rápidas", desc: "🟡 MAJOR | ⚡ Esforço ≤ 5min por item", sev: ["MAJOR"], easy: true },
  { n: 4, icon: "🔵", title: "Melhorias com Refatoração", desc: "🟡 MAJOR | 🔧 Esforço > 5min por item", sev: ["MAJOR"], easy: false },
  { n: 5, icon: "🟢", title: "Ajustes Finos", desc: "🔵⚪ MINOR + INFO", sev: ["MINOR", "INFO"], easy: null },
];
const phaseTitle = (p) => `${p.icon} Fase ${p.n} — ${p.title}`;

const GLOSSARY = [
  ["BLOCKER", "Bug ou vulnerabilidade que pode causar falha em produção. Deve ser corrigido imediatamente."],
  ["CRITICAL", "Problema de segurança ou bug com alto impacto no sistema. Prioridade alta."],
  ["MAJOR", "Code smell que dificulta a manutenção, legibilidade ou evolução do código."],
  ["MINOR", "Pequeno desvio de convenção ou boa prática. Baixo impacto."],
  ["INFO", "Sugestão de melhoria. Não é uma violação obrigatória."],
  ["Code Smell", "Código que funciona mas tem problemas de design que dificultam manutenção."],
  ["Vulnerabilidade", "Falha de segurança que pode ser explorada por atacantes."],
  ["Bug", "Erro no código que pode causar comportamento incorreto em tempo de execução."],
  ["Hotspot", "Código sensível a segurança que requer revisão manual. Não conta como vulnerabilidade até ser revisado."],
  ["Impacto (MQR)", "Modelo de qualidade do SonarQube: cada issue afeta uma qualidade de software (Segurança, Confiabilidade, Manutenibilidade) com impacto Bloqueador/Alto/Médio/Baixo/Info."],
  ["Rating (A–E)", "Nota calculada pelo próprio SonarQube para Manutenibilidade, Confiabilidade, Segurança e Revisão de Segurança (A = melhor, E = pior)."],
];

// Âncora no estilo GitHub/VS Code: minúsculas, remove emoji/pontuação, cada espaço vira "-".
export const slug = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "").replace(/ /g, "-");
const link = (text, title) => `[${text}](#${slug(title)})`;

// Texto de célula: escapa HTML fora de `código`, "|" e quebras de linha.
export function escText(s) {
  const flat = String(s ?? "").replace(/\r?\n/g, " ");
  return flat.split(/(`[^`]*`)/).map((part, i) => {
    const t = part.replace(/\|/g, "\\|");
    return i % 2 ? t : t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }).join("");
}

// Code span seguro para célula: "|" escapado e delimitador maior que qualquer sequência de crases interna.
export function code(s) {
  const t = String(s ?? "").replace(/\r?\n/g, " ").replace(/\|/g, "\\|");
  const longest = Math.max(0, ...(t.match(/`+/g) || []).map((r) => r.length));
  const d = "`".repeat(longest + 1);
  return longest ? `${d} ${t} ${d}` : `${d}${t}${d}`;
}

export const langNames = (langs) => (langs || []).map((k) => LANG_NAMES[k] || k).join(", ") || "n/d";

const sevRank = (s) => SEVERITIES.indexOf(s);
const sevTag = (s) => `${SEV_ICON[s] || ""} ${s}`.trim();
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
// Severidades de impacto do MQR (SonarQube 10.8+/2025+ inclui BLOCKER e INFO).
const IMPACT = { BLOCKER: "Bloqueador", HIGH: "Alto", MEDIUM: "Médio", LOW: "Baixo", INFO: "Info" };
const QUAL = { SECURITY: "Seg.", RELIABILITY: "Conf.", MAINTAINABILITY: "Manut." };

function impactText(i) {
  return (i.impacts || []).map((x) => `${QUAL[x.quality] || x.quality}:${IMPACT[x.severity] || x.severity}`).join(", ");
}

// Estado da issue conforme o modo: aproximado não compara; 1ª auditoria é tudo nova.
export function estado(issue, diff) {
  if (diff?.skipped) return "➖ n/d";
  if (!diff) return "🆕 nova";
  return diff.status.get(issue.key) === "persiste" ? "❌ persiste" : "🆕 nova";
}

function header(d, ctx) {
  const m = d.meta;
  const modeText = m.mode === "approximate"
    ? "aproximado (eslint-plugin-sonarjs)"
    : `SonarQube Community ${m.sonar_version || ""} (${m.mode === "server" ? "servidor" : "Docker"})`.replace(/\s+\)/, ")");
  const lines = [
    "# 🔍 Relatório de Auditoria SonarQube", "",
    `> **Projeto:** ${escText(ctx.projectName)}`,
    `> **Data:** ${ctx.date}`,
    `> **Modo de análise:** ${modeText}`,
    `> **Linguagens:** ${escText(langNames(m.languages))}`,
    `> **Arquivos analisados:** ${m.files_analyzed ?? "n/d"}`,
    `> **Perfil de regras:** ${m.mode === "approximate" ? "regras `sonarjs/*` do Sonar way (aproximado)" : "padrão do SonarQube (Sonar way)"}`,
    "",
  ];
  if (m.mode === "approximate") {
    lines.push(
      "> ⚠️ **RESULTADO APROXIMADO — NÃO EQUIVALE AO SONARQUBE.** Docker/servidor SonarQube não estavam disponíveis; " +
      "esta análise usou apenas `eslint-plugin-sonarjs` em arquivos JS/TS. Java, JSP, XML e arquivos de configuração **não foram analisados**, " +
      "e severidades/regras podem divergir do SonarQube real. Para um resultado fiel, execute novamente com Docker habilitado.", "",
    );
  }
  lines.push("---", "");
  return lines;
}

function summary(d, ctx, issuesByFile) {
  const m = d.meta;
  const filesWith = issuesByFile.size;
  const total = m.files_analyzed;
  const clean = total != null ? Math.max(0, total - filesWith) : null;
  const effort = d.issues.reduce((a, i) => a + (i.effortMinutes || 0), 0);
  const ratings = m.ratings || {};
  const ratingRow = (label, k) => `| ${label} | ${ratings[k] ? `**${ratings[k]}** ${RATING_ICON[ratings[k]]}` : "n/d"} |`;
  const rows = [
    "| Indicador | Valor |", "|-----------|-------|",
    `| Arquivos analisados | **${total ?? "n/d"}** |`,
    `| Total de violações | **${d.issues.length}** |`,
    `| Arquivos com violações | **${filesWith}**${total != null ? ` / ${total}` : ""} |`,
    `| Arquivos limpos | **${clean ?? "n/d"}** |`,
    `| Security Hotspots a revisar | **${d.hotspots.length}** |`,
    `| Esforço estimado total | **${m.mode === "approximate" ? "n/d (modo aproximado)" : formatMinutes(effort)}** |`,
  ];
  // Ratings são do SonarQube; no modo aproximado não existem e nada é calculado pela skill.
  if (m.mode !== "approximate") {
    rows.push(
      ratingRow("Rating de Manutenibilidade", "maintainability"),
      ratingRow("Rating de Confiabilidade", "reliability"),
      ratingRow("Rating de Segurança", "security"),
      ratingRow("Rating de Revisão de Segurança", "security_review"),
    );
  }
  return [
    `## ${TITLE.summary}`, "",
    "Este relatório reflete o **estado atual** do código conforme a análise executada nesta rodada. Os números vêm diretamente " +
    (m.mode === "approximate" ? "do ESLint (aproximação)." : "do SonarQube; nenhuma contagem é estimada por IA."), "",
    ...rows, "", "---", "",
  ];
}

function previousState(diff) {
  const out = [`## ${TITLE.previous}`, ""];
  if (!diff) {
    out.push("Primeira auditoria do projeto — sem histórico para comparar. Todas as violações abaixo são novas.", "", "---", "");
    return out;
  }
  if (diff.skipped) {
    out.push(`Comparação com execuções anteriores indisponível: ${diff.skipped}. Para ter histórico, use o modo SonarQube (Docker ou servidor).`, "", "---", "");
    return out;
  }
  const c = diff.counts;
  out.push(
    `Comparação determinística, feita pelo histórico do próprio SonarQube, entre esta execução e a análise anterior (${diff.baseline}).`, "",
    "| Indicador | Quantidade |", "|-----------|:----------:|",
    `| ✅ Corrigidas (não existem mais) | ${c.corrigidas} |`,
    `| ❌ Persistem (ainda no código) | ${c.persistem} |`,
    `| ➖ N/A (removida pelo SonarQube: arquivo removido/excluído ou regra desativada) | ${c.na} |`,
    `| 🆕 Novas (surgiram nesta execução) | ${c.novas} |`, "",
  );
  out.push("**Issues corrigidas desde o último relatório:**", "");
  if (!diff.corrigidas.length) out.push("Nenhuma issue corrigida desde o último relatório.");
  else {
    out.push("| # | Arquivo | Linha | Regra | Status |", "|---|---------|:-----:|-------|:------:|");
    diff.corrigidas.forEach((p, i) => out.push(`| ${i + 1} | ${code(p.file)} | ${p.line ?? "-"} | ${code(p.rule)} | ✅ corrigida |`));
  }
  out.push("", "---", "");
  return out;
}

function methodology(d, ctx) {
  const m = d.meta;
  const out = [`## ${TITLE.method}`, ""];
  if (m.mode === "approximate") {
    out.push(
      "**Modo de análise: aproximado (eslint-plugin-sonarjs).**", "",
      "- Apenas arquivos JS/TS foram analisados. Severidade, tipo e pertencimento ao perfil \"Sonar way\" vêm de uma tabela gerada a partir do SonarQube" +
        (m.fallback_map ? ` ${m.fallback_map.sonar_version}, para o \`eslint-plugin-sonarjs\` ${m.fallback_map.plugin_version}` : "") +
        "; parâmetros das regras e regras que exigem informação de tipos podem divergir do SonarQube real.",
      "- Esforço, impacto (MQR) e ratings não estão disponíveis neste modo; itens sem esforço entram como \"fácil\" no faseamento.",
      "- Não foram analisados: " + (m.not_analyzed?.length ? m.not_analyzed.map((x) => `\`.${x.ext}\` (${x.count})`).join(", ") : "nenhum outro tipo de arquivo") + ".",
    );
    if (m.unmapped_rules?.length) out.push(`- Severidade não mapeada (assumida como MAJOR; regra ausente da tabela): ${m.unmapped_rules.map((x) => `\`${x}\``).join(", ")}.`);
  } else {
    out.push(
      `**Modo de análise:** SonarQube Community ${m.sonar_version || ""} via ${m.mode === "server" ? "servidor existente" : "Docker"}` +
      (m.mode === "docker" ? ` (scanner \`${SCANNER_IMAGE.split("/").pop()}\`)` : "") + ".", "",
      "- Os resultados são os do próprio SonarQube com o perfil de regras padrão do servidor; severidade, impacto e ratings vêm do Sonar.",
      "- A edição Community não inclui análise de taint (fluxo de dados), então vulnerabilidades dependentes dela (ex.: injeções rastreadas entre métodos) podem não aparecer.",
      "- Security Hotspots são apresentados à parte e não contam como vulnerabilidades.",
    );
    if (m.exclusions_source === "git") out.push("- Arquivos analisados: todos os que o git não ignora (`.gitignore` e demais regras do repositório), exceto dependências instaladas (`node_modules`) e arquivos minificados.");
    else if (m.exclusions_source === "default") out.push("- Projeto fora de um repositório git: foram excluídos os diretórios padrão de dependências e build (`node_modules`, `dist`, `build`, `target`, `vendor`, `coverage`, `.angular`) e os arquivos minificados.");
    if (m.project_properties) out.push("- O `sonar-project.properties` do projeto foi respeitado (fontes, exclusões e demais chaves); as exclusões da skill foram somadas às dele.");
    const cmd = m.java_build_command ? ` (\`${m.java_build_command}\`)` : "";
    if (m.java_binaries === "empty") {
      if (m.java_build === "skipped") out.push("- ⚠️ Projeto Java analisado **sem bytecode** porque a compilação não foi autorizada: regras semânticas perdem precisão. Compile o projeto (`target/classes`/`build/classes`) e execute novamente para maior fidelidade.");
      else if (m.java_build === "failed") out.push(`- ⚠️ Projeto Java analisado **sem bytecode**: o build automático${cmd} falhou, então regras semânticas perdem precisão. Erro: ${escText(m.java_build_error || "n/d")}`);
      else out.push("- ⚠️ Projeto Java analisado **sem bytecode** (`target/classes`/`build/classes` ausentes): regras semânticas perdem precisão. Compile o projeto e execute novamente para maior fidelidade.");
    } else if (m.java_build === "success") {
      out.push(`- Projeto Java compilado pela skill${cmd}, sem executar testes, antes do scan; o scanner recebeu o bytecode${m.java_libraries ? ` e ${m.java_libraries} biblioteca(s)` : ""}.`);
    }
    if (m.mode === "server") {
      if (m.server_scan === "published") out.push(`- Uma nova análise foi publicada no servidor SonarQube configurado nesta execução${m.analysis_date ? ` (análise de ${m.analysis_date})` : ""}; os dados refletem o código atual.`);
      else if (m.analysis_date) out.push(`- Dados coletados da última análise existente no servidor (${m.analysis_date}); a skill não executou um novo scan (\`--no-scan\`).`);
    }
    if (m.truncated) {
      out.push(typeof m.truncated === "object"
        ? `- ⚠️ A coleta de issues ficou incompleta: ${m.truncated.collected} de ${m.truncated.total} issues coletadas (o particionamento da API do Sonar não cobriu tudo).`
        : "- ⚠️ A coleta de issues ficou incompleta (limite de 10.000 resultados do Sonar não totalmente contornado).");
    }
  }
  out.push("", "---", "");
  return out;
}

function severityOverview(d) {
  const out = [`## ${TITLE.severity}`, "", "| Severidade | Quantidade | Significado |", "|------------|:----------:|-------------|"];
  for (const s of SEVERITIES) out.push(`| ${sevTag(s)} | ${d.issues.filter((i) => i.severity === s).length} | ${SEV_MEANING[s]} |`);
  out.push("", "---", "");
  return out;
}

function filesSection(issuesByFile) {
  const rows = [...issuesByFile.entries()].map(([file, list]) => ({
    file, count: list.length, max: list.reduce((a, i) => (sevRank(i.severity) < sevRank(a) ? i.severity : a), "INFO"),
  })).sort((a, b) => sevRank(a.max) - sevRank(b.max) || b.count - a.count || a.file.localeCompare(b.file));
  const out = [
    `## ${TITLE.files}`, "",
    "Todos os arquivos com violações, ordenados por severidade máxima (BLOCKER → INFO) e, em empate, por quantidade decrescente.", "",
    "| # | Arquivo | Issues | Sev. Máxima |", "|---|---------|:------:|-------------|",
  ];
  if (!rows.length) out.push("| - | Nenhum arquivo com violações | 0 | - |");
  rows.forEach((r, i) => out.push(`| ${i + 1} | ${code(r.file)} | ${r.count} | ${sevTag(r.max)} |`));
  out.push("", "---", "");
  return out;
}

function rulesSection(d) {
  const by = new Map();
  for (const i of d.issues) {
    const e = by.get(i.rule) || { rule: i.rule, count: 0, severity: i.severity };
    e.count++;
    if (sevRank(i.severity) < sevRank(e.severity)) e.severity = i.severity;
    by.set(i.rule, e);
  }
  const rows = [...by.values()].sort((a, b) => b.count - a.count || sevRank(a.severity) - sevRank(b.severity));
  const out = [`## ${TITLE.rules}`, "", "| # | Regra | Ocorrências | Severidade | Descrição |", "|---|-------|:-----------:|------------|-----------|"];
  if (!rows.length) out.push("| - | Nenhuma regra violada | 0 | - | - |");
  rows.forEach((r, i) => out.push(`| ${i + 1} | ${code(r.rule)} | ${r.count} | ${sevTag(r.severity)} | ${escText(d.rules?.[r.rule]?.name || "")} |`));
  out.push("", "---", "");
  return out;
}

function hotspotsSection(d, enrich) {
  const out = [
    `## ${TITLE.hotspots}`, "",
    "Hotspots exigem **revisão manual** (seguro/ação necessária) e **não** entram nas contagens de severidade nem como vulnerabilidades.", "",
    "| # | Arquivo | Linha | Regra | Categoria | Probabilidade | Descrição |", "|---|---------|:-----:|-------|-----------|:-------------:|-----------|",
  ];
  if (!d.hotspots.length) out.push("| - | Nenhum hotspot a revisar | - | - | - | - | - |");
  // Ordem: probabilidade informada pelo Sonar (Alta > Média > Baixa), categoria, arquivo, linha. Hotspot não tem severidade.
  const rank = (h) => PROB_RANK[h.probability] ?? 3;
  [...d.hotspots].sort((a, b) => rank(a) - rank(b) || String(a.category || "").localeCompare(String(b.category || ""))
    || String(a.file).localeCompare(String(b.file)) || (a.line ?? 0) - (b.line ?? 0))
    .forEach((h, i) => out.push(`| ${i + 1} | ${code(h.file)} | ${h.line ?? "-"} | ${code(h.rule)} | ${h.category ? escText(h.category) : "-"} | ${PROB_TEXT[h.probability] || "-"} | ${escText(enrich.rules?.[h.rule]?.problema || h.message)} |`));
  out.push("", "---", "");
  return out;
}

function phaseOf(i) {
  const easy = (i.effortMinutes ?? 5) <= 5;
  return PHASES.find((p) => p.sev.includes(i.severity) && (p.easy === null || p.easy === easy));
}

// Agrupa as issues de uma fase por regra: severidade máxima, depois mais ocorrências, depois chave da regra.
function groupByRule(items) {
  const by = new Map();
  for (const i of items) {
    if (!by.has(i.rule)) by.set(i.rule, { rule: i.rule, items: [], max: i.severity });
    const g = by.get(i.rule);
    g.items.push(i);
    if (sevRank(i.severity) < sevRank(g.max)) g.max = i.severity;
  }
  const groups = [...by.values()].sort((a, b) =>
    sevRank(a.max) - sevRank(b.max) || b.items.length - a.items.length || a.rule.localeCompare(b.rule));
  for (const g of groups) g.items.sort((a, b) => a.file.localeCompare(b.file) || (a.line ?? 0) - (b.line ?? 0));
  return groups;
}

function actionPlan(d, diff, enrich) {
  const approx = d.meta.mode === "approximate";
  const out = [
    `## ${TITLE.plan}`, "",
    "O plano está organizado em **5 fases**, priorizando por criticidade (eixo principal) e facilidade de correção (desempate). Dentro de cada fase, as violações são agrupadas por regra. Comece pela Fase 1 e avance sequencialmente.", "",
  ];
  for (const p of PHASES) {
    const items = d.issues.filter((i) => phaseOf(i) === p);
    const groups = groupByRule(items);
    const effort = items.reduce((a, i) => a + (i.effortMinutes || 0), 0);
    out.push(`### ${phaseTitle(p)}`, `> ${p.desc}`,
      `> **Total:** ${plural(items.length, "violação", "violações")} em ${plural(groups.length, "regra", "regras")} | **Esforço estimado:** ${approx ? "n/d" : formatMinutes(effort)}`, "");
    if (!items.length) { out.push(EMPTY, ""); continue; }
    for (const g of groups) {
      const name = d.rules?.[g.rule]?.name;
      const how = enrich.rules?.[g.rule]?.como_corrigir || RULE_HINTS[g.rule] || `Consulte a regra ${g.rule}${name ? ` — ${name}` : ""} no SonarQube.`;
      const gEffort = g.items.reduce((a, i) => a + (i.effortMinutes || 0), 0);
      out.push(`#### ${code(g.rule)}${name ? ` — ${escText(name)}` : ""} (${g.items.length}×)`, "",
        `${sevTag(g.max)} · **Esforço do grupo:** ${approx ? "n/d" : formatMinutes(gEffort)} · **Como corrigir:** ${escText(how)}`, "",
        "| # | Arquivo | Linha | Problema | Esforço | Estado |", "|---|---------|:-----:|----------|:-------:|:------:|");
      g.items.forEach((i, n) => {
        const imp = impactText(i);
        out.push(`| ${n + 1} | ${code(i.file)} | ${i.line ?? "-"} | ${escText(i.message)}${imp ? ` _(${escText(imp)})_` : ""} | ${i.effort || "-"} | ${estado(i, diff)} |`);
      });
      out.push("");
    }
  }
  out.push("---", "");
  return out;
}

function glossary(enrich) {
  const out = [`## ${TITLE.glossary}`, "", "| Termo | Significado |", "|-------|-------------|"];
  for (const [t, m] of GLOSSARY) out.push(`| **${t}** | ${m} |`);
  for (const g of enrich.glossario || []) out.push(`| **${escText(g.termo)}** | ${escText(g.significado)} |`);
  out.push("", "---", "");
  return out;
}

function promptSection(ctx, enrich) {
  const reportPath = `sonarqube-reports/${ctx.fileName}`;
  const out = [`## ${TITLE.prompt}`, "",
    "Copie o prompt abaixo e cole no seu agente de IA para iniciar a correção automatizada das violações.", ""];
  if (ctx.hasOpenspec) {
    out.push("### 📦 Integração OpenSpec", "",
      "Este projeto utiliza OpenSpec. Para iniciar a correção via change proposal, use o comando:", "",
      `> \`/opsx:propose Corrigir violações SonarQube da Fase 1 conforme o relatório ${reportPath}\``, "");
  }
  out.push("~~~",
    enrich.prompt || [
      `Corrija as violações SonarQube do projeto conforme o relatório \`${reportPath}\`.`, "",
      "Instruções:",
      "1. Leia o relatório referenciado acima como fonte de verdade",
      "2. Comece pela Fase 1 (correções urgentes e rápidas) e avance sequencialmente",
      "3. Para cada regra do Plano de Ação, localize os arquivos e linhas da tabela do grupo",
      "4. Aplique a correção descrita em \"Como corrigir\" da regra",
      "5. Certifique-se de que a correção não introduz novos problemas",
      "6. Mantenha o comportamento funcional existente", "",
      "Fases a corrigir: 1 a 5 (priorize as fases iniciais).",
    ].join("\n"),
    "~~~", "");
  return out;
}

export function renderReport({ data, diff, enrich = {}, ctx }) {
  const issuesByFile = new Map();
  for (const i of data.issues) {
    const k = i.file || "(projeto)";
    if (!issuesByFile.has(k)) issuesByFile.set(k, []);
    issuesByFile.get(k).push(i);
  }
  const index = [
    `## ${TITLE.index}`, "",
    `- ${link("Resumo Executivo", TITLE.summary)}`,
    `- ${link("Estado das Issues Anteriores", TITLE.previous)}`,
    `- ${link("Metodologia e Limitações", TITLE.method)}`,
    `- ${link("Visão Geral por Severidade", TITLE.severity)}`,
    `- ${link("Arquivos com Violações", TITLE.files)}`,
    `- ${link("Regras Mais Violadas", TITLE.rules)}`,
    `- ${link("Security Hotspots", TITLE.hotspots)}`,
    `- ${link("Plano de Ação", TITLE.plan)}`,
    ...PHASES.map((p) => `  - ${link(phaseTitle(p), phaseTitle(p))}`),
    `- ${link("Glossário", TITLE.glossary)}`,
    `- ${link("Prompt para Correção Automatizada", TITLE.prompt)}`,
    "", "---", "",
  ];
  const parts = [
    header(data, ctx), index, summary(data, ctx, issuesByFile), previousState(diff), methodology(data, ctx),
    severityOverview(data), filesSection(issuesByFile), rulesSection(data), hotspotsSection(data, enrich),
    actionPlan(data, diff, enrich), glossary(enrich), promptSection(ctx, enrich),
  ];
  return parts.flat().join("\n");
}
