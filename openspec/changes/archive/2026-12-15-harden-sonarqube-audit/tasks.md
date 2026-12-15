## 1. Base de testes

- [x] 1.1 Criar `sonarqube-audit/tests/` com um helper de `fetch` simulado (roteador de fixtures por método e caminho) e um helper de snapshot (`UPDATE_SNAPSHOTS=1`)
- [x] 1.2 Gravar fixtures reduzidas da API (issues/search, hotspots/search, ce/task, ce/component, project_analyses/search, measures/component, rules/show) a partir de um SonarQube real, sem dados sensíveis
- [x] 1.3 Escrever os testes do comportamento atual (diff, normalize, util, sonar-api: paginação e retry) antes de mexer no código, para servirem de base

## 2. Chave do projeto (R1)

- [x] 2.1 Implementar `projectKeyFor(root)` = nome sanitizado + `-` + sha1(realpath)[0..8] e usar no modo Docker e em `WORK_ROOT/<key>/`
- [x] 2.2 Modo servidor: resolver a chave por `SONAR_PROJECT_KEY`, depois `sonar.projectKey` de `sonar-project.properties` e, por fim, a chave derivada
- [x] 2.3 Testes de chave: mesmo nome em caminhos diferentes, symlink e leitura do `.properties`

## 3. Ciclo de vida do container (R2, R3)

- [x] 3.1 `containerState()` passa a retornar também a imagem; extrair `planContainer()` e `shouldStop()` como funções puras
- [x] 3.2 Implementar o plano `recreate` (rm -f + run com os mesmos volumes) e um `docker pull` explícito antes do `run`
- [x] 3.3 Em `audit.mjs`, parar o container só quando `shouldStop({ startedByUs, keep })` for verdadeiro
- [x] 3.4 Testes de `planContainer` e `shouldStop`

## 4. Execução exclusiva e tokens (R4)

- [x] 4.1 Lock em `~/.config/sonarqube-audit/server.lock` (`wx`, pid + startedAt + projectRoot), com espera de até 10 min, detecção de lock abandonado (pid morto ou > 6 h) e liberação no `finally`/SIGINT/SIGTERM
- [x] 4.2 Token com nome `sonarqube-audit-<pid>-<epoch>`, revogado no `finally`; no bootstrap, revogar os tokens `sonarqube-audit*` de pids que não estão mais vivos
- [x] 4.3 Testes do lock (ocupado, abandonado, liberação)

## 5. Timeouts e espera correta (R5, R7)

- [x] 5.1 Scanner com `--name sonarqube-audit-scanner-<pid>`, timeout `SCANNER_TIMEOUT_MS` (60 min) e opção `--scanner-timeout <min>`; ao estourar, `docker rm -f` no container e `AuditError` acionável
- [x] 5.2 Montar um diretório temporário do host como `sonar.working.directory` e ler `report-task.txt` quando o regex não encontrar o `ceTaskId`
- [x] 5.3 `waitForProjectIdle(projectKey, scanStartedAt)` exigindo `submittedAt >= scanStartedAt`
- [x] 5.4 Testes de espera (task antiga ignorada, task nova aceita, FAILED gera erro)

## 6. Cache do scanner e rótulo REMOVED (O1, R8)

- [x] 6.1 Volume `sonarqube-audit-scanner-cache` em `/opt/sonar-scanner/.sonar` com `SONAR_USER_HOME` explícito
- [x] 6.2 Trocar o rótulo de `REMOVED` em `diff.mjs`/`render.mjs` e atualizar `references/report-template.md`
- [x] 6.3 Testes de snapshot do render (SonarQube com diff, primeira auditoria, aproximado)

## 7. Documentação e verificação

- [x] 7.1 Atualizar `SKILL.md` (opções `--keep` e `--scanner-timeout`, lock, limpeza de projetos antigos) e criar `tests/README.md` com o smoke test manual com Docker
- [x] 7.2 Smoke test com Docker: auditar duas pastas com o mesmo nome; rodar duas auditorias em paralelo; trocar `SONAR_IMAGE` e confirmar a recriação; confirmar que a segunda execução não baixa plugins de novo
- [x] 7.3 `node --test sonarqube-audit/tests/` passando e `openspec validate harden-sonarqube-audit --strict`
