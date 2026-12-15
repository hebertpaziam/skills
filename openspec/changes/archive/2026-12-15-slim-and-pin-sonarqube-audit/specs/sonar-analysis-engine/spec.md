## ADDED Requirements

### Requirement: Resumo de regras para o enriquecimento
O `scan` SHALL gerar, ao lado do `issues.json`, um `rules.json` com uma entrada por regra presente em issues ou hotspots, contendo: chave, nome, tipo, severidade máxima, número de ocorrências, indicação de hotspot, descrição curta (até 600 caracteres), até 3 mensagens distintas de exemplo, até 3 arquivos com mais ocorrências e, quando existir, a orientação de falso positivo conhecido. O tamanho do arquivo SHALL depender do número de regras, não do número de issues. A saída do `scan` SHALL ser uma única linha JSON com os caminhos de `issues` e `rules`.

#### Scenario: Muitas issues da mesma regra
- **WHEN** o projeto tem 3.000 issues distribuídas em 40 regras
- **THEN** `rules.json` tem 40 entradas, cada uma com no máximo 3 mensagens e 3 arquivos

#### Scenario: Regra com falso positivo conhecido
- **WHEN** a regra `Web:S5256` está presente
- **THEN** sua entrada em `rules.json` contém `known_hint` com a orientação sobre conteúdo projetado

#### Scenario: Saída do scan
- **WHEN** o `scan` termina com sucesso
- **THEN** o stdout contém uma única linha `{"issues": "<caminho>", "rules": "<caminho>"}`
