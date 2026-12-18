# typescript-skill-core Specification

## Purpose
TBD - created by archiving change typescript-base-layer. Update Purpose after archive.
## Requirements
### Requirement: Papel de base no gatilho
O `description` do frontmatter da `typescript-standards` SHALL indicar que ela se aplica a qualquer código TypeScript e que deve ser carregada junto de qualquer skill especializada em TypeScript.

#### Scenario: Tarefa TypeScript sem framework
- **WHEN** o usuário pede para criar um módulo TypeScript puro
- **THEN** o `description` da base cobre a tarefa

### Requirement: Core sem duplicação
O `SKILL.md` SHALL conter uma única seção de escopo e camadas, uma única lista de regras centrais e uma verificação final de uma frase. Cada regra SHALL aparecer uma única vez no `SKILL.md`, e o `SKILL.md` MUST NOT ter seções de Procedure, Notes, Goal ou checklist que repitam as regras centrais.

#### Scenario: LIFT
- **WHEN** se busca "LIFT" no `SKILL.md`
- **THEN** há uma regra central que o cita e uma linha do roteador para `principles-lift.md`, e nenhuma outra explicação do princípio

### Requirement: Regras de nome de construção de objetos
As regras centrais SHALL determinar que o sufixo `Generator` é usado apenas para dados de mock e teste, e que `Factory` ou `Builder` são usados nos demais casos.

#### Scenario: Construtor de objetos de produção
- **WHEN** a tarefa cria uma função que monta objetos de domínio para uso em produção
- **THEN** o nome usa `Factory` ou `Builder`, não `Generator`

### Requirement: Roteador tarefa → arquivo
O roteador SHALL ser uma tabela em que cada linha descreve uma situação da tarefa e aponta no máximo 3 references. A primeira linha SHALL indicar que tarefas com tipos simples não precisam de nenhuma reference. Todos os links SHALL usar o caminho `references/<arquivo>.md` e apontar para arquivos existentes.

#### Scenario: Criar um enum
- **WHEN** a tarefa é criar um enum
- **THEN** o roteador aponta `references/types-enums.md`

#### Scenario: Links válidos
- **WHEN** cada link do roteador é resolvido a partir da pasta da skill
- **THEN** todos apontam para arquivos existentes

