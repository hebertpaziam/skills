# typescript-reference-format Specification

## Purpose
TBD - created by archiving change typescript-practices-refresh. Update Purpose after archive.
## Requirements
### Requirement: Estrutura de reference
Toda reference da `typescript-standards` SHALL ter as seções `Rules` e `Do / Don't`, e MAY ter `Check` apenas com itens que não repetem `Rules`. References MUST NOT ter a seção `When to Use`.

#### Scenario: Reference de enums
- **WHEN** se abre `types-enums.md`
- **THEN** há `Rules`, um par ❌/✅ em TypeScript e nenhuma seção `When to Use`

### Requirement: Exemplos nas convenções da casa
Os exemplos `Do / Don't` SHALL seguir as regras da casa (prefixo `I`, aliases de path, enum com mapa de labels, sem `any`) e MUST NOT usar APIs de framework.

#### Scenario: Exemplo com interface
- **WHEN** um exemplo declara uma interface
- **THEN** o nome começa com `I`

### Requirement: Tamanho por arquivo
Nenhuma reference SHALL passar de ~400 palavras; acima disso, SHALL ser dividida por subtema.

#### Scenario: Fusão de patterns
- **WHEN** `patterns-catalog.md` resultante da fusão passa de 400 palavras
- **THEN** ele é dividido e o roteador aponta os arquivos resultantes

