## MODIFIED Requirements

### Requirement: Relatório determinístico no formato atual
O sistema SHALL gerar o relatório por script, seguindo `references/report-template.md`: mesmas seções, mesma ordem, ícones obrigatórios nos títulos, cinco fases, glossário e prompt de correção, em pt-BR, no arquivo `sonarqube-reports/<nome-da-pasta>_<AAAA-MM-DDTHHMMSS>.md`. Seções sem itens SHALL aparecer com "Nenhuma violação encontrada nesta fase." Os links do Índice SHALL usar âncoras no formato slug do GitHub/VS Code (minúsculas, emoji e pontuação removidos, cada espaço trocado por `-`), geradas pela mesma fonte do texto do título, inclusive para as cinco fases. O conteúdo das células de tabela SHALL ser escapado de modo que texto vindo do Sonar ou do enriquecimento nunca seja interpretado como HTML nem quebre a tabela; trechos entre crases SHALL ser preservados como código.

#### Scenario: Estrutura completa
- **WHEN** o relatório é gerado
- **THEN** todas as seções do template aparecem na ordem definida, com seus ícones

#### Scenario: Fase sem violações
- **WHEN** nenhuma issue se enquadra em uma fase
- **THEN** a fase aparece com "Nenhuma violação encontrada nesta fase."

#### Scenario: Nome do arquivo
- **WHEN** o projeto está na pasta `meu-projeto` e a execução ocorre em 2026-09-15 14:25:30
- **THEN** o arquivo é `sonarqube-reports/meu-projeto_2026-09-15T142530.md`

#### Scenario: Link do índice para seção
- **WHEN** o relatório contém o título `## 📊 Resumo Executivo`
- **THEN** o Índice aponta para `#-resumo-executivo`

#### Scenario: Link do índice para fase
- **WHEN** o relatório contém o título `### 🔴 Fase 1 — Correções Urgentes e Rápidas`
- **THEN** o Índice aponta para `#-fase-1--correções-urgentes-e-rápidas`

#### Scenario: Mensagem com tag HTML
- **WHEN** a mensagem de uma issue é `Add <th> headers to this table | layout`
- **THEN** a célula contém `Add &lt;th&gt; headers to this table \| layout` e a tabela mantém o número de colunas

#### Scenario: Código no texto de correção
- **WHEN** o `como_corrigir` contém `` incluir `<th scope="col">` ``
- **THEN** o trecho entre crases é exibido literalmente como código, sem entidades HTML visíveis

### Requirement: Faseamento por severidade e esforço
O sistema SHALL distribuir as issues nas fases 1–5 (BLOCKER+CRITICAL fácil/difícil, MAJOR fácil/difícil, MINOR+INFO) usando a severidade do Sonar e `effort` ≤ 5 minutos como "fácil", e SHALL exibir o impacto MQR junto de cada issue quando disponível. Dentro de cada fase, as issues SHALL ser agrupadas por regra: cada grupo tem um subtítulo com a chave da regra, o nome e o número de ocorrências; a severidade, o esforço total do grupo e o "Como corrigir" aparecem uma única vez; e uma tabela lista cada ocorrência com Arquivo, Linha, Problema (com impacto MQR), Esforço e Estado. Os grupos SHALL ser ordenados por severidade (BLOCKER→INFO), depois por ocorrências (decrescente) e depois pela chave da regra; as ocorrências, por arquivo e depois por linha. Os subtítulos de grupo SHALL NOT entrar no Índice.

#### Scenario: Issue crítica e rápida
- **WHEN** uma issue tem severidade CRITICAL e esforço de 2 min
- **THEN** ela aparece na Fase 1

#### Scenario: Issue major demorada
- **WHEN** uma issue tem severidade MAJOR e esforço de 30 min
- **THEN** ela aparece na Fase 4

#### Scenario: Várias ocorrências da mesma regra
- **WHEN** a Fase 3 tem 12 issues da regra `java:S1481`
- **THEN** a fase mostra um único subtítulo `` `java:S1481` `` com "(12×)", um único "Como corrigir" e uma tabela com 12 linhas

#### Scenario: Regra em duas fases
- **WHEN** uma regra MAJOR tem ocorrências com esforço de 2 min e de 30 min
- **THEN** a regra aparece como grupo na Fase 3 (ocorrências rápidas) e na Fase 4 (ocorrências demoradas)

### Requirement: Diff determinístico pelo histórico do SonarQube
O sistema SHALL classificar cada issue como `✅ corrigida`, `❌ persiste`, `🆕 nova` ou `➖ N/A` usando o histórico do próprio SonarQube, comparando com a análise anterior à mais recente (`creationDate` das issues abertas; `closeDate` e `resolution` das fechadas), sem intervenção do LLM e SHALL NOT criar arquivos de estado no projeto. Com apenas uma análise, todas SHALL ser `🆕 nova` e a seção de comparação SHALL indicar "Primeira auditoria". No modo aproximado a seção SHALL informar que a comparação está indisponível e a coluna Estado de cada issue SHALL mostrar `➖ n/d`.

#### Scenario: Issue corrigida
- **WHEN** uma issue foi fechada com resolução FIXED depois da análise anterior
- **THEN** ela é listada como `✅ corrigida`

#### Scenario: Issue persistente
- **WHEN** uma issue aberta foi criada até a análise anterior
- **THEN** ela é listada como `❌ persiste`

#### Scenario: Issue nova
- **WHEN** uma issue aberta foi criada depois da análise anterior
- **THEN** ela é listada como `🆕 nova`

#### Scenario: Primeira execução
- **WHEN** o projeto possui apenas uma análise no SonarQube
- **THEN** todas as issues são `🆕 nova` e a seção indica "Primeira auditoria"

#### Scenario: Modo aproximado
- **WHEN** o modo é `approximate`
- **THEN** a seção informa que a comparação com execuções anteriores está indisponível e todas as issues do Plano de Ação mostram `➖ n/d` em Estado

#### Scenario: Nenhum arquivo extra
- **WHEN** o relatório é gerado
- **THEN** a pasta `sonarqube-reports/` contém apenas os relatórios `.md`

## ADDED Requirements

### Requirement: Indicadores de saúde vindos do SonarQube
O Resumo Executivo SHALL NOT exibir notas ou ratings calculados pela skill. No modo SonarQube (Docker ou servidor), SHALL exibir os ratings do projeto informados pelo próprio Sonar (Manutenibilidade, Confiabilidade, Segurança e Revisão de Segurança), em letras A–E, usando `n/d` para um rating ausente. No modo aproximado, as linhas de rating SHALL NOT aparecer.

#### Scenario: Ratings disponíveis
- **WHEN** `meta.ratings` é `{maintainability: "A", reliability: "C", security: "E", security_review: "B"}`
- **THEN** o Resumo Executivo mostra esses quatro ratings e nenhuma "Nota de saúde"

#### Scenario: Rating ausente
- **WHEN** o Sonar não retorna o rating de Revisão de Segurança
- **THEN** essa linha mostra `n/d`

#### Scenario: Modo aproximado sem ratings
- **WHEN** o modo é `approximate`
- **THEN** o Resumo Executivo não contém linhas de rating

### Requirement: Apresentação legível de linguagens e severidades
O cabeçalho SHALL mostrar as linguagens com nome legível (ex.: `ts` → TypeScript, `web` → HTML, `java` → Java), exibindo a chave original quando não houver mapeamento. Toda coluna de severidade do relatório SHALL exibir o ícone da severidade junto do nome.

#### Scenario: Chaves do Sonar
- **WHEN** `meta.languages` é `["ts", "web", "java"]`
- **THEN** o cabeçalho mostra `TypeScript, HTML, Java`

#### Scenario: Chave desconhecida
- **WHEN** `meta.languages` contém `abap2`
- **THEN** o cabeçalho mostra `abap2`

#### Scenario: Severidade em Regras Mais Violadas
- **WHEN** uma regra tem severidade máxima CRITICAL
- **THEN** a coluna Severidade mostra `🟠 CRITICAL`

### Requirement: Prompt de correção e integração OpenSpec
O prompt padrão SHALL referenciar o relatório pelo caminho `sonarqube-reports/<arquivo>.md` e orientar a correção pelo "Como corrigir" de cada regra do Plano de Ação. Quando o projeto tiver `openspec/`, o relatório SHALL sugerir o comando `/opsx:propose` com o caminho do relatório.

#### Scenario: Prompt padrão
- **WHEN** o enriquecimento não fornece `prompt`
- **THEN** o prompt cita `sonarqube-reports/<arquivo>.md` e não lista arquivos nem violações

#### Scenario: Projeto com OpenSpec
- **WHEN** existe `openspec/` na raiz do projeto
- **THEN** o bloco de integração mostra `/opsx:propose Corrigir violações SonarQube da Fase 1 conforme o relatório sonarqube-reports/<arquivo>.md`
