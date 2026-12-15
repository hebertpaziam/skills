## Context

O modo Docker é o caminho principal da skill: um único container `sonarqube-audit-server`, volumes nomeados, credenciais de admin em `~/.config/sonarqube-audit/credentials.json`, scanner efêmero (`docker run --rm`) na rede `sonarqube-audit-net`. A chave do projeto é `sanitizeKey(basename(projectRoot))`. O diff usa o histórico do próprio Sonar (análise anterior à mais recente). Não existe nenhum teste.

Defeitos confirmados no código:
- `ensureServer()` devolve `startedByUs`, mas `audit.mjs` chama `stopServer()` sempre no `finally`.
- `containerState()` não lê a imagem do container.
- O bootstrap revoga e regenera o token fixo `sonarqube-audit` a cada execução.
- `runScanner()` usa `spawnSync` sem timeout.
- `waitForProjectIdle()` aceita qualquer `current.status === SUCCESS`.

## Goals / Non-Goals

**Goals:**
- Nenhum resultado silenciosamente errado por colisão de projeto, concorrência ou espera pela análise errada.
- Nenhuma ação sobre recursos que a execução não criou.
- Atualizar a versão da imagem funcionar só com a edição de `config.mjs`.
- Ter uma suíte de testes que proteja os changes seguintes.

**Non-Goals:**
- Teste automatizado do Docker real (fica como smoke test manual).
- Migrar o histórico dos projetos com chave antiga.
- Mudar o que é analisado (isso é escopo de `complete-sonarqube-analysis`).

## Decisions

### D1. Chave do projeto = nome + hash do caminho real
`projectKey = sanitizeKey(basename) + "-" + sha1(fs.realpathSync(projectRoot)).slice(0, 8)`. O nome exibido no Sonar continua sendo o nome da pasta, e `WORK_ROOT/<projectKey>/` também passa a ser único. Usar `realpath` evita que um symlink e o caminho real gerem chaves diferentes.
No modo servidor, a ordem é `SONAR_PROJECT_KEY`, depois `sonar.projectKey` lido de `sonar-project.properties` na raiz do projeto e, por fim, a chave derivada. Num servidor compartilhado a chave costuma vir do CI, e o hash não a encontraria.
*Alternativa descartada:* só o hash. A chave fica ilegível na UI do Sonar quando alguém usa `--keep` para inspecionar.

### D2. Decisões de ciclo de vida como funções puras
Extrair `planContainer({ state, image, portFree })`, que retorna `"reuse" | "start" | "recreate" | "create"`, e `shouldStop({ startedByUs, keep })`. A parte de I/O (`docker ...`) fica fina e as decisões passam a ser testáveis sem Docker. `containerState()` passa a ler também `{{.Config.Image}}`.
Quando a imagem difere de `SONAR_IMAGE`, o plano é `recreate`: `docker rm -f` e `docker run` com os mesmos volumes. O SonarQube migra o banco (`DB_MIGRATION_NEEDED`, já tratado). Um downgrade não é suportado pelo Sonar: se o container recriado sair antes de ficar `UP`, a mensagem de erro sugere limpar os volumes.

### D3. Execução exclusiva com lock de arquivo
`~/.config/sonarqube-audit/server.lock` é criado com `fs.openSync(path, "wx")` e contém `{ pid, startedAt, projectRoot }`. Se o arquivo já existir e o pid estiver vivo (`process.kill(pid, 0)`), a execução espera até 10 min, verificando a cada 5 s, e depois aborta com uma mensagem clara. Se o pid estiver morto, o lock é removido e recriado. O lock é liberado no `finally` e nos sinais `SIGINT` e `SIGTERM`. Ele só se aplica ao modo Docker, que é o único que tem servidor compartilhado local.
Token: nome `sonarqube-audit-<pid>-<epoch>`, revogado no `finally`. No bootstrap, `api/user_tokens/search` lista os tokens com o prefixo `sonarqube-audit` e revoga os de execuções mortas, o que cobre o caso de um crash.
*Alternativa descartada:* só o token único, sem lock. Duas execuções ainda poderiam brigar pelo `start`/`stop` do container.

### D4. Timeouts e espera correta
- O scanner roda com `--name sonarqube-audit-scanner-<pid>` e `spawnSync(..., { timeout: SCANNER_TIMEOUT_MS })`, com 60 min por padrão (a prioridade é completude, não velocidade). Ao estourar, a skill roda `docker rm -f` nesse container e lança um `AuditError` com a dica de aumentar o limite via `--scanner-timeout <min>`.
- `ensureServer` continua com `STARTUP_TIMEOUT_MS`. O `docker pull` da primeira execução fica separado e sem timeout: primeiro `docker pull` explícito, com log, e só depois `docker run`.
- Espera da task: a skill extrai o `ceTaskId` da saída do scanner (como hoje) e, se não encontrar, tenta ler `/tmp/.scannerwork/report-task.txt`, montado num diretório temporário do host. Só se os dois falharem ela cai em `waitForProjectIdle(projectKey, scanStartedAt)`, que exige `current.submittedAt >= scanStartedAt`.

### D5. Rótulo de REMOVED
Em `diff.mjs` e `render.mjs`, o rótulo passa a ser "➖ N/A (removida pelo SonarQube: arquivo removido/excluído ou regra desativada)". A contagem não muda.

### D6. Cache do scanner
Volume `sonarqube-audit-scanner-cache` montado em `/opt/sonar-scanner/.sonar`, com `-e SONAR_USER_HOME=/opt/sonar-scanner/.sonar` explícito para não depender do padrão da imagem. Como esse volume não guarda resultado de análise, não há risco de dado velho; se o cache corromper, basta `docker volume rm`.

### D7. Suíte de testes
- Local: `sonarqube-audit/tests/`. Comando: `node --test sonarqube-audit/tests/`. Sem `package.json` e sem dependências.
- Fixtures em `tests/fixtures/api/*.json`, com respostas reais e reduzidas de `issues/search`, `hotspots/search`, `ce/task`, `ce/component`, `project_analyses/search`, `measures/component` e `rules/show`.
- O `fetch` é simulado substituindo `globalThis.fetch` por um roteador de fixtures, sem alterar o código de produção.
- Cobertura mínima:
  - `diff`: primeira auditoria, persiste/nova/corrigida/REMOVED e modo aproximado.
  - `sonar-api`: paginação, particionamento acima de 10k (com fixture sintética), retry de rede e `waitForTask`/`waitForProjectIdle` com `submittedAt`.
  - `normalize`: campos obrigatórios e `null` quando faltam.
  - `render`: snapshot dos três cenários. O snapshot é atualizado com `UPDATE_SNAPSHOTS=1`.
  - `util`: `effortToMinutes`, `formatMinutes`, `sanitizeKey` e a chave com hash.
  - `docker`: `planContainer` e `shouldStop`.
- O smoke test manual com Docker real fica documentado em `tests/README.md`.

## Risks / Trade-offs

- [Perda única do histórico por causa da nova chave] → Aceita pelo usuário. O relatório mostra "Primeira auditoria" uma vez.
- [Projetos antigos órfãos no SonarQube local ocupam espaço] → Documentar a limpeza manual (UI ou `api/projects/delete`). Uma limpeza automática ficou fora do escopo.
- [Lock abandonado em sistema que reaproveita pid] → O lock também guarda `startedAt`; um lock com mais de 6 h é considerado abandonado.
- [Snapshot de render frágil a mudanças intencionais] → O `UPDATE_SNAPSHOTS=1` deixa a atualização explícita e revisável no diff.
- [Recriar o container numa troca de imagem leva mais tempo na primeira execução] → Acontece uma vez por atualização de versão e é registrado no log.
