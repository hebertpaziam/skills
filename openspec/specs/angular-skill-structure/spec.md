# angular-skill-structure Specification

## Purpose
TBD - created by archiving change angular-extends-typescript. Update Purpose after archive.
## Requirements
### Requirement: Abertura como extensão da base
O `SKILL.md` da angular-standards SHALL abrir o corpo com a declaração de extensão da `typescript-standards` e MUST NOT conter regras sobre quando carregar ou não a `typescript-standards`.

#### Scenario: Tarefa de componente
- **WHEN** o modelo carrega a angular-standards para criar um componente
- **THEN** a primeira instrução que ele lê é carregar a `typescript-standards`, sem exceções por tipo de tarefa

### Requirement: Sem cópias de regras da base
A angular-standards MUST NOT reexplicar regras da base: LIFT, generator faker, nomes `Generator`/`Factory`/`Builder`, KISS/YAGNI. Quando uma regra da base precisar valer para recursos do Angular, a skill SHALL aplicá-la com uma linha que cita a base.

#### Scenario: Busca por faker
- **WHEN** se busca "faker" no `SKILL.md` da angular-standards
- **THEN** não há a regra de generator; menções a faker só aparecem em references de teste, no contexto de uso em testes

### Requirement: Core sem duplicação e roteador em tabela
O `SKILL.md` SHALL ter as core rules do Angular uma única vez, um roteador em tabela tarefa → arquivo com no máximo 3 references por linha e links `references/<arquivo>.md`, e uma verificação final de uma frase. Cada reference SHALL ser citada uma única vez no `SKILL.md`.

#### Scenario: Estilos
- **WHEN** se busca `component-styles.md` no `SKILL.md`
- **THEN** há exatamente uma ocorrência, na linha do roteador sobre estilos

### Requirement: Validação pelos scripts do projeto
A skill SHALL instruir a validar alterações com os scripts configurados no projeto (lint, typecheck/build, testes) e MUST NOT instruir a rodar comandos que o projeto não expõe.

#### Scenario: Projeto sem script de build
- **WHEN** o `package.json` não tem script de build, mas tem `lint` e `test`
- **THEN** a validação usa `lint` e `test`, e não `ng build`

### Requirement: Níveis das references
As references SHALL ser integrais para APIs novas e convenções da casa, e SHALL ser deltas (regras da casa, armadilhas e link para angular.dev) para temas estáveis do Angular, agrupadas por assunto. A skill MUST NOT conter references específicas de um único projeto.

#### Scenario: Rotas
- **WHEN** a tarefa é criar uma rota com guard
- **THEN** o roteador aponta uma única reference de rotas, com as regras da casa e o link para a documentação oficial

### Requirement: Catálogo de utilitários do projeto
Antes de criar uma classe CSS ou usar estilo inline, a skill SHALL instruir a procurar e reutilizar o catálogo de utilitários do próprio projeto.

#### Scenario: Projeto com utilitários
- **WHEN** o projeto tem classes `u-` numa pasta de objects/utilities e a tarefa precisa centralizar um texto
- **THEN** o modelo procura a classe existente no projeto antes de criar uma nova

### Requirement: Conteúdo portável marcado
References e regras úteis para outros frameworks web (estilos/BEM, testes, acessibilidade) SHALL ter uma marca de portabilidade, sem mudança de conteúdo.

#### Scenario: Futura skill React
- **WHEN** a skill de React for criada
- **THEN** as references marcadas indicam o que extrair para uma skill web compartilhada

