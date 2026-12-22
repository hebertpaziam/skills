## MODIFIED Requirements

### Requirement: Confirmação prévia informativa
Quando a intenção não for inequívoca, a skill SHALL pedir confirmação antes de executar, informando o modo que será usado, o consumo esperado (download de imagens Docker, ~2–4 GB de RAM, tempo de primeira execução), os recursos persistentes criados no modo Docker (container e volumes do SonarQube local) e o local do relatório; SHALL executar apenas após confirmação explícita.

#### Scenario: Confirmação com Docker
- **WHEN** a intenção é ambígua e o modo detectado é `docker`
- **THEN** a pergunta menciona uso de Docker, consumo de recursos, o container e os volumes persistentes do SonarQube local e a pasta `sonarqube-reports/`

#### Scenario: Confirmação em modo aproximado
- **WHEN** o modo detectado é `approximate`
- **THEN** a pergunta informa que o resultado será apenas aproximado e restrito a JS/TS

## ADDED Requirements

### Requirement: Declaração dos efeitos colaterais
O `SKILL.md` SHALL declarar, em uma seção própria, todos os efeitos do modo Docker fora da pasta `sonarqube-reports/`: o container `sonarqube-audit-server`, a rede `sonarqube-audit-net` e os volumes `sonarqube-audit-*` que persistem entre execuções; as alterações feitas somente no SonarQube local criado pela skill (troca da senha padrão do admin com credencial salva em `~/.config/sonarqube-audit/`, criação do projeto, geração e revogação dos tokens da própria skill); a ausência dessas alterações no modo servidor; e os comandos para remover todos esses recursos. O `SKILL.md` SHALL NOT descrever requisitos de host que contradigam o comportamento real dos scripts.

#### Scenario: Escopo das alterações no SonarQube
- **WHEN** o leitor consulta os efeitos colaterais no `SKILL.md`
- **THEN** o texto deixa explícito que senha, projeto e tokens só são alterados no container local criado pela skill, e que no modo servidor a skill usa o token fornecido e só publica uma análise com `--publish`

#### Scenario: Remoção dos recursos
- **WHEN** o usuário quer desfazer os efeitos da skill
- **THEN** o `SKILL.md` traz os comandos `docker rm -f`, `docker network rm` e `docker volume rm` com os nomes exatos dos recursos e o caminho de `~/.config/sonarqube-audit/`

#### Scenario: Requisito de vm.max_map_count coerente
- **WHEN** o `SKILL.md` menciona `vm.max_map_count`
- **THEN** a descrição corresponde ao que os scripts fazem: as checagens do Elasticsearch ficam ativas e o host precisa de pelo menos 262144
