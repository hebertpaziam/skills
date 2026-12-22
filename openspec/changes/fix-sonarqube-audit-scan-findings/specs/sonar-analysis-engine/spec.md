## MODIFIED Requirements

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
