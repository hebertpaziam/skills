# 🔍 Relatório de Auditoria SonarQube

> **Projeto:** demo
> **Data:** 2026-12-15
> **Modo de análise:** aproximado (eslint-plugin-sonarjs)
> **Linguagens:** JavaScript/TypeScript
> **Arquivos analisados:** 5
> **Perfil de regras:** regras `sonarjs/*` do Sonar way (aproximado)

> ⚠️ **RESULTADO APROXIMADO — NÃO EQUIVALE AO SONARQUBE.** Docker/servidor SonarQube não estavam disponíveis; esta análise usou apenas `eslint-plugin-sonarjs` em arquivos JS/TS. Java, JSP, XML e arquivos de configuração **não foram analisados**, e severidades/regras podem divergir do SonarQube real. Para um resultado fiel, execute novamente com Docker habilitado.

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

Este relatório reflete o **estado atual** do código conforme a análise executada nesta rodada. Os números vêm diretamente do ESLint (aproximação).

| Indicador | Valor |
|-----------|-------|
| Arquivos analisados | **5** |
| Total de violações | **7** |
| Arquivos com violações | **7** / 5 |
| Arquivos limpos | **0** |
| Security Hotspots a revisar | **1** |
| Esforço estimado total | **n/d (modo aproximado)** |

---

## 🔁 Estado das Issues Anteriores

Comparação com execuções anteriores indisponível: o modo aproximado não mantém histórico entre execuções. Para ter histórico, use o modo SonarQube (Docker ou servidor).

---

## ⚠️ Metodologia e Limitações

**Modo de análise: aproximado (eslint-plugin-sonarjs).**

- Apenas arquivos JS/TS foram analisados. Severidade, tipo e pertencimento ao perfil "Sonar way" vêm de uma tabela gerada a partir do SonarQube 26.11.0.134175, para o `eslint-plugin-sonarjs` 4.2.3; parâmetros das regras e regras que exigem informação de tipos podem divergir do SonarQube real.
- Esforço, impacto (MQR) e ratings não estão disponíveis neste modo; itens sem esforço entram como "fácil" no faseamento.
- Não foram analisados: `.java` (3).
- Severidade não mapeada (assumida como MAJOR; regra ausente da tabela): `S9999`.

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
| 1 | `src/R.java` | 4 | `java:S2245` | - | 🔴 Alta | Make sure `Random` is safe &lt;here&gt; |

---

## 🚀 Plano de Ação

O plano está organizado em **5 fases**, priorizando por criticidade (eixo principal) e facilidade de correção (desempate). Dentro de cada fase, as violações são agrupadas por regra. Comece pela Fase 1 e avance sequencialmente.

### 🔴 Fase 1 — Correções Urgentes e Rápidas
> 🔴🟠 BLOCKER + CRITICAL | ⚡ Esforço ≤ 5min por item
> **Total:** 2 violações em 1 regra | **Esforço estimado:** n/d

#### `java:S2095` — Resources should be closed (2×)

🟠 CRITICAL · **Esforço do grupo:** n/d · **Como corrigir:** Use `try (var in = ...)` em vez de &lt;fechar manualmente&gt;.

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/A.java` | 10 | Use try-with-resources or close this "Stream" in a "finally" clause. _(Conf.:Alto)_ | 5min | ➖ n/d |
| 2 | `src/B.java` | 22 | Use try-with-resources | 5min | ➖ n/d |

### 🟠 Fase 2 — Correções Urgentes com Refatoração
> 🔴🟠 BLOCKER + CRITICAL | 🔧 Esforço > 5min por item
> **Total:** 1 violação em 1 regra | **Esforço estimado:** n/d

#### `java:S3776` — Cognitive Complexity (1×)

🟠 CRITICAL · **Esforço do grupo:** n/d · **Como corrigir:** Consulte a regra java:S3776 — Cognitive Complexity no SonarQube.

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/C.java` | 5 | Refactor this method to reduce its Cognitive Complexity from 30 to the 15 allowed. | 30min | ➖ n/d |

### 🟡 Fase 3 — Melhorias de Qualidade Rápidas
> 🟡 MAJOR | ⚡ Esforço ≤ 5min por item
> **Total:** 2 violações em 1 regra | **Esforço estimado:** n/d

#### `Web:S5256` — Tables should have headers (2×)

🟡 MAJOR · **Esforço do grupo:** n/d · **Como corrigir:** Verifique primeiro se os `<th>` já existem em conteúdo projetado (`<ng-content>`/slot) ou em outro template: o Sonar analisa o arquivo isolado e não os vê — nesse caso é falso positivo (marcar como "False Positive"). Se não existirem, incluir `<th scope>`. Use `role="presentation"` somente se o `<table>` for de layout, nunca em tabela de dados.

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/a.html` | 3 | Add &lt;th&gt; headers to this table \| layout _(Conf.:Médio)_ | 2min | ➖ n/d |
| 2 | `src/b.html` | 9 | Add &lt;th&gt; headers to this table | 2min | ➖ n/d |

### 🔵 Fase 4 — Melhorias com Refatoração
> 🟡 MAJOR | 🔧 Esforço > 5min por item
> **Total:** 1 violação em 1 regra | **Esforço estimado:** n/d

#### `Web:S5256` — Tables should have headers (1×)

🟡 MAJOR · **Esforço do grupo:** n/d · **Como corrigir:** Verifique primeiro se os `<th>` já existem em conteúdo projetado (`<ng-content>`/slot) ou em outro template: o Sonar analisa o arquivo isolado e não os vê — nesse caso é falso positivo (marcar como "False Positive"). Se não existirem, incluir `<th scope>`. Use `role="presentation"` somente se o `<table>` for de layout, nunca em tabela de dados.

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/c.html` | 1 | Add &lt;th&gt; headers (slow) | 30min | ➖ n/d |

### 🟢 Fase 5 — Ajustes Finos
> 🔵⚪ MINOR + INFO
> **Total:** 1 violação em 1 regra | **Esforço estimado:** n/d

#### `java:S1135` — Track uses of TODO tags (1×)

⚪ INFO · **Esforço do grupo:** n/d · **Como corrigir:** Consulte a regra java:S1135 — Track uses of TODO tags no SonarQube.

| # | Arquivo | Linha | Problema | Esforço | Estado |
|---|---------|:-----:|----------|:-------:|:------:|
| 1 | `src/D.java` | 7 | Complete the task `TODO` | 0min | ➖ n/d |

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
