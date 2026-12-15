## MODIFIED Requirements

### Requirement: Ciclo de vida do SonarQube Community em Docker
O sistema SHALL executar `sonarqube:community` (tag fixada em `SONAR_IMAGE`) em um container dedicado `sonarqube-audit-server` com volumes nomeados, reaproveitar um container já saudável cuja imagem seja `SONAR_IMAGE`, recriar o container (preservando os volumes) quando a imagem for diferente, aguardar `status=UP` com timeout e, ao final, parar o container somente se ele tiver sido iniciado pela própria execução e a opção de mantê-lo não tiver sido usada.

#### Scenario: Container já em execução
- **WHEN** o container dedicado responde `UP` em `/api/system/status` e usa a imagem `SONAR_IMAGE`
- **THEN** o sistema o reutiliza sem recriá-lo

#### Scenario: Imagem desatualizada
- **WHEN** o container dedicado existe com uma imagem diferente de `SONAR_IMAGE`
- **THEN** o sistema remove o container, cria outro com `SONAR_IMAGE` e os mesmos volumes nomeados, e aguarda a migração até `UP`

#### Scenario: Container falha ao iniciar
- **WHEN** o container encerra antes de ficar `UP`
- **THEN** o sistema exibe os últimos logs e a dica de ajustar `vm.max_map_count` quando aplicável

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

## ADDED Requirements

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
