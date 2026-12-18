# commit-openspec-integration Specification

## Purpose
TBD - created by archiving change enhance-git-commit-skill. Update Purpose after archive.
## Requirements
### Requirement: Carregamento condicional
A skill SHALL carregar as instruções de integração com o OpenSpec somente quando o diretório `openspec/` existir na raiz do repositório.

#### Scenario: Repositório sem OpenSpec
- **WHEN** o repositório não tem `openspec/`
- **THEN** a skill não carrega a referência de integração nem executa comandos `openspec`

### Requirement: Ligação do diff às changes ativas
A skill SHALL listar as changes ativas e, para cada change relacionada ao diff (arquivos em `openspec/changes/<name>/` ou código descrito no escopo da proposal), SHALL usar a change como contexto da mensagem e SHALL acrescentar o footer `OpenSpec: <name>` ao commit correspondente.

#### Scenario: Implementação de uma change
- **WHEN** existe a change ativa `enhance-git-commit-skill` e o diff altera `git-commit/SKILL.md`
- **THEN** o commit proposto inclui o footer `OpenSpec: enhance-git-commit-skill`

### Requirement: Aviso de tasks pendentes
Para cada change relacionada com tasks não concluídas (`- [ ]` em `tasks.md`), a skill SHALL mostrar no plano a contagem de tasks concluídas e pendentes e MUST NOT oferecer o archive dessa change.

#### Scenario: Change incompleta
- **WHEN** a change relacionada tem 5 de 8 tasks concluídas
- **THEN** o plano mostra "5/8 tasks concluídas" e não pergunta sobre archive

### Requirement: Archive com confirmação
Para cada change relacionada com todas as tasks concluídas, a skill SHALL perguntar no plano se o usuário quer arquivá-la, descrevendo o que o archive faz (mover a change para `openspec/changes/archive/` e aplicar as delta specs às capabilities listadas), e MUST NOT arquivar sem resposta afirmativa.

#### Scenario: Usuário recusa o archive
- **WHEN** a change está completa e o usuário responde que não quer arquivar
- **THEN** a skill executa apenas os commits de implementação e a change permanece ativa

### Requirement: Archive em commit próprio
Quando o archive for confirmado, a skill SHALL executá-lo depois dos commits de implementação e SHALL commitar o resultado (pasta arquivada e specs atualizadas) num commit separado com a mensagem `docs(openspec): archive <name>`. O archive MUST NOT ser incluído num commit de implementação. Se o archive falhar, a skill SHALL mostrar o erro e MUST NOT criar o commit de archive.

#### Scenario: Archive confirmado
- **WHEN** o usuário confirma o archive da change `enhance-git-commit-skill`
- **THEN** o último commit criado é `docs(openspec): archive enhance-git-commit-skill` e contém apenas arquivos sob `openspec/`

#### Scenario: Diff com changes já arquivadas e implementação
- **WHEN** o diff contém pastas movidas para `openspec/changes/archive/` junto com código de implementação
- **THEN** o plano separa a implementação e o archive em commits distintos

### Requirement: Mecanismo de archive agnóstico de agente
Para arquivar, a skill SHALL delegar a uma skill de archive do OpenSpec quando o agente tiver uma disponível, repassando ao usuário as perguntas dessa skill, e o commit de archive SHALL ser feito pela própria git-commit. Caso contrário, SHALL executar `openspec archive <name>` sem `-y` e sem `--no-validate`; o "sim" dado no plano SHALL ser usado como resposta ao prompt de atualização de specs do CLI, inclusive por stdin quando o shell não for interativo. Qualquer outro prompt não coberto pelo plano SHALL ser levado ao usuário. Avisos emitidos pelo CLI SHALL aparecer no resumo final.

#### Scenario: Agente sem skill de archive
- **WHEN** o agente não tem skill de archive do OpenSpec e o usuário disse sim no plano
- **THEN** a skill executa `openspec archive <name>` sem `-y` e responde "y" ao prompt "Proceed with spec updates?"

### Requirement: Stage restrito ao resultado do archive
O commit de archive SHALL conter apenas o que o archive produziu: a remoção de `openspec/changes/<name>/`, a pasta `openspec/changes/archive/<date>-<name>/` e as specs das capabilities da change. Outras alterações pendentes em `openspec/` MUST NOT entrar nesse commit.

#### Scenario: Outra change com edições pendentes
- **WHEN** existe uma edição não commitada em `openspec/changes/outra-change/proposal.md` no momento do archive
- **THEN** o commit `docs(openspec): archive <name>` não inclui esse arquivo

