# sonar-analysis-engine Specification

## Purpose

Executar o SonarQube Community em Docker (ou usar um servidor existente), fazer o bootstrap automático, rodar o scanner, coletar issues e hotspots e normalizá-los em issues.json.
## Requirements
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

### Requirement: Ciclo de vida do SonarQube Community em Docker
O sistema SHALL executar `sonarqube:community` (tag fixada em `SONAR_IMAGE`) em um container dedicado `sonarqube-audit-server` com volumes nomeados, reaproveitar um container já saudável cuja imagem seja `SONAR_IMAGE`, recriar o container (preservando os volumes) quando a imagem for diferente, aguardar `status=UP` com timeout e, ao final, parar o container somente se ele tiver sido iniciado pela própria execução e a opção de mantê-lo não tiver sido usada. O sistema SHALL NOT desativar as checagens de inicialização (bootstrap checks) do Elasticsearch embutido.

#### Scenario: Container já em execução
- **WHEN** o container dedicado responde `UP` em `/api/system/status` e usa a imagem `SONAR_IMAGE`
- **THEN** o sistema o reutiliza sem recriá-lo

#### Scenario: Imagem desatualizada
- **WHEN** o container dedicado existe com uma imagem diferente de `SONAR_IMAGE`
- **THEN** o sistema remove o container, cria outro com `SONAR_IMAGE` e os mesmos volumes nomeados, e aguarda a migração até `UP`

#### Scenario: Checagens do Elasticsearch preservadas
- **WHEN** o sistema cria o container dedicado
- **THEN** o comando de criação não define `SONAR_ES_BOOTSTRAP_CHECKS_DISABLE` nem outra opção que desative as checagens do Elasticsearch

#### Scenario: Container falha ao iniciar
- **WHEN** o container encerra antes de ficar `UP`
- **THEN** o sistema exibe os últimos logs e a dica de ajustar `vm.max_map_count` para pelo menos 262144, com o comando para WSL2/Linux (`sysctl`) e a configuração para Windows com Docker Desktop (`.wslconfig`)

#### Scenario: Porta ocupada
- **WHEN** a porta 9000 do host já está em uso por outro processo
- **THEN** o sistema escolhe uma porta livre e usa essa porta em todas as chamadas

#### Scenario: Encerramento padrão
- **WHEN** a coleta termina sem a opção de manter o servidor e o container foi iniciado por esta execução
- **THEN** o container é parado

#### Scenario: Container já estava rodando
- **WHEN** o container já estava em execução antes desta execução começar
- **THEN** o sistema NÃO o para ao final

### Requirement: Bootstrap automatizado e idempotente
O sistema SHALL, sem interação do usuário, trocar a senha padrão do `admin`, gerar um token de usuário com nome único por execução e criar o projeto. No modo Docker, a chave do projeto SHALL ser `<nome-da-pasta sanitizado>-<8 primeiros hex do SHA-1 do caminho absoluto real>`, e o nome exibido SHALL ser o nome da pasta. No modo servidor, a chave SHALL vir de `SONAR_PROJECT_KEY`, depois de `sonar.projectKey` em `sonar-project.properties` na raiz do projeto e, por fim, da chave derivada. Repetir o processo SHALL NOT falhar nem duplicar recursos. O token da execução SHALL ser revogado ao final, e tokens da skill pertencentes a execuções encerradas SHALL ser revogados no bootstrap. As credenciais geradas SHALL ser armazenadas fora do repositório do projeto e o token SHALL NOT ser impresso.

#### Scenario: Primeira execução
- **WHEN** o SonarQube local acaba de ser criado com a senha padrão
- **THEN** a senha é trocada, um token é gerado e o projeto é criado

#### Scenario: Execução subsequente
- **WHEN** credenciais e projeto já existem
- **THEN** o sistema as reutiliza sem recriar o projeto

#### Scenario: Pastas com o mesmo nome
- **WHEN** `/a/api` e `/b/api` são auditados no mesmo SonarQube local
- **THEN** cada um usa uma chave de projeto diferente e seus históricos não se misturam

#### Scenario: Chave no modo servidor
- **WHEN** o modo é `server`, `SONAR_PROJECT_KEY` não está definido e `sonar-project.properties` contém `sonar.projectKey=acme_api`
- **THEN** o sistema usa a chave `acme_api`

#### Scenario: Token revogado ao final
- **WHEN** a execução termina, com sucesso ou com erro
- **THEN** o token gerado para ela é revogado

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

### Requirement: Normalização em issues.json
O sistema SHALL produzir `issues.json` contendo, para cada issue: `key`, `rule`, `type`, `severity`, `impacts` (MQR quando disponível), `status`, `file` (relativo à raiz, com `/`), `line`, `message`, `effort` e `source`; e o bloco `meta` com modo, versão do SonarQube, versão do scanner e timestamp. Nos modos SonarQube (Docker e servidor), `meta.ratings` SHALL conter `maintainability`, `reliability`, `security` e `security_review` como letras A–E obtidas por `api/measures/component`, preferindo as métricas MQR (`software_quality_*_rating`) quando existirem e usando as clássicas (`sqale_rating`, `reliability_rating`, `security_rating`, `security_review_rating`) como alternativa; um rating indisponível SHALL ser `null` e não SHALL interromper a coleta.

#### Scenario: Campos obrigatórios
- **WHEN** `issues.json` é gerado
- **THEN** toda issue contém todos os campos listados, usando `null` quando a informação não existir

#### Scenario: Metadados de regra sob demanda
- **WHEN** o relatório precisa explicar uma regra presente nas issues
- **THEN** o sistema obtém nome e descrição por `api/rules/show` apenas para as regras presentes

#### Scenario: Ratings coletados
- **WHEN** o Sonar retorna `sqale_rating=1.0` e `security_rating=5.0`
- **THEN** `meta.ratings.maintainability` é `"A"` e `meta.ratings.security` é `"E"`

#### Scenario: Rating indisponível
- **WHEN** o Sonar não retorna nenhuma métrica de revisão de segurança
- **THEN** `meta.ratings.security_review` é `null` e o scan termina normalmente

### Requirement: Execução exclusiva no servidor local
No modo Docker, o sistema SHALL garantir que apenas uma execução use o servidor local por vez, por meio de um lock de arquivo fora do projeto. Uma execução que encontre o lock ocupado por um processo vivo SHALL aguardar até um limite e então abortar com uma mensagem acionável; um lock de processo inexistente ou com mais de 6 horas SHALL ser considerado abandonado e substituído.

#### Scenario: Execuções simultâneas
- **WHEN** uma segunda auditoria começa enquanto outra usa o servidor local
- **THEN** a segunda aguarda a primeira liberar o lock e nenhuma das duas falha por token revogado

#### Scenario: Lock abandonado
- **WHEN** o lock aponta para um pid que não existe mais
- **THEN** o sistema remove o lock e prossegue

### Requirement: Limites de tempo e espera pela análise correta
O sistema SHALL aplicar um timeout configurável à execução do scanner (padrão de 60 minutos) e, quando ele estourar, SHALL encerrar o container do scanner e abortar com uma mensagem acionável. A coleta SHALL começar somente depois que a task de processamento **desta** execução terminar com `SUCCESS`; sem o id da task, o sistema SHALL aceitar apenas uma task submetida depois do início do scan.

#### Scenario: Scanner travado
- **WHEN** o scanner excede o timeout
- **THEN** o container do scanner é removido e o erro informa como aumentar o limite

#### Scenario: Sem id da task
- **WHEN** a saída do scanner não contém o id da task e o componente mostra uma task `SUCCESS` submetida antes do scan
- **THEN** o sistema continua aguardando até surgir uma task submetida depois do início do scan

### Requirement: Cache persistente do scanner
O sistema SHALL montar um volume nomeado como `SONAR_USER_HOME` do scanner, para que os plugins de análise baixados sejam reaproveitados entre execuções.

#### Scenario: Segunda execução
- **WHEN** o scanner roda pela segunda vez
- **THEN** os plugins de análise vêm do volume de cache, sem novo download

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
