## MODIFIED Requirements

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
