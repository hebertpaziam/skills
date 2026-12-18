# commit-message-rules Specification

## Purpose
TBD - created by archiving change enhance-git-commit-skill. Update Purpose after archive.
## Requirements
### Requirement: Precedência da configuração do repositório
Quando o repositório tiver configuração de commit legível, a skill SHALL aplicar as regras dela (`type-enum`, `scope-enum`, `header-max-length`, `subject-case`) no lugar das regras padrão correspondentes. Regras não definidas pela configuração SHALL seguir o padrão da skill.

#### Scenario: Limite do repositório
- **WHEN** a configuração commitlint define `header-max-length` igual a 100
- **THEN** a validação aceita cabeçalhos de até 100 caracteres

#### Scenario: Scope fora da lista
- **WHEN** a configuração define `scope-enum` e o scope inferido não está na lista
- **THEN** a skill escolhe um scope da lista ou omite o scope

### Requirement: Validação antes do commit
Toda mensagem SHALL ser validada antes do `git commit`. Com as regras padrão, a mensagem SHALL ter: formato `type(scope)!: subject` com scope e `!` opcionais; tipo entre `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`; cabeçalho com no máximo 72 caracteres; subject iniciando em minúscula, no imperativo e sem ponto final; linha em branco entre o cabeçalho e o body. Mensagens inválidas SHALL ser corrigidas e revalidadas antes do commit.

#### Scenario: Tipo inválido
- **WHEN** a mensagem gerada começa com `doc:`
- **THEN** a skill corrige para `docs:` antes de executar o commit

#### Scenario: Assunto longo
- **WHEN** o cabeçalho gerado tem 120 caracteres
- **THEN** a skill encurta o subject para no máximo 72 caracteres e move os detalhes para o body

#### Scenario: Sem tipo
- **WHEN** a mensagem gerada é `Add TypeScript rule references`
- **THEN** a skill a reescreve com um tipo válido, por exemplo `feat: add typescript rule references`

### Requirement: Coerência de breaking change
Se o cabeçalho tiver `!`, a mensagem SHALL ter o footer `BREAKING CHANGE: <descrição>`, e se tiver o footer o cabeçalho SHALL ter `!`. Quando faltar a descrição do impacto, a skill SHALL perguntar ao usuário. Um `!` acrescentado pela skill SHALL aparecer como ajuste no plano.

#### Scenario: Footer sem exclamação
- **WHEN** a mensagem tem o footer `BREAKING CHANGE:` e o cabeçalho não tem `!`
- **THEN** a skill acrescenta `!` ao cabeçalho e mostra esse ajuste no plano

### Requirement: Idioma da mensagem
A skill SHALL escrever a mensagem no idioma predominante dos commits recentes do repositório e SHALL usar inglês quando não houver histórico.

#### Scenario: Repositório novo
- **WHEN** o repositório não tem commits
- **THEN** a mensagem é escrita em inglês

