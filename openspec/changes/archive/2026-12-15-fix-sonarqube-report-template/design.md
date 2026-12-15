## Context

O relatório é gerado de forma determinística por `sonarqube-audit/scripts/lib/render.mjs` a partir de `issues.json` (scan) e de um JSON de enriquecimento escrito pelo LLM. `references/report-template.md` apenas descreve esse formato e precisa ser mantido em sincronia à mão. Problemas observados no formato atual:

- Índice com links `#📊%20Resumo%20Executivo`, que não correspondem às âncoras geradas por GitHub/VS Code (`#-resumo-executivo`).
- `esc()` só trata `|` e quebras de linha. Textos com `<th>`, `<ng-content>` etc. são interpretados como HTML.
- Plano de Ação com uma linha por issue e 8 colunas, com "Como Corrigir" repetido em cada linha.
- "Nota de saúde" A–E derivada do % de arquivos limpos, sem relação com os ratings do Sonar.
- No modo aproximado, toda issue aparece como `🆕 nova`.
- O comando `/opsx-propose` está errado, as linguagens aparecem como chaves cruas (`ts, web`) e a severidade aparece sem ícone em "Regras".

Não há testes automatizados na skill.

## Goals / Non-Goals

**Goals:**
- Fazer os links do índice funcionarem no GitHub e no preview do VS Code.
- Impedir que o conteúdo das células seja interpretado como HTML.
- Encurtar e tornar legível o Plano de Ação sem perder nenhuma ocorrência.
- Mostrar apenas números que venham do SonarQube (ou marcados como aproximados).
- Manter `report-template.md` e os specs fiéis ao que o renderizador produz.

**Non-Goals:**
- Compatibilidade de âncoras com GitLab, Bitbucket ou Obsidian (o algoritmo de slug deles é diferente).
- Mudar o schema do enriquecimento, o faseamento (critérios das 5 fases) ou o mecanismo de diff.
- Gerar HTML ou PDF do relatório.

## Decisions

### D1. Uma função `slug()` no estilo github-slugger, usada para títulos e índice
Algoritmo: `toLowerCase()`, remover tudo que não for letra, número, marca combinante, espaço, `-` ou `_` (regex Unicode `[^\p{L}\p{N}\p{M}\s_-]`), e trocar cada espaço por `-` **sem** colapsar. Exemplos:
- `📊 Resumo Executivo` → `-resumo-executivo`
- `⚠️ Metodologia e Limitações` → `\uFE0F-metodologia-e-limitações` (o seletor de variação U+FE0F do `⚠️` é mantido, igual ao github-slugger; conferido em teste)
- `🔥 Security Hotspots (a revisar)` → `-security-hotspots-a-revisar`
- `🔴 Fase 1 — Correções Urgentes e Rápidas` → `-fase-1--correções-urgentes-e-rápidas`

O título de cada seção fica numa constante; o índice é montado a partir dessas mesmas constantes via `slug()`, de modo que o texto do título e a âncora nunca divergem. Os acentos são mantidos, como faz o GitHub.
*Alternativa descartada:* âncoras HTML explícitas (`<a id="...">`). Funcionam em todo lugar, mas poluem o Markdown e alguns visualizadores removem esse HTML.
*Alternativa descartada:* trocar `—` por `:` nas fases para evitar `--`. Isso mudaria títulos sem necessidade, já que GitHub e VS Code geram `--` de forma consistente.

### D2. Dois escapes: texto e código
- `escText(s)`: divide o texto nos code spans (`` `...` ``). Fora deles, escapa `&`, `<` e `>` como entidades. Em todo o texto, troca `|` por `\|` e quebras de linha por espaço. Usado em mensagens do Sonar, `como_corrigir`, `problema`, nomes de regra e glossário.
- `code(s)`: monta um code span seguro. Escapa `|` como `\|` (o GFM aceita isso dentro de tabela). Se o conteúdo tiver crase, usa um delimitador com mais crases do que a maior sequência interna, com espaços nas bordas. Usado em arquivos e chaves de regra.

Assim o `<th scope>` dentro de crases no `RULE_HINTS`/enriquecimento continua aparecendo literalmente, e um `<th>` solto numa mensagem do Sonar vira `&lt;th&gt;`.
*Alternativa descartada:* envolver todas as mensagens em code span. Prejudica a leitura e não resolve o caso do enriquecimento, que mistura texto e código.

### D3. Plano de Ação agrupado por regra
Dentro de cada fase (os critérios das fases não mudam):

```
### 🔴 Fase 1 — Correções Urgentes e Rápidas
> 🔴🟠 BLOCKER + CRITICAL | ⚡ Esforço ≤ 5min por item
> **Total:** 14 violações em 3 regras | **Esforço estimado:** 1h 10min

#### `java:S2095` — Resources should be closed (12×)
🟠 CRITICAL · Esforço: 1h · **Como corrigir:** <texto uma vez>

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/A.java` | 10 | Use try-with-resources… _(Conf.:Alto)_ | 5min | ❌ persiste |
```

- Ordem dos grupos: severidade máxima do grupo (BLOCKER→INFO), depois ocorrências (decrescente), depois a chave da regra.
- Ordem dentro do grupo: arquivo, depois linha.
- A numeração `#` reinicia em cada grupo.
- A mesma regra pode aparecer em mais de uma fase (ex.: ocorrências com esforços diferentes). Cada fase tem seu próprio grupo.
- Os subtítulos `####` **não** entram no índice, para não inflá-lo.
- A coluna "Problema" fica por linha porque o Sonar personaliza a mensagem por ocorrência.

*Alternativa descartada:* manter a tabela única e encurtar o "Como Corrigir". Continuaria repetitivo e perderia o contexto.

### D4. Ratings reais do SonarQube no lugar da "Nota de saúde"
`SonarClient.measures()` passa a pedir também `sqale_rating,reliability_rating,security_rating,security_review_rating` e, como alternativa no modelo MQR, `software_quality_maintainability_rating,software_quality_reliability_rating,software_quality_security_rating`. `audit.mjs` grava `meta.ratings = { maintainability, reliability, security, security_review }` com letras A–E (`1.0`→A … `5.0`→E), preferindo a métrica MQR quando ela existir. A ausência é registrada como `null`.

No Resumo Executivo, a linha "Nota de saúde" é substituída por linhas "Rating de Manutenibilidade / Confiabilidade / Segurança / Revisão de Segurança", com o ícone da letra (A 🟢, B 🟢, C 🟡, D 🟠, E 🔴). Um rating ausente aparece como `n/d`. No modo aproximado essas linhas não são exibidas. A linha "Arquivos limpos" continua, porque é uma contagem real.
*Alternativa descartada:* manter a nota com um aviso "calculada pela skill". Ela continuaria parecendo um rating do Sonar.

### D5. Estado por modo
Uma função `estado(issue, diff)` concentra a regra:
- `diff.skipped` (modo aproximado) → `➖ n/d`
- `diff` nulo (primeira auditoria) → `🆕 nova`
- caso contrário → `❌ persiste` / `🆕 nova`

### D6. Nomes de linguagem
Tabela `LANG_NAMES` em `render.mjs` (é apresentação, não coleta): `java`→Java, `jsp`→JSP, `js`→JavaScript, `ts`→TypeScript, `web`→HTML, `css`→CSS, `xml`→XML, `py`→Python, `kotlin`→Kotlin, `cs`→C#, `go`→Go, `php`→PHP, `ruby`→Ruby, `scala`→Scala, `vbnet`→VB.NET, `yaml`→YAML, `json`→JSON, `docker`→Dockerfile, `terraform`→Terraform, `cloudformation`→CloudFormation, `kubernetes`→Kubernetes, `secrets`→Secrets, `text`→Texto, `flex`→Flex. Uma chave desconhecida é exibida como veio, o que também cobre `"JavaScript/TypeScript"` do modo aproximado.

### D7. Prompt e bloco OpenSpec
- Comando: `` `/opsx:propose Corrigir violações SonarQube da Fase 1 conforme o relatório sonarqube-reports/<arquivo>.md` ``.
- O prompt padrão referencia `sonarqube-reports/<arquivo>.md` e o passo 4 passa a dizer "Aplique a correção descrita em **Como corrigir** da regra".
- O prompt continua sem listar arquivos ou violações.

### D8. Spec `shared-report-template`
Os três requisitos obsoletos são removidos (REMOVED, com motivo e migração) e entra um único requisito (ADDED): "Documentação do formato sincronizada com o renderizador". Isso mantém a capability útil em vez de apagá-la.

## Risks / Trade-offs

- [Âncoras não funcionam no GitLab/Obsidian] → É um non-goal declarado. O `slug()` fica isolado e é fácil de trocar se necessário.
- [Métricas de rating ausentes em alguma versão do SonarQube] → O script pede as duas famílias de métricas, usa a que existir e exibe `n/d` quando nenhuma vier; a coleta não falha.
- [Modo servidor: ratings da última análise do servidor, não de um scan novo] → Esse modo já está declarado na Metodologia; não é preciso aviso extra.
- [Agrupar por regra perde a visão "tudo de um arquivo junto"] → A seção "Arquivos com Violações" continua dando essa visão.
- [Sem testes automatizados, regressões de formato passam despercebidas] → Tarefa de verificação com um `issues.json` de exemplo (modo Docker com diff, primeira auditoria e modo aproximado), renderizado e conferido no preview do VS Code/GitHub.
- [Relatórios antigos têm outro layout] → Aceito: cada relatório é um snapshot e nada os reprocessa.
