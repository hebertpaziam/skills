# commit-workflow Specification

## Purpose
TBD - created by archiving change enhance-git-commit-skill. Update Purpose after archive.
## Requirements
### Requirement: Pipeline em fases terminando no commit
A skill SHALL executar as fases na ordem Contexto, Preflight, Plano e Commit, e SHALL terminar após o último `git commit`, sem executar `git push` nem abrir pull request.

#### Scenario: Fluxo completo
- **WHEN** o usuário pede um commit com alterações pendentes
- **THEN** a skill coleta o contexto, roda o preflight, apresenta o plano, executa os commits confirmados e encerra mostrando os hashes e as mensagens criadas

#### Scenario: Nada a commitar
- **WHEN** não há alterações staged nem no working tree
- **THEN** a skill informa que não há nada a commitar e não executa nenhuma fase seguinte

### Requirement: Conjunto de alterações candidatas
A skill SHALL considerar como candidatas apenas as alterações staged quando houver alguma no stage. Quando nada estiver staged, as candidatas SHALL ser todas as alterações rastreadas mais os arquivos não rastreados não ignorados pelo `.gitignore`, e os arquivos não rastreados SHALL aparecer pelo nome no plano.

#### Scenario: Stage parcial
- **WHEN** o usuário deixou `a.js` no stage e `b.js` alterado fora dele
- **THEN** o plano considera apenas `a.js`

#### Scenario: Arquivo novo sem stage
- **WHEN** nada está staged e existe o arquivo não rastreado `src/new.js`
- **THEN** `src/new.js` faz parte das candidatas e aparece no plano

### Requirement: Coleta de contexto do repositório
Na fase de Contexto a skill SHALL ler a configuração de commit do repositório (`commitlint.config.*`, `.commitlintrc*`, `package.json#commitlint`, `.czrc`), SHALL levantar os scopes e o idioma usados nos commits recentes do `git log`, SHALL extrair uma referência de issue do nome da branch quando houver e SHALL detectar se o projeto usa OpenSpec pela existência de `openspec/`.

#### Scenario: Scope já usado no histórico
- **WHEN** o `git log` contém commits com scope `sonarqube-audit` e o diff altera arquivos em `sonarqube-audit/`
- **THEN** a mensagem proposta usa o scope `sonarqube-audit`, e não uma variação nova como `audit`

#### Scenario: Branch com id de issue
- **WHEN** a branch atual é `feat/ABC-123-login`
- **THEN** a mensagem proposta inclui o footer `Refs: ABC-123`

### Requirement: Divisão apenas para assuntos misturados
A skill SHALL propor um único commit por padrão e SHALL propor vários commits somente quando o diff contiver grupos de mudanças sem relação entre si. Testes que acompanham o código testado SHALL ficar no mesmo commit desse código. Em caso de dúvida a skill SHALL manter um único commit.

#### Scenario: Diff coeso
- **WHEN** o diff altera um módulo e os testes desse módulo
- **THEN** o plano contém um único commit

#### Scenario: Diff misturado
- **WHEN** o diff contém uma correção em `sonarqube-audit/` e uma atualização de documentação sem relação em `angular-standards/`
- **THEN** o plano propõe dois commits, cada um com seus arquivos e sua mensagem

### Requirement: Confirmação do plano
Antes de executar qualquer `git commit`, a skill SHALL apresentar o plano com os commits, os arquivos de cada commit, as mensagens propostas, os avisos do preflight e as perguntas pendentes, e SHALL aguardar a confirmação do usuário. O usuário SHALL poder confirmar, ajustar ou optar por um commit único.

#### Scenario: Usuário pede commit único
- **WHEN** o plano propõe três commits e o usuário escolhe commit único
- **THEN** a skill gera uma única mensagem cobrindo todas as alterações e executa um único commit

### Requirement: Sobrescritas fornecidas pelo usuário
A skill SHALL aceitar tipo, scope ou descrição fornecidos na invocação e SHALL usá-los no lugar dos valores inferidos. Quando uma sobrescrita falhar na validação, a skill SHALL reescrevê-la preservando o sentido, MUST NOT trocá-la pelo valor inferido e SHALL listar no plano o que foi ajustado.

#### Scenario: Tipo informado
- **WHEN** o usuário invoca a skill pedindo tipo `refactor`
- **THEN** a mensagem proposta usa o tipo `refactor`, independentemente do que a análise do diff sugeriria

#### Scenario: Sobrescrita inválida
- **WHEN** o usuário passa o tipo `doc` e uma descrição de 130 caracteres terminada em ponto
- **THEN** o plano mostra `docs:` com o assunto encurtado, o restante no body, e uma linha "Adjusted" descrevendo os ajustes

### Requirement: Segurança das operações git
A skill MUST NOT alterar a configuração do git, MUST NOT usar `--no-verify`, `--force` ou `reset --hard` sem pedido explícito, e MUST NOT fazer amend de commits já enviados ao remoto. Quando um hook rejeitar o commit, a skill SHALL corrigir o problema e tentar um novo commit.

#### Scenario: Hook rejeita a mensagem
- **WHEN** o hook `commit-msg` do repositório rejeita a mensagem
- **THEN** a skill ajusta a mensagem conforme o erro do hook e executa `git commit` de novo, sem `--no-verify`

