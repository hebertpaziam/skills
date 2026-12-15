# audit-report Specification

## Purpose

Renderizar o relatório de auditoria de forma determinística no formato definido, com diff pelo histórico do SonarQube e papel restrito do LLM.
## Requirements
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

### Requirement: Hotspots apresentados separadamente
O relatório SHALL apresentar os security hotspots em subseção própria identificada como "a revisar", fora das contagens de severidade e dos totais de vulnerabilidades. Os hotspots SHALL ser ordenados pela probabilidade informada pelo SonarQube (Alta > Média > Baixa), depois por categoria, arquivo e linha, e SHALL exibir a categoria de segurança; o sistema SHALL NOT atribuir severidade a hotspots.

#### Scenario: Projeto com hotspots
- **WHEN** `hotspots[]` não está vazio
- **THEN** os hotspots aparecem na subseção dedicada e os totais de severidade não os incluem

#### Scenario: Ordenação por probabilidade
- **WHEN** existem hotspots com probabilidade LOW e HIGH
- **THEN** os de probabilidade Alta aparecem primeiro, e cada linha mostra a categoria e a probabilidade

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

### Requirement: Indicação do modo de análise
O relatório SHALL informar o modo de análise (SonarQube Docker, SonarQube servidor ou aproximado), as versões do SonarQube e do scanner quando aplicável, e as limitações conhecidas da execução (ex.: ausência de bytecode Java, Community sem taint analysis).

#### Scenario: Modo Docker com Java sem build
- **WHEN** o scan Docker foi feito sem `target/classes`
- **THEN** a seção de metodologia informa o modo, as versões e a limitação de precisão por falta de bytecode

### Requirement: Papel restrito do LLM
O LLM SHALL ser usado apenas para explicar regras, sugerir correções por regra, agrupar/priorizar e escrever o prompt de correção, a partir do `rules.json` (consultando o `issues.json` apenas pontualmente, se faltar contexto); SHALL NOT detectar violações, alterar contagens, reclassificar severidade nem reintroduzir issues ausentes do `issues.json`.

#### Scenario: Contagens inalteradas
- **WHEN** o LLM fornece o enriquecimento textual
- **THEN** as contagens e a lista de issues do relatório são idênticas às de `issues.json`

#### Scenario: Prompt de correção sem lista de arquivos
- **WHEN** o prompt de correção é gerado
- **THEN** ele segue o formato do template e não lista arquivos ou violações individuais

#### Scenario: Enriquecimento a partir do resumo
- **WHEN** o agente executa o passo de enriquecimento
- **THEN** ele lê o `rules.json` e não precisa ler a lista completa de issues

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

### Requirement: Rótulo de issues removidas pelo SonarQube
Issues fechadas com resolução `REMOVED` SHALL ser apresentadas como `➖ N/A (removida pelo SonarQube: arquivo removido/excluído ou regra desativada)`, e não como "arquivo removido".

#### Scenario: Regra desativada
- **WHEN** uma issue foi fechada com resolução `REMOVED` porque a regra saiu do perfil
- **THEN** a seção de estado anterior a conta como `➖ N/A` com o rótulo que cobre arquivo removido/excluído e regra desativada

### Requirement: Metodologia registra build Java e publicação
A seção de Metodologia SHALL informar, quando aplicável, o resultado do build Java (`skipped`, `success` ou `failed` com resumo do erro), a fonte das exclusões (git ou padrão) e o uso do `sonar-project.properties` do projeto; no modo servidor, SHALL informar se uma nova análise foi publicada ou se foi usada a última existente, com a data dela.

#### Scenario: Build Java recusado
- **WHEN** `meta.java_build` é `skipped`
- **THEN** a Metodologia informa que o projeto foi analisado sem bytecode porque a compilação não foi autorizada

#### Scenario: Servidor sem publicação
- **WHEN** o modo é `server` com `--no-scan`
- **THEN** a Metodologia informa que foi usada a última análise do servidor e a data dela

### Requirement: Aviso de regras sem enriquecimento
O `render` SHALL identificar as regras presentes em issues ou hotspots que não têm `como_corrigir` no enriquecimento e SHALL escrever no stderr um aviso com a quantidade e a lista dessas regras, gerando o relatório normalmente com o texto padrão para elas. O stdout SHALL continuar contendo apenas `Relatório gerado: <arquivo>.md`.

#### Scenario: Enriquecimento incompleto
- **WHEN** o enriquecimento cobre 38 das 40 regras presentes
- **THEN** o stderr mostra `AVISO: 2 regra(s) sem como_corrigir:` com as duas chaves, e o relatório é gravado

#### Scenario: Enriquecimento completo
- **WHEN** todas as regras presentes têm `como_corrigir`
- **THEN** nenhum aviso é emitido

