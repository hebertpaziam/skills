# 🔍 Relatório de Auditoria SonarQube

> **Projeto:** demo
> **Data:** 2026-12-15
> **Modo de análise:** SonarQube Community 26.11 (Docker)
> **Linguagens:** TypeScript, HTML, Java, abap2
> **Arquivos analisados:** 20
> **Perfil de regras:** padrão do SonarQube (Sonar way)

---

## 📋 Índice

- [Resumo Executivo](#-resumo-executivo)
- [Estado das Issues Anteriores](#-estado-das-issues-anteriores)
- [Metodologia e Limitações](#️-metodologia-e-limitações)
- [Visão Geral por Severidade](#-visão-geral-por-severidade)
- [Arquivos com Violações](#-arquivos-com-violações)
- [Regras Mais Violadas](#-regras-mais-violadas)
- [Security Hotspots](#-security-hotspots-a-revisar)
- [Plano de Ação](#-plano-de-ação)
  - [🔴 Fase 1 — Correções Urgentes e Rápidas](#-fase-1--correções-urgentes-e-rápidas)
  - [🟠 Fase 2 — Correções Urgentes com Refatoração](#-fase-2--correções-urgentes-com-refatoração)
  - [🟡 Fase 3 — Melhorias de Qualidade Rápidas](#-fase-3--melhorias-de-qualidade-rápidas)
  - [🔵 Fase 4 — Melhorias com Refatoração](#-fase-4--melhorias-com-refatoração)
  - [🟢 Fase 5 — Ajustes Finos](#-fase-5--ajustes-finos)
- [Glossário](#-glossário)
- [Prompt para Correção Automatizada](#-prompt-para-correção-automatizada)

---

## 📊 Resumo Executivo

Este relatório reflete o **estado atual** do código conforme a análise executada nesta rodada. Os números vêm diretamente do SonarQube; nenhuma contagem é estimada por IA.

| Indicador | Valor |
|-----------|-------|
| Arquivos analisados | **20** |
| Total de violações | **7** |
| Arquivos com violações | **7** / 20 |
| Arquivos limpos | **13** |
| Security Hotspots a revisar | **3** |
| Esforço estimado total | **1h 14min** |
| Rating de Manutenibilidade | **A** 🟢 |
| Rating de Confiabilidade | **C** 🟡 |
| Rating de Segurança | **E** 🔴 |
| Rating de Revisão de Segurança | n/d |

---

## 🔁 Estado das Issues Anteriores

Comparação determinística, feita pelo histórico do próprio SonarQube, entre esta execução e a análise anterior (2026-11-15T10:00:00+0000).

| Indicador | Quantidade |
|-----------|:----------:|
| ✅ Corrigidas (não existem mais) | 1 |
| ❌ Persistem (ainda no código) | 5 |
| ➖ N/A (removida pelo SonarQube: arquivo removido/excluído ou regra desativada) | 1 |
| 🆕 Novas (surgiram nesta execução) | 2 |

**Issues corrigidas desde o último relatório:**

| # | Arquivo | Linha | Regra | Status |
|---|---------|:-----:|-------|:------:|
| 1 | `src/Old.java` | 3 | `java:S1` | ✅ corrigida |

---

## ⚠️ Metodologia e Limitações

**Modo de análise:** SonarQube Community 26.11 via Docker (scanner `sonar-scanner-cli:12.4.0.4321_8.4.0`).

- Os resultados são os do próprio SonarQube com o perfil de regras padrão do servidor; severidade, impacto e ratings vêm do Sonar.
- A edição Community não inclui análise de taint (fluxo de dados), então vulnerabilidades dependentes dela (ex.: injeções rastreadas entre métodos) podem não aparecer.
- Security Hotspots são apresentados à parte e não contam como vulnerabilidades.
- Arquivos analisados: todos os que o git não ignora (`.gitignore` e demais regras do repositório), exceto dependências instaladas (`node_modules`) e arquivos minificados.
- O `sonar-project.properties` do projeto foi respeitado (fontes, exclusões e demais chaves); as exclusões da skill foram somadas às dele.
- ⚠️ Projeto Java analisado **sem bytecode** porque a compilação não foi autorizada: regras semânticas perdem precisão. Compile o projeto (`target/classes`/`build/classes`) e execute novamente para maior fidelidade.

---

## 🎯 Visão Geral por Severidade

| Severidade | Quantidade | Significado |
|------------|:----------:|-------------|
| 🔴 BLOCKER | 0 | Bugs ou vulnerabilidades que podem causar falhas em produção |
| 🟠 CRITICAL | 3 | Problemas de segurança ou bugs com alto impacto |
| 🟡 MAJOR | 3 | Code smells significativos que dificultam manutenção |
| 🔵 MINOR | 0 | Pequenos desvios de convenção ou boas práticas |
| ⚪ INFO | 1 | Sugestões de melhoria e observações |

---

## 📁 Arquivos com Violações

Todos os arquivos com violações, ordenados por severidade máxima (BLOCKER → INFO) e, em empate, por quantidade decrescente.

| # | Arquivo | Issues | Sev. Máxima |
|---|---------|:------:|-------------|
| 1 | `src/A.java` | 1 | 🟠 CRITICAL |
| 2 | `src/B.java` | 1 | 🟠 CRITICAL |
| 3 | `src/C.java` | 1 | 🟠 CRITICAL |
| 4 | `src/a.html` | 1 | 🟡 MAJOR |
| 5 | `src/b.html` | 1 | 🟡 MAJOR |
| 6 | `src/c.html` | 1 | 🟡 MAJOR |
| 7 | `src/D.java` | 1 | ⚪ INFO |

---

## 📏 Regras Mais Violadas

| # | Regra | Ocorrências | Severidade | Descrição |
|---|-------|:-----------:|------------|-----------|
| 1 | `Web:S5256` | 3 | 🟡 MAJOR | Tables should have headers |
| 2 | `java:S2095` | 2 | 🟠 CRITICAL | Resources should be closed |
| 3 | `java:S3776` | 1 | 🟠 CRITICAL | Cognitive Complexity |
| 4 | `java:S1135` | 1 | ⚪ INFO | Track uses of TODO tags |

---

## 🔥 Security Hotspots (a revisar)

Hotspots exigem **revisão manual** (seguro/ação necessária) e **não** entram nas contagens de severidade nem como vulnerabilidades.

| # | Arquivo | Linha | Regra | Categoria | Probabilidade | Descrição |
|---|---------|:-----:|-------|-----------|:-------------:|-----------|
| 1 | `src/R.java` | 4 | `java:S2245` | weak-cryptography | 🔴 Alta | Make sure `Random` is safe &lt;here&gt; |
| 2 | `src/W.java` | 12 | `java:S5122` | cors | 🟡 Média | Make sure this permissive CORS policy is safe here |
| 3 | `src/H.java` | 2 | `java:S4790` | weak-cryptography | 🟢 Baixa | Make sure this hash is safe |

---

## 🚀 Plano de Ação

O plano está organizado em **5 fases**, priorizando por criticidade (eixo principal) e facilidade de correção (desempate). Dentro de cada fase, as violações são agrupadas por regra. Comece pela Fase 1 e avance sequencialmente.

### 🔴 Fase 1 — Correções Urgentes e Rápidas
> 🔴🟠 BLOCKER + CRITICAL | ⚡ Esforço ≤ 5min por item
> **Total:** 2 violações em 1 regra | **Esforço estimado:** 10min

#### `java:S2095` — Resources should be closed (2×)

🟠 CRITICAL · **Esforço do grupo:** 10min · **Como corrigir:** Use `try (var in = ...)` em vez de &lt;fechar manualmente&gt;.

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/A.java` | 10 | Use try-with-resources or close this "Stream" in a "finally" clause. _(Conf.:Alto)_ | 5min | ❌ persiste |
| 2 | `src/B.java` | 22 | Use try-with-resources | 5min | ❌ persiste |

### 🟠 Fase 2 — Correções Urgentes com Refatoração
> 🔴🟠 BLOCKER + CRITICAL | 🔧 Esforço > 5min por item
> **Total:** 1 violação em 1 regra | **Esforço estimado:** 30min

#### `java:S3776` — Cognitive Complexity (1×)

🟠 CRITICAL · **Esforço do grupo:** 30min · **Como corrigir:** Consulte a regra java:S3776 — Cognitive Complexity no SonarQube.

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/C.java` | 5 | Refactor this method to reduce its Cognitive Complexity from 30 to the 15 allowed. | 30min | ❌ persiste |

### 🟡 Fase 3 — Melhorias de Qualidade Rápidas
> 🟡 MAJOR | ⚡ Esforço ≤ 5min por item
> **Total:** 2 violações em 1 regra | **Esforço estimado:** 4min

#### `Web:S5256` — Tables should have headers (2×)

🟡 MAJOR · **Esforço do grupo:** 4min · **Como corrigir:** Verifique primeiro se os `<th>` já existem em conteúdo projetado (`<ng-content>`/slot) ou em outro template: o Sonar analisa o arquivo isolado e não os vê — nesse caso é falso positivo (marcar como "False Positive"). Se não existirem, incluir `<th scope>`. Use `role="presentation"` somente se o `<table>` for de layout, nunca em tabela de dados.

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/a.html` | 3 | Add &lt;th&gt; headers to this table \| layout _(Conf.:Médio)_ | 2min | ❌ persiste |
| 2 | `src/b.html` | 9 | Add &lt;th&gt; headers to this table | 2min | 🆕 nova |

### 🔵 Fase 4 — Melhorias com Refatoração
> 🟡 MAJOR | 🔧 Esforço > 5min por item
> **Total:** 1 violação em 1 regra | **Esforço estimado:** 30min

#### `Web:S5256` — Tables should have headers (1×)

🟡 MAJOR · **Esforço do grupo:** 30min · **Como corrigir:** Verifique primeiro se os `<th>` já existem em conteúdo projetado (`<ng-content>`/slot) ou em outro template: o Sonar analisa o arquivo isolado e não os vê — nesse caso é falso positivo (marcar como "False Positive"). Se não existirem, incluir `<th scope>`. Use `role="presentation"` somente se o `<table>` for de layout, nunca em tabela de dados.

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/c.html` | 1 | Add &lt;th&gt; headers (slow) | 30min | ❌ persiste |

### 🟢 Fase 5 — Ajustes Finos
> 🔵⚪ MINOR + INFO
> **Total:** 1 violação em 1 regra | **Esforço estimado:** 0min

#### `java:S1135` — Track uses of TODO tags (1×)

⚪ INFO · **Esforço do grupo:** 0min · **Como corrigir:** Consulte a regra java:S1135 — Track uses of TODO tags no SonarQube.

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/D.java` | 7 | Complete the task `TODO` | 0min | 🆕 nova |

---

## 📖 Glossário

| Termo | Significado |
|-------|-------------|
| **BLOCKER** | Bug ou vulnerabilidade que pode causar falha em produção. Deve ser corrigido imediatamente. |
| **CRITICAL** | Problema de segurança ou bug com alto impacto no sistema. Prioridade alta. |
| **MAJOR** | Code smell que dificulta a manutenção, legibilidade ou evolução do código. |
| **MINOR** | Pequeno desvio de convenção ou boa prática. Baixo impacto. |
| **INFO** | Sugestão de melhoria. Não é uma violação obrigatória. |
| **Code Smell** | Código que funciona mas tem problemas de design que dificultam manutenção. |
| **Vulnerabilidade** | Falha de segurança que pode ser explorada por atacantes. |
| **Bug** | Erro no código que pode causar comportamento incorreto em tempo de execução. |
| **Hotspot** | Código sensível a segurança que requer revisão manual. Não conta como vulnerabilidade até ser revisado. |
| **Impacto (MQR)** | Modelo de qualidade do SonarQube: cada issue afeta uma qualidade de software (Segurança, Confiabilidade, Manutenibilidade) com impacto Bloqueador/Alto/Médio/Baixo/Info. |
| **Rating (A–E)** | Nota calculada pelo próprio SonarQube para Manutenibilidade, Confiabilidade, Segurança e Revisão de Segurança (A = melhor, E = pior). |

---

## 🤖 Prompt para Correção Automatizada

Copie o prompt abaixo e cole no seu agente de IA para iniciar a correção automatizada das violações.

### 📦 Integração OpenSpec

Este projeto utiliza OpenSpec. Para iniciar a correção via change proposal, use o comando:

> `/opsx:propose Corrigir violações SonarQube da Fase 1 conforme o relatório sonarqube-reports/demo_2026-12-15T120000.md`

~~~
Corrija as violações SonarQube do projeto conforme o relatório `sonarqube-reports/demo_2026-12-15T120000.md`.

Instruções:
1. Leia o relatório referenciado acima como fonte de verdade
2. Comece pela Fase 1 (correções urgentes e rápidas) e avance sequencialmente
3. Para cada regra do Plano de Ação, localize os arquivos e linhas da tabela do grupo
4. Aplique a correção descrita em "Como corrigir" da regra
5. Certifique-se de que a correção não introduz novos problemas
6. Mantenha o comportamento funcional existente

Fases a corrigir: 1 a 5 (priorize as fases iniciais).
~~~
