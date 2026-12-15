## Why

A skill `sonarqube-audit` tem falhas de confiabilidade que produzem resultados errados **sem nenhum aviso**:

- Projetos com o mesmo nome de pasta compartilham o mesmo projeto no SonarQube local, e o histórico de um se mistura ao do outro.
- O container é parado mesmo quando a skill não foi quem o iniciou.
- Mudar a versão da imagem não tem efeito em um container que já existe.
- Duas execuções simultâneas revogam o token uma da outra.
- O scanner pode travar sem limite de tempo.
- A espera pelo processamento pode aceitar o resultado de uma análise anterior.

A skill também não tem nenhum teste automatizado, e é por isso que esses problemas passaram despercebidos. Este change vem antes de `complete-sonarqube-analysis` e `slim-and-pin-sonarqube-audit`, porque os testes que ele cria são a rede de segurança dessas mudanças.

## What Changes

- **BREAKING (histórico)** A chave do projeto no SonarQube local passa a ser `<nome-da-pasta>-<hash8 do caminho absoluto real>`. Projetos já auditados começam um histórico novo uma única vez (aparecem como "Primeira auditoria"). No modo servidor, a chave vem de `SONAR_PROJECT_KEY`, depois de `sonar.projectKey` em `sonar-project.properties` e, por fim, da chave derivada.
- O container só é parado se tiver sido iniciado pela própria execução e se `--keep` não tiver sido passado.
- Um container com imagem diferente de `SONAR_IMAGE` é recriado, preservando os volumes nomeados (a migração de banco já é tratada).
- Execução exclusiva: um lock em `~/.config/sonarqube-audit/` serializa as execuções que usam o servidor local, e um lock abandonado (de processo morto) é detectado. Cada execução gera um token com nome único e o revoga ao terminar; tokens antigos da skill são limpos no bootstrap.
- O scanner passa a ter timeout e um nome de container próprio, para poder ser encerrado com `docker rm -f` quando o tempo estoura.
- A espera pelo processamento passa a exigir a task da execução atual: o id é extraído da saída do scanner ou, na falta dele, é aceita apenas uma task com `submittedAt` posterior ao início do scan.
- Issues com resolução `REMOVED` deixam de ser descritas como "arquivo removido" e passam a "removida pelo SonarQube (arquivo removido/excluído ou regra desativada)".
- Volume nomeado para o cache do scanner (`SONAR_USER_HOME`), para que os plugins de análise não sejam baixados a cada execução.
- Nova suíte de testes `node --test`, sem dependências, com fixtures de respostas da API do Sonar: diff, render, coleta paginada, normalização, utilitários e as decisões de ciclo de vida do container (extraídas como funções puras).

## Capabilities

### New Capabilities
- `audit-test-suite`: suíte de testes automatizados da skill (sem dependências, executável com `node --test`) cobrindo a lógica determinística e o contrato com a API do Sonar por meio de fixtures.

### Modified Capabilities
- `sonar-analysis-engine`: ciclo de vida do container (parar só o que a skill iniciou, recriar quando a imagem muda), bootstrap (chave com hash do caminho, token único por execução), e novos requisitos de execução exclusiva, timeouts, espera pela análise correta e cache do scanner.
- `audit-report`: rótulo correto para issues com resolução `REMOVED`.

## Impact

- Código: `scripts/audit.mjs`, `scripts/lib/docker.mjs`, `scripts/lib/sonar-api.mjs`, `scripts/lib/config.mjs`, `scripts/lib/util.mjs`, `scripts/lib/render.mjs` (rótulo), `scripts/lib/diff.mjs`.
- Novo: `sonarqube-audit/tests/` (testes e fixtures).
- Estado local: novos volumes `sonarqube-audit-scanner-cache` e arquivo de lock em `~/.config/sonarqube-audit/`. Os projetos antigos (chave sem hash) ficam órfãos no SonarQube local, sem efeito funcional.
- Dependência de ordem: se `fix-sonarqube-report-template` ainda não tiver sido arquivado, arquivar este change depois dele (ambos tocam em `render.mjs`).
