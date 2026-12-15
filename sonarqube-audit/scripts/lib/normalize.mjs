// Normaliza issues/hotspots do Sonar (ou do fallback) para o schema de issues.json.
import { effortToMinutes } from "./util.mjs";

// "projeto:src/Foo.java" -> "src/Foo.java"
export function fileOf(component, projectKey) {
  if (!component) return null;
  return component.startsWith(`${projectKey}:`) ? component.slice(projectKey.length + 1) : component;
}

export function normalizeSonar({ issues, hotspots, projectKey }) {
  const normIssues = issues.map((i) => ({
    key: i.key,
    rule: i.rule,
    type: i.type,
    severity: i.severity,
    impacts: (i.impacts || []).map((x) => ({ quality: x.softwareQuality, severity: x.severity })),
    status: i.issueStatus || i.status,
    file: fileOf(i.component, projectKey),
    line: i.line ?? null,
    message: i.message,
    effort: i.effort || null,
    effortMinutes: effortToMinutes(i.effort),
    creationDate: i.creationDate || null,
    source: "sonarqube",
  }));
  const normHotspots = hotspots.map((h) => ({
    key: h.key,
    rule: h.ruleKey,
    category: h.securityCategory,
    probability: h.vulnerabilityProbability,
    status: h.status,
    file: fileOf(h.component, projectKey),
    line: h.line ?? null,
    message: h.message,
    source: "sonarqube",
  }));
  return { issues: normIssues, hotspots: normHotspots };
}
