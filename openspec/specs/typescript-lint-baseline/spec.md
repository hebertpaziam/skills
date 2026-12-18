# typescript-lint-baseline Specification

## Purpose
TBD - created by archiving change typescript-base-layer. Update Purpose after archive.
## Requirements
### Requirement: Regras mecânicas delegadas ao lint
As regras que o ESLint garante (sem `any`, prefixo `I` em interfaces, sem imports `../../` ou mais profundos, `import type`, sem promises soltas, switch exaustivo, sem non-null assertion) SHALL aparecer no core como um único item que manda escrever o código de acordo com o lint. Regras de formatação (aspas, ponto e vírgula) MUST NOT aparecer na skill.

#### Scenario: Formatação
- **WHEN** se busca "single quotes" ou "semicolons" na `typescript-standards`
- **THEN** só há menção na reference de tooling, como configuração do Prettier

### Requirement: Configuração de referência
A reference `tooling-eslint-prettier.md` SHALL conter uma configuração ESLint (flat config com typescript-eslint) e uma configuração Prettier que garantem cada regra listada no item de lint do core, indicando a regra ESLint correspondente a cada uma.

#### Scenario: Prefixo I
- **WHEN** se procura como o prefixo `I` é garantido
- **THEN** a reference mostra a configuração de `@typescript-eslint/naming-convention` para interfaces

### Requirement: Carregamento só para tooling
O roteador SHALL apontar `tooling-eslint-prettier.md` apenas para tarefas de configuração ou revisão do tooling do projeto, e a skill SHALL seguir o lint já configurado no projeto quando ele divergir da referência.

#### Scenario: Escrever um service
- **WHEN** a tarefa é escrever código de negócio num projeto já configurado
- **THEN** a reference de tooling não é carregada

