// Resumo por regra para o enriquecimento (LLM): o tamanho depende do número de regras, não do de issues.
import { RULE_HINTS } from "./rule-hints.mjs";
import { SEVERITIES } from "./config.mjs";

const PROB_RANK = { HIGH: 0, MEDIUM: 1, LOW: 2 };
const sevRank = (s) => { const i = SEVERITIES.indexOf(s); return i < 0 ? SEVERITIES.length : i; };

export function buildRulesSummary({ issues, hotspots, rules = {} }) {
  const by = new Map();
  const entry = (rule) => {
    if (!by.has(rule)) by.set(rule, { rule, issues: [], hotspots: [] });
    return by.get(rule);
  };
  for (const i of issues) entry(i.rule).issues.push(i);
  for (const h of hotspots) entry(h.rule).hotspots.push(h);

  const out = [];
  for (const g of by.values()) {
    const items = g.issues.length ? g.issues : g.hotspots;
    const info = rules[g.rule] || {};
    const files = new Map();
    for (const x of items) files.set(x.file || "(projeto)", (files.get(x.file || "(projeto)") || 0) + 1);
    const maxSev = g.issues.length ? g.issues.reduce((m, i) => (sevRank(i.severity) < sevRank(m) ? i.severity : m), g.issues[0].severity) : null;
    const maxProb = g.hotspots.length ? g.hotspots.reduce((m, h) => ((PROB_RANK[h.probability] ?? 3) < (PROB_RANK[m] ?? 3) ? h.probability : m), g.hotspots[0].probability) : null;
    out.push({
      rule: g.rule,
      name: info.name || g.rule,
      type: g.issues.length ? (info.type || g.issues[0].type) : "SECURITY_HOTSPOT",
      max_severity: maxSev,
      ...(g.issues.length ? {} : { max_probability: maxProb }),
      count: items.length,
      hotspot: !g.issues.length,
      description: (info.description || "").slice(0, 600),
      sample_messages: [...new Set(items.map((x) => x.message).filter(Boolean))].slice(0, 3),
      top_files: [...files].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([file, count]) => ({ file, count })),
      ...(RULE_HINTS[g.rule] ? { known_hint: RULE_HINTS[g.rule] } : {}),
    });
  }
  // Issues primeiro (severidade máxima, depois contagem); hotspots depois (probabilidade, depois contagem).
  out.sort((a, b) =>
    (a.hotspot - b.hotspot)
    || (a.hotspot ? (PROB_RANK[a.max_probability] ?? 3) - (PROB_RANK[b.max_probability] ?? 3) : sevRank(a.max_severity) - sevRank(b.max_severity))
    || b.count - a.count || a.rule.localeCompare(b.rule));
  return { rules: out };
}
