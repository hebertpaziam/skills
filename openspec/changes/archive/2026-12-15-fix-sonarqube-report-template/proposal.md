## Why

O relatório gerado pela skill `sonarqube-audit` (via `scripts/lib/render.mjs`) tem defeitos de formato e de conteúdo que aparecem em qualquer execução real: os links do Índice não funcionam em nenhum visualizador comum, mensagens do Sonar com `<tag>` viram HTML e quebram tabelas, o Plano de Ação repete o mesmo "Como Corrigir" em cada linha, e há informações enganosas (uma "Nota de saúde" A–E que não vem do SonarQube e o estado "🆕 nova" no modo aproximado, onde não existe comparação). Além disso, o spec `shared-report-template` descreve uma estrutura (`_shared/`, `audit.md` por linguagem) que não existe mais desde a reescrita.

## What Changes

- Índice com âncoras no formato slug do GitHub/VS Code (minúsculas, hífens, sem emoji/pontuação), inclusive para as fases; títulos e âncoras gerados pela mesma função.
- Escape seguro de células: HTML (`<`, `>`, `&`) é escapado fora de trechos de código; conteúdo em `` `código` `` é preservado e crases internas não quebram o code span.
- Coluna **Estado** no modo aproximado mostra `➖ n/d` (antes: `🆕 nova`).
- **BREAKING (formato)** Plano de Ação agrupado **por regra** dentro de cada fase: subtítulo com regra, nome e número de ocorrências; "Como corrigir" exibido uma única vez por regra; tabela por ocorrência com Arquivo, Linha, Problema (+ impacto MQR), Esforço e Estado.
- **BREAKING (formato)** Removida a "Nota de saúde" A–E calculada pelo script. No modo SonarQube, o Resumo Executivo passa a mostrar os ratings reais do Sonar (Manutenibilidade, Confiabilidade, Segurança). No modo aproximado, os ratings não aparecem.
- Linguagens no cabeçalho com nome legível (`ts` → TypeScript, `web` → HTML, …), com a chave original como fallback.
- Severidade com ícone na seção "Regras Mais Violadas", como nas outras seções.
- Bloco OpenSpec com o comando correto `/opsx:propose`; o prompt padrão cita o relatório pelo caminho `sonarqube-reports/<arquivo>.md` e descreve o novo layout do Plano de Ação.
- `references/report-template.md` atualizado para descrever exatamente o novo formato.
- Spec `shared-report-template` reescrito: os requisitos obsoletos saem e entra um requisito de sincronia entre a documentação do formato e o renderizador.

## Capabilities

### New Capabilities
<!-- Nenhuma. -->

### Modified Capabilities
- `audit-report`: âncoras do índice, escape de células, Plano de Ação agrupado por regra, estado `n/d` no modo aproximado, ratings reais do Sonar no lugar da nota inventada, nomes legíveis de linguagem e prompt/comando OpenSpec corrigidos.
- `sonar-analysis-engine`: o `issues.json` passa a trazer os ratings do projeto (`meta.ratings`) coletados por `api/measures/component`.
- `shared-report-template`: requisitos obsoletos (`_shared/report-template.md`, `audit.md` por linguagem) removidos e substituídos pelo requisito "documentação do formato sincronizada com o renderizador".

## Impact

- Código: `sonarqube-audit/scripts/lib/render.mjs` (a maior parte), `sonarqube-audit/scripts/lib/sonar-api.mjs` (métricas adicionais), `sonarqube-audit/scripts/audit.mjs` (`meta.ratings` e nomes de linguagem).
- Documentação: `sonarqube-audit/references/report-template.md`; `SKILL.md` só se citar algo que mudou.
- Specs: `openspec/specs/audit-report`, `openspec/specs/sonar-analysis-engine`, `openspec/specs/shared-report-template`.
- Compatibilidade: o formato do enriquecimento (`rules.como_corrigir`, `glossario`, `prompt`) não muda. Os relatórios novos têm um layout diferente no Plano de Ação; os antigos continuam legíveis, mas não são reprocessados.
- Sem novas dependências.
