# Formato do Relatório

O relatório é gerado por `scripts/lib/render.mjs` (determinístico) — o LLM **não** monta o Markdown, apenas fornece textos via arquivo de enriquecimento. Este documento descreve o formato que o `render.mjs` produz; alterações de formato devem ser feitas nos dois lugares, na mesma mudança.

Arquivo: `sonarqube-reports/<pasta-do-projeto>_<AAAA-MM-DDTHHMMSS>.md` (pt-BR). Nenhum outro arquivo é gravado no projeto: o diff vem do histórico do SonarQube (análise anterior).

## Seções (ordem fixa, ícones obrigatórios, todas sempre presentes)

| Seção | Título |
|-------|--------|
| Título | `# 🔍 Relatório de Auditoria SonarQube` (cabeçalho: projeto, data, **modo de análise**, linguagens com nome legível, arquivos analisados, perfil de regras) |
| Aviso | só no modo aproximado: bloco `⚠️ RESULTADO APROXIMADO — NÃO EQUIVALE AO SONARQUBE` |
| Índice | `## 📋 Índice` |
| Resumo | `## 📊 Resumo Executivo` |
| Histórico | `## 🔁 Estado das Issues Anteriores` (✅ corrigida / ❌ persiste / ➖ N/A = removida pelo SonarQube: arquivo removido/excluído ou regra desativada / 🆕 nova; primeira análise → "Primeira auditoria..."; modo aproximado → "comparação indisponível") |
| Metodologia | `## ⚠️ Metodologia e Limitações` (modo, versões, limitações; ver detalhes abaixo) |
| Severidade | `## 🎯 Visão Geral por Severidade` |
| Arquivos | `## 📁 Arquivos com Violações` (todos, sem corte) |
| Regras | `## 📏 Regras Mais Violadas` (severidade com ícone) |
| Hotspots | `## 🔥 Security Hotspots (a revisar)` — fora das contagens de severidade; colunas `# \| Arquivo \| Linha \| Regra \| Categoria \| Probabilidade \| Descrição`, ordenados pela probabilidade do Sonar (🔴 Alta > 🟡 Média > 🟢 Baixa), depois categoria, arquivo e linha; hotspot nunca recebe severidade |
| Plano | `## 🚀 Plano de Ação` com 5 fases, agrupadas por regra |
| Glossário | `## 📖 Glossário` |
| Prompt | `## 🤖 Prompt para Correção Automatizada` (+ bloco OpenSpec se existir `openspec/`) |

### Resumo Executivo

Tabela `Indicador | Valor` com: arquivos analisados, total de violações, arquivos com violações, arquivos limpos, hotspots a revisar e esforço estimado total. **Modo SonarQube:** quatro linhas de rating (Manutenibilidade, Confiabilidade, Segurança, Revisão de Segurança) com a letra A–E informada pelo próprio Sonar (`meta.ratings`) e ícone (A/B 🟢, C 🟡, D 🟠, E 🔴); rating indisponível → `n/d`. **Modo aproximado:** sem linhas de rating. A skill nunca calcula nota de saúde por conta própria.

### Metodologia e Limitações

Modo, versão do SonarQube e do scanner, e limitações. Modo SonarQube, linhas condicionais (nesta ordem):

- **Exclusões** (`meta.exclusions_source`): `git` → "todos os que o git não ignora…"; `default` → projeto fora de um repositório git, com a lista de pastas padrão excluídas.
- **`sonar-project.properties`** (`meta.project_properties`): respeitado; as exclusões da skill são somadas às dele.
- **Java** (`meta.java_build`): `skipped` → sem bytecode porque a compilação não foi autorizada; `failed` → sem bytecode, com o comando e o resumo do erro (`java_build_error`); `success` → compilado pela skill (`java_build_command`, sem testes), com o número de bibliotecas (`java_libraries`) informadas ao scanner; `not_needed` → nada a dizer. Sem `java_build` (relatórios antigos) mas com `java_binaries = empty`, mantém o aviso genérico de bytecode ausente.
- **Servidor** (`meta.server_scan`, só no modo servidor): `published` → nova análise publicada nesta execução (com a data); `last-analysis` → dados da última análise existente (com a data), sem novo scan. A URL do servidor nunca aparece no relatório.
- **Coleta incompleta** (`meta.truncated = { collected, total }`): "N de M issues coletadas".

**Modo aproximado:** severidade, tipo e perfil "Sonar way" vêm de uma tabela gerada a partir do SonarQube (`meta.fallback_map`: versão do plugin e do SonarQube); regras fora da tabela entram como MAJOR e são listadas como "severidade não mapeada" (`meta.unmapped_rules`).

### Índice e âncoras

Os links do Índice usam o slug do GitHub/VS Code: título em minúsculas, emoji e pontuação removidos, cada espaço trocado por `-` (sem colapsar). Texto do título e âncora saem da mesma constante em `render.mjs`, então não divergem. O seletor de variação do `⚠️` (U+FE0F, invisível) faz parte da âncora de "Metodologia", igual ao github-slugger.

| Título | Âncora |
|--------|--------|
| `📊 Resumo Executivo` | `#-resumo-executivo` |
| `🔥 Security Hotspots (a revisar)` | `#-security-hotspots-a-revisar` |
| `🔴 Fase 1 — Correções Urgentes e Rápidas` | `#-fase-1--correções-urgentes-e-rápidas` |

Os subtítulos de regra (`####`) do Plano de Ação não entram no Índice.

### Escape de células

- Texto (mensagens do Sonar, `como_corrigir`, `problema`, nomes de regra, glossário): `&`, `<` e `>` viram entidades HTML, `|` vira `\|` e quebras de linha viram espaço. Trechos entre crases são preservados como código (só `|` é escapado).
- Arquivos e chaves de regra: code span seguro (`\|` para pipe; delimitador com mais crases do que a maior sequência interna).

## Plano de Ação

### Fases

| Fase | Título | Critério |
|------|--------|----------|
| 🔴 1 | Correções Urgentes e Rápidas | BLOCKER + CRITICAL, esforço ≤ 5min |
| 🟠 2 | Correções Urgentes com Refatoração | BLOCKER + CRITICAL, esforço > 5min |
| 🟡 3 | Melhorias de Qualidade Rápidas | MAJOR, esforço ≤ 5min |
| 🔵 4 | Melhorias com Refatoração | MAJOR, esforço > 5min |
| 🟢 5 | Ajustes Finos | MINOR + INFO |

Fase vazia aparece com "Nenhuma violação encontrada nesta fase." Esforço ausente (modo aproximado) conta como "fácil".

### Layout dentro de cada fase

Cada fase tem um cabeçalho (`> critério` e `> **Total:** N violações em M regras | **Esforço estimado:** …`) e, em seguida, um grupo por regra:

```markdown
#### `java:S2095` — Resources should be closed (12×)

🟠 CRITICAL · **Esforço do grupo:** 1h · **Como corrigir:** <texto, uma única vez por grupo>

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/A.java` | 10 | Use try-with-resources… _(Conf.:Alto)_ | 5min | ❌ persiste |
```

- Grupos ordenados por severidade máxima (BLOCKER → INFO), depois por ocorrências (decrescente) e pela chave da regra; ocorrências por arquivo e linha. A numeração `#` reinicia em cada grupo.
- A mesma regra pode aparecer em duas fases (ex.: ocorrências com esforços diferentes); cada fase tem o seu grupo.
- "Problema" é a mensagem do Sonar por ocorrência, com o impacto MQR entre parênteses (`Seg.`, `Conf.`, `Manut.`: Bloqueador/Alto/Médio/Baixo/Info) quando houver.
- Texto de "Como corrigir": `como_corrigir` do enriquecimento, senão a orientação embutida para falsos positivos conhecidos (`RULE_HINTS` em `render.mjs`), senão "Consulte a regra …".

### Estado por modo

| Modo | Coluna Estado |
|------|---------------|
| SonarQube com histórico | `❌ persiste` ou `🆕 nova` |
| SonarQube, primeira auditoria | `🆕 nova` |
| Aproximado | `➖ n/d` |

## Prompt de correção

O prompt padrão cita o relatório por `sonarqube-reports/<arquivo>.md`, orienta a seguir as fases em ordem e aplicar o "Como corrigir" de cada regra, e **não** lista arquivos nem violações. Com `openspec/` no projeto, o relatório inclui o comando `/opsx:propose Corrigir violações SonarQube da Fase 1 conforme o relatório sonarqube-reports/<arquivo>.md`.

## Arquivo de enriquecimento (escrito pelo LLM)

```json
{
  "rules": { "<rule>": { "como_corrigir": "texto curto em pt-BR", "problema": "opcional" } },
  "glossario": [ { "termo": "...", "significado": "..." } ],
  "prompt": "opcional — substitui o prompt de correção padrão (sem listar arquivos/violações)"
}
```

Somente texto. Contagens, severidades, ratings e a lista de issues vêm sempre do `issues.json`.
