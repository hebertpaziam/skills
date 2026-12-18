# skill-layering-contract Specification

## Purpose
TBD - created by archiving change typescript-base-layer. Update Purpose after archive.
## Requirements
### Requirement: Base sem conhecimento das camadas de cima
A `typescript-standards` MUST NOT mencionar nenhum framework ou skill especializada pelo nome, e MUST NOT conter regras sobre quando deixar de ser carregada em favor de outra skill.

#### Scenario: Busca por framework
- **WHEN** se busca "Angular", "React", "Vue" ou "Node" no `SKILL.md` e nas references da `typescript-standards`
- **THEN** não há nenhuma ocorrência que trate de composição ou precedência com esses frameworks

### Requirement: Declaração de extensão nas skills especializadas
Toda skill especializada em TypeScript SHALL abrir o corpo do `SKILL.md` com uma declaração de que estende a `typescript-standards`, que a base deve ser carregada primeiro e que a skill especializada não repete regras da base.

#### Scenario: Nova skill de framework
- **WHEN** uma nova skill especializada (por exemplo, para React) é criada
- **THEN** a primeira seção do corpo é a declaração de extensão, sem tabelas de quando carregar ou não a base

### Requirement: Regras não sobrescrevíveis
A base SHALL listar as áreas que pertencem a ela: tipagem, contratos, imports, princípios de design, erros e async, e nomes de `Generator`/`Factory`/`Builder`. Uma skill especializada MUST NOT redefinir nem copiar regras dessas áreas, e SHALL poder apenas aplicá-las a recursos do seu framework.

#### Scenario: Skill especializada aplica LIFT
- **WHEN** uma skill especializada precisa que LIFT valha para seus recursos (por exemplo, components)
- **THEN** ela o faz com uma linha que referencia a regra da base, sem reexplicar o princípio

### Requirement: Pontos de extensão e precedência genérica
A base SHALL listar os pontos de extensão (organização e nomes dos recursos do framework, DI, estado e reatividade, ferramentas de teste do framework, estrutura de pastas do framework) e SHALL definir a precedência: dentro de um ponto de extensão vale a skill especializada; fora dele, vale a base.

#### Scenario: Conflito sobre DI
- **WHEN** a base sugere composição por parâmetros e a skill especializada exige o mecanismo de DI do framework
- **THEN** vale a regra da skill especializada, porque DI é ponto de extensão

#### Scenario: Conflito sobre tipagem
- **WHEN** uma skill especializada sugere `any` num exemplo
- **THEN** vale a regra da base (nunca `any`), porque tipagem não é ponto de extensão

