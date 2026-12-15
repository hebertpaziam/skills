## 1. Coleta de ratings (sonar-analysis-engine)

- [x] 1.1 Em `scripts/lib/sonar-api.mjs`, incluir em `measures()` as métricas `sqale_rating,reliability_rating,security_rating,security_review_rating` e `software_quality_maintainability_rating,software_quality_reliability_rating,software_quality_security_rating`
- [x] 1.2 Em `scripts/audit.mjs`, converter os valores (`1.0`→A … `5.0`→E), preferir as métricas MQR e gravar `meta.ratings = {maintainability, reliability, security, security_review}` com `null` para ausentes; não preencher no modo aproximado

## 2. Utilitários de renderização

- [x] 2.1 Criar `slug()` no estilo github-slugger (D1) e constantes com os títulos das seções; montar os títulos e o Índice a partir dessas constantes, incluindo as 5 fases
- [x] 2.2 Substituir `esc()` por `escText()` (escapa HTML fora de code spans, `|` e quebras de linha) e `code()` (code span seguro com `\|` e delimitador adaptado à presença de crases) conforme D2; aplicar em todas as células
- [x] 2.3 Criar `estado(issue, diff)` (D5): `➖ n/d` no modo aproximado, `🆕 nova` na primeira auditoria, `❌ persiste`/`🆕 nova` no restante
- [x] 2.4 Criar `LANG_NAMES` (D6) e usar no cabeçalho, mantendo a chave original como fallback

## 3. Seções do relatório

- [x] 3.1 Resumo Executivo: remover "Nota de saúde" e incluir as linhas de rating do Sonar com ícone da letra e `n/d` para ausentes; omitir no modo aproximado (D4)
- [x] 3.2 Regras Mais Violadas: exibir a severidade com ícone
- [x] 3.3 Plano de Ação: agrupar por regra dentro de cada fase (D3): subtítulo `####` com regra, nome e `(N×)`; uma linha com severidade, esforço do grupo e "Como corrigir"; tabela `# | Arquivo | Linha | Problema | Esforço | Estado`; ordem de grupos e ocorrências conforme o spec; cabeçalho da fase com "N violações em M regras"
- [x] 3.4 Prompt: comando `/opsx:propose` correto com `sonarqube-reports/<arquivo>.md`; prompt padrão citando o caminho completo e o "Como corrigir" por regra (D7)

## 4. Documentação e specs

- [x] 4.1 Reescrever `sonarqube-audit/references/report-template.md` para o novo formato: âncoras, ratings, layout do Plano de Ação com exemplo, estados por modo e regras de escape
- [x] 4.2 Conferir `sonarqube-audit/SKILL.md`: remover qualquer descrição de formato que tenha ficado desatualizada e manter só a referência a `references/report-template.md`

## 5. Verificação

- [x] 5.1 Montar no scratchpad três `issues.json` de exemplo: SonarQube com diff (inclui issue com `<th>` e `|` na mensagem, regra repetida em duas fases, ratings com um `null`), primeira auditoria e modo aproximado
- [x] 5.2 Rodar `node sonarqube-audit/scripts/audit.mjs render` para cada exemplo num projeto temporário e conferir: todos os links do Índice resolvem no preview do VS Code; as tabelas têm o número de colunas correto; Estado `➖ n/d` no aproximado; sem "Nota de saúde"; ratings só no modo SonarQube; linguagens legíveis; `/opsx:propose` no bloco OpenSpec
- [x] 5.3 Se houver Docker disponível, rodar uma auditoria real em um projeto pequeno e conferir que `meta.ratings` vem preenchido
- [x] 5.4 Rodar `openspec validate fix-sonarqube-report-template --strict` e corrigir o que aparecer
