## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Aviso de regras sem enriquecimento
O `render` SHALL identificar as regras presentes em issues ou hotspots que não têm `como_corrigir` no enriquecimento e SHALL escrever no stderr um aviso com a quantidade e a lista dessas regras, gerando o relatório normalmente com o texto padrão para elas. O stdout SHALL continuar contendo apenas `Relatório gerado: <arquivo>.md`.

#### Scenario: Enriquecimento incompleto
- **WHEN** o enriquecimento cobre 38 das 40 regras presentes
- **THEN** o stderr mostra `AVISO: 2 regra(s) sem como_corrigir:` com as duas chaves, e o relatório é gravado

#### Scenario: Enriquecimento completo
- **WHEN** todas as regras presentes têm `como_corrigir`
- **THEN** nenhum aviso é emitido
