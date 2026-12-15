## MODIFIED Requirements

### Requirement: Hotspots apresentados separadamente
O relatório SHALL apresentar os security hotspots em subseção própria identificada como "a revisar", fora das contagens de severidade e dos totais de vulnerabilidades. Os hotspots SHALL ser ordenados pela probabilidade informada pelo SonarQube (Alta > Média > Baixa), depois por categoria, arquivo e linha, e SHALL exibir a categoria de segurança; o sistema SHALL NOT atribuir severidade a hotspots.

#### Scenario: Projeto com hotspots
- **WHEN** `hotspots[]` não está vazio
- **THEN** os hotspots aparecem na subseção dedicada e os totais de severidade não os incluem

#### Scenario: Ordenação por probabilidade
- **WHEN** existem hotspots com probabilidade LOW e HIGH
- **THEN** os de probabilidade Alta aparecem primeiro, e cada linha mostra a categoria e a probabilidade

## ADDED Requirements

### Requirement: Metodologia registra build Java e publicação
A seção de Metodologia SHALL informar, quando aplicável, o resultado do build Java (`skipped`, `success` ou `failed` com resumo do erro), a fonte das exclusões (git ou padrão) e o uso do `sonar-project.properties` do projeto; no modo servidor, SHALL informar se uma nova análise foi publicada ou se foi usada a última existente, com a data dela.

#### Scenario: Build Java recusado
- **WHEN** `meta.java_build` é `skipped`
- **THEN** a Metodologia informa que o projeto foi analisado sem bytecode porque a compilação não foi autorizada

#### Scenario: Servidor sem publicação
- **WHEN** o modo é `server` com `--no-scan`
- **THEN** a Metodologia informa que foi usada a última análise do servidor e a data dela
