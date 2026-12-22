# audit-skill-invocation Specification

## Purpose

Regras de ativação explícita, confirmação, saída mínima no terminal e portabilidade da skill sonarqube-audit.
## Requirements
### Requirement: Invocação explícita obrigatória
A skill SHALL ser executada somente quando o usuário solicitar explicitamente uma auditoria SonarQube (ex.: "audit sonarqube", "scan sonarqube", "relatório sonarqube", "verificar violações", "revisar compliance") e SHALL NOT ser ativada por inferência a partir de pedidos ambíguos.

#### Scenario: Pedido explícito
- **WHEN** o usuário diz "audit sonarqube"
- **THEN** a skill inicia o fluxo após a confirmação

#### Scenario: Pedido ambíguo
- **WHEN** o usuário diz "analisa o projeto" ou "qualidade do código"
- **THEN** a skill NÃO é executada diretamente

### Requirement: Confirmação prévia informativa
Quando a intenção não for inequívoca, a skill SHALL pedir confirmação antes de executar, informando o modo que será usado, o consumo esperado (download de imagens Docker, ~2–4 GB de RAM, tempo de primeira execução), os recursos persistentes criados no modo Docker (container e volumes do SonarQube local) e o local do relatório; SHALL executar apenas após confirmação explícita.

#### Scenario: Confirmação com Docker
- **WHEN** a intenção é ambígua e o modo detectado é `docker`
- **THEN** a pergunta menciona uso de Docker, consumo de recursos, o container e os volumes persistentes do SonarQube local e a pasta `sonarqube-reports/`

#### Scenario: Confirmação em modo aproximado
- **WHEN** o modo detectado é `approximate`
- **THEN** a pergunta informa que o resultado será apenas aproximado e restrito a JS/TS

### Requirement: Saída mínima no terminal
Durante a execução o agente SHALL NOT emitir texto intermediário ao usuário e, ao final, SHALL emitir apenas a linha `Relatório gerado: <nome-do-arquivo>.md`.

#### Scenario: Execução bem-sucedida
- **WHEN** o relatório é gravado
- **THEN** a única saída final ao usuário é `Relatório gerado: <nome-do-arquivo>.md`

#### Scenario: Falha acionável
- **WHEN** a execução não pode prosseguir (ex.: sem modo disponível)
- **THEN** o agente emite uma única mensagem de erro com a ação corretiva, em vez do silêncio

### Requirement: Portabilidade e ausência de efeitos colaterais globais
A skill SHALL funcionar em Linux, macOS e Windows exigindo no máximo `docker` e `node` >= 18, SHALL NOT depender de caminhos fixos (como `.agents/skills/...` ou `/tmp/opencode`), SHALL usar `os.tmpdir()` para temporários e SHALL NOT instalar pacotes globalmente.

#### Scenario: Localização dos scripts
- **WHEN** a skill é instalada em qualquer diretório
- **THEN** os scripts são localizados relativamente ao próprio arquivo e funcionam sem configuração de caminho

#### Scenario: Sem instalação global
- **WHEN** uma dependência do fallback é necessária
- **THEN** ela é instalada em diretório temporário local e nenhum `npm i -g` é executado

#### Scenario: Remoção do legado
- **WHEN** a reescrita é concluída
- **THEN** `scanners/`, `references/` por linguagem e os sub-agentes por categoria não existem mais na skill

### Requirement: Confirmações obrigatórias para ações com efeito colateral
Independentemente de a intenção ser inequívoca, o agente SHALL perguntar ao usuário e aguardar resposta explícita antes de: (a) compilar um projeto Java sem bytecode, citando o comando exato que será executado; e (b) no modo servidor, escolher entre publicar uma nova análise no servidor (informando a URL e que a análise atual do projeto será substituída) ou usar a última análise existente (informando a data). Sem resposta afirmativa para compilar, o agente SHALL seguir sem compilar; o agente SHALL NOT publicar no servidor sem resposta afirmativa.

#### Scenario: Java sem bytecode
- **WHEN** o `detect` indica projeto Java sem bytecode com build disponível
- **THEN** o agente pergunta se pode executar o comando de build indicado antes de rodar o scan

#### Scenario: Usuário recusa a compilação
- **WHEN** o usuário responde que não quer compilar
- **THEN** o scan roda sem `--build-java`

#### Scenario: Modo servidor
- **WHEN** o modo detectado é `server`
- **THEN** o agente pergunta se deve publicar uma nova análise em `<SONAR_URL>` ou usar a última análise de `<data>`, e passa `--publish` ou `--no-scan` conforme a resposta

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
