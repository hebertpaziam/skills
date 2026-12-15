## MODIFIED Requirements

### Requirement: Seleção de modo de execução
O sistema SHALL escolher o modo de análise nesta ordem de preferência: `server` (quando `SONAR_URL` e `SONAR_TOKEN` estiverem definidos), `docker` (quando o daemon Docker responder), `approximate` (fallback). O modo escolhido SHALL ser registrado em `issues.json` e exibido no relatório. No modo `server`, o scan SHALL exigir uma escolha explícita entre `--publish` (executar o scanner e publicar uma nova análise no servidor) e `--no-scan` (usar a última análise existente); sem essa escolha, o sistema SHALL abortar informando as duas opções, a URL do servidor e a data da última análise.

#### Scenario: Servidor existente informado
- **WHEN** `SONAR_URL` e `SONAR_TOKEN` estão definidos
- **THEN** o sistema usa o modo `server` e não inicia nenhum container do SonarQube

#### Scenario: Servidor sem escolha explícita
- **WHEN** o modo é `server` e o scan é chamado sem `--publish` e sem `--no-scan`
- **THEN** o sistema aborta com uma mensagem que cita `--publish`, `--no-scan`, a URL e a data da última análise

#### Scenario: Servidor com publicação
- **WHEN** o modo é `server` e `--publish` foi informado
- **THEN** o scanner é executado contra `SONAR_URL`, a coleta aguarda a task desta execução e o relatório reflete o código atual

#### Scenario: Servidor sem scan
- **WHEN** o modo é `server` e `--no-scan` foi informado
- **THEN** o sistema coleta a última análise existente e a Metodologia informa a data dela

#### Scenario: Docker disponível
- **WHEN** não há servidor configurado e `docker info` retorna sucesso
- **THEN** o sistema usa o modo `docker`

#### Scenario: Nenhum modo possível
- **WHEN** não há servidor, Docker nem `node`/`npx` com arquivos JS/TS
- **THEN** o sistema aborta com mensagem clara indicando o que instalar

### Requirement: Execução do scanner
O sistema SHALL executar o scanner do SonarQube sobre a raiz do projeto respeitando o `sonar-project.properties` do projeto: SHALL NOT sobrescrever `sonar.sources`, `sonar.tests`, `sonar.issue.ignore.*`, `sonar.cpd.*` nem `sonar.java.*` definidos pelo projeto, e SHALL somar suas próprias exclusões às exclusões do projeto. Em repositórios git, as exclusões da skill SHALL ser os caminhos ignorados pelo próprio git (incluindo `.gitignore` aninhados, negações e `.git/info/exclude`) mais os arquivos minificados; fora do git, SHALL ser os diretórios de dependências e build padrão. Quando o projeto Java não tiver bytecode e o usuário autorizar (`--build-java`), o sistema SHALL compilar o projeto sem executar testes, preferindo o wrapper (`mvnw`/`gradlew`), e SHALL apontar `sonar.java.binaries` (e, no Maven, `sonar.java.libraries`) para o resultado; se o build falhar ou não for autorizado, SHALL seguir com diretório vazio e registrar a limitação e o resultado do build em `meta.java_build`.

#### Scenario: Projeto Java compilado
- **WHEN** existe `target/classes`
- **THEN** `sonar.java.binaries` aponta para esse diretório

#### Scenario: Projeto Java sem build, compilação autorizada
- **WHEN** não existe bytecode, existe `mvnw` e o scan é chamado com `--build-java`
- **THEN** o sistema executa `./mvnw -q -B -DskipTests compile dependency:build-classpath`, usa `target/classes` como binaries e o classpath como libraries, e `meta.java_build` é `success`

#### Scenario: Build falha
- **WHEN** o build autorizado termina com erro
- **THEN** o scan prossegue com diretório vazio, `meta.java_build` é `failed` e a Metodologia mostra o resumo do erro

#### Scenario: Projeto Java sem build, sem autorização
- **WHEN** não existe diretório de classes compiladas e `--build-java` não foi informado
- **THEN** o scan prossegue com diretório vazio, `meta.java_build` é `skipped` e o relatório registra a limitação de precisão

#### Scenario: Arquivos ignorados pelo git
- **WHEN** o projeto é um repositório git e um arquivo é ignorado por um `.gitignore` aninhado
- **THEN** ele não é enviado ao scan

#### Scenario: Diretório build versionado
- **WHEN** o projeto é um repositório git e `src/build/` contém código versionado
- **THEN** `src/build/` é analisado

#### Scenario: Configuração do projeto preservada
- **WHEN** o `sonar-project.properties` do projeto define `sonar.sources=src` e `sonar.exclusions=**/generated/**`
- **THEN** o scan usa `sonar.sources=src` e as exclusões incluem `**/generated/**` além das exclusões da skill

### Requirement: Coleta paginada de issues e hotspots
O sistema SHALL coletar todas as issues via `api/issues/search` com paginação e SHALL contornar o limite de 10.000 resultados particionando a consulta por severidade, tipo, regra, diretório e arquivo, enumerando os componentes via `api/components/tree` quando um facet vier truncado; SHALL conferir o número coletado contra o total informado pelo Sonar e registrar `meta.truncated = { collected, total }` quando forem diferentes; SHALL coletar hotspots via `api/hotspots/search` em lista separada; SHALL deduplicar por chave.

#### Scenario: Mais de 10.000 issues
- **WHEN** uma consulta retorna total acima de 10.000
- **THEN** o sistema particiona até obter todas as issues sem duplicatas

#### Scenario: Facet truncado
- **WHEN** o facet `files` de uma partição retorna menos valores do que os arquivos com issues
- **THEN** o sistema enumera os arquivos via `api/components/tree` e consulta cada um

#### Scenario: Coleta incompleta
- **WHEN** após todas as partições o número coletado é menor que o total
- **THEN** `meta.truncated` registra coletadas e total, e o relatório exibe os dois números

#### Scenario: Hotspots separados
- **WHEN** o projeto possui security hotspots
- **THEN** eles aparecem em `hotspots[]` e NÃO são contados como issues nem como vulnerabilidades
