# audit-test-suite Specification

## Purpose
Garantir, sem Docker nem rede, que a lógica determinística da skill sonarqube-audit (diff, normalização, chave do projeto, ciclo de vida do container, lock, cliente da API e relatório) não regrida, usando fixtures reais da API do SonarQube e snapshots do relatório.
## Requirements
### Requirement: Suíte de testes sem dependências
A skill SHALL ter uma suíte de testes em `sonarqube-audit/tests/`, executável com `node --test sonarqube-audit/tests/` usando apenas o Node >= 18, sem `package.json` e sem dependências externas, que SHALL rodar sem Docker e sem rede.

#### Scenario: Execução local
- **WHEN** o desenvolvedor executa `node --test sonarqube-audit/tests/` numa máquina sem Docker e sem rede
- **THEN** todos os testes executam e reportam sucesso ou falha

### Requirement: Cobertura da lógica determinística
A suíte SHALL cobrir: o diff (primeira auditoria, persiste, nova, corrigida, REMOVED e modo aproximado); a normalização (campos obrigatórios e `null`); os utilitários (`effortToMinutes`, `formatMinutes`, a chave do projeto); as decisões de ciclo de vida do container (reutilizar, iniciar, recriar, criar, parar ou não); e o relatório renderizado por snapshot nos cenários SonarQube com diff, primeira auditoria e aproximado.

#### Scenario: Regressão de formato
- **WHEN** uma alteração em `render.mjs` muda o Markdown gerado
- **THEN** o teste de snapshot falha até o snapshot ser atualizado explicitamente com `UPDATE_SNAPSHOTS=1`

#### Scenario: Decisão de container
- **WHEN** o container existe com imagem diferente de `SONAR_IMAGE`
- **THEN** a função de planejamento retorna `recreate`

### Requirement: Contrato com a API do SonarQube por fixtures
A suíte SHALL validar o cliente da API usando respostas gravadas do SonarQube (fixtures) servidas por um `fetch` simulado, cobrindo paginação, particionamento acima de 10.000 resultados, novas tentativas em falhas de rede e a espera pela task da execução atual.

#### Scenario: Mais de 10.000 issues
- **WHEN** a fixture informa um total acima de 10.000 com facets de partição
- **THEN** o cliente coleta todas as issues sem duplicatas e sem marcar `truncated`

#### Scenario: Task antiga
- **WHEN** a fixture de `ce/component` mostra uma task `SUCCESS` submetida antes do início do scan
- **THEN** o cliente não considera a análise concluída

