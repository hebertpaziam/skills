# commit-preflight Specification

## Purpose
TBD - created by archiving change enhance-git-commit-skill. Update Purpose after archive.
## Requirements
### Requirement: Checagens sobre as linhas adicionadas
As checagens de conteúdo do preflight SHALL considerar apenas as linhas adicionadas no diff que será commitado, e não o conteúdo pré-existente do repositório.

#### Scenario: Debug antigo
- **WHEN** um arquivo alterado já continha `console.log` antes da alteração e o diff não adiciona nenhum
- **THEN** o preflight não gera aviso de debug para esse arquivo

### Requirement: Exclusão por segredos
Quando um arquivo candidato tiver nome típico de segredo (`.env*` exceto modelos como `.env.example`, `*.pem`, `*.key`, `id_rsa*`, `credentials.json`) ou quando as linhas adicionadas contiverem padrões de credencial (chave privada PEM, chave AWS `AKIA…`, token GitHub `ghp_…`/`github_pat_…`, token Slack `xox…`), a skill SHALL retirar o arquivo do conjunto de candidatas (tirando-o do stage se estiver staged), mostrar o achado e prosseguir com os demais arquivos. O arquivo SHALL voltar ao plano somente com liberação explícita do usuário.

#### Scenario: Arquivo .env não rastreado
- **WHEN** nada está staged e existe o arquivo não rastreado `.env`
- **THEN** a skill exclui `.env` das candidatas, informa o motivo e segue com os outros arquivos

#### Scenario: Arquivo .env no stage
- **WHEN** `.env` está staged
- **THEN** a skill o tira do stage e não o inclui no plano sem liberação explícita

#### Scenario: Falso positivo liberado
- **WHEN** o usuário confirma que `fixtures/fake.pem` é um arquivo de teste
- **THEN** a skill inclui o arquivo no plano

### Requirement: Leitura mascarada de segredos
A skill MUST NOT imprimir o conteúdo de um arquivo suspeito de conter segredo, nem para uso interno. A inspeção SHALL ser feita só por buscas de padrão que retornem a linha e o valor mascarado.

#### Scenario: Chave AWS no .env
- **WHEN** `.env` contém uma chave `AKIA…`
- **THEN** a skill mostra o arquivo, a linha e o valor mascarado, sem nunca exibir a chave completa

### Requirement: Encerramento por marcadores de conflito
A skill SHALL encerrar a execução antes do plano quando as linhas adicionadas contiverem marcadores de conflito (`<<<<<<<`, `=======` entre marcadores, `>>>>>>>`). Ao encerrar, SHALL listar todos os achados do preflight de uma vez (conflitos, exclusões e avisos), SHALL pedir que o usuário resolva o conflito e rode a skill de novo, e MUST NOT editar arquivos nem criar commits.

#### Scenario: Merge não resolvido
- **WHEN** um arquivo candidato contém `<<<<<<< HEAD`
- **THEN** a skill não apresenta plano e lista o arquivo e a linha do marcador

#### Scenario: Conflito e segredo juntos
- **WHEN** há um marcador de conflito em `login.js` e um `.env` não rastreado
- **THEN** a skill encerra sem plano e reporta os dois achados na mesma resposta

### Requirement: Avisos não bloqueantes
A skill SHALL incluir no plano, como avisos, instruções de debug adicionadas (`console.log`, `debugger`, `print(`, `fmt.Println`), arquivos novos binários e arquivos maiores que 1 MB, sem bloquear o commit.

#### Scenario: Arquivo grande
- **WHEN** o diff adiciona um arquivo de 5 MB
- **THEN** o plano mostra um aviso com o nome e o tamanho do arquivo e o commit pode ser confirmado normalmente

### Requirement: Aviso de branch principal
Quando a branch atual for `main` ou `master` e a execução não tiver sido encerrada pelo preflight, a skill SHALL avisar no plano e SHALL oferecer a criação de uma branch com nome derivado do plano, sem bloquear o commit na branch atual.

#### Scenario: Usuário aceita nova branch
- **WHEN** o commit seria feito em `main` e o usuário aceita a oferta
- **THEN** a skill cria e troca para a nova branch antes de executar os commits

#### Scenario: Usuário recusa
- **WHEN** o commit seria feito em `main` e o usuário recusa a oferta
- **THEN** a skill executa os commits em `main`

