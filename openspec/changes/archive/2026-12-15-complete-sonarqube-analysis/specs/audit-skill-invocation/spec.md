## ADDED Requirements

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
