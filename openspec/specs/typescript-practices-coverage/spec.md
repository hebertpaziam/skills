# typescript-practices-coverage Specification

## Purpose
TBD - created by archiving change typescript-practices-refresh. Update Purpose after archive.
## Requirements
### Requirement: Strictness e asserções
A base SHALL ter uma reference que define as flags de tsconfig esperadas (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `useUnknownInCatchVariables`), restringe asserções `as` a valores já validados em runtime, proíbe non-null assertion `!` e orienta o uso de `satisfies` e `as const`.

#### Scenario: Mapa de labels
- **WHEN** o modelo cria um mapa de labels para um enum
- **THEN** usa `satisfies Record<…>` ou um tipo `Record<…>` explícito, sem asserção `as`

### Requirement: Async e promises
A base SHALL ter uma reference de código assíncrono que exige que toda promise seja aguardada, retornada ou marcada com `void`, que tipa `catch` como `unknown` com narrowing, que orienta resultados tipados, `Promise.all` só para tarefas independentes e `AbortSignal` em operações canceláveis.

#### Scenario: Erro em catch
- **WHEN** o modelo escreve um `try/catch` em função async
- **THEN** o erro é `unknown` e é estreitado antes do uso

### Requirement: Práticas acrescentadas às references existentes
A base SHALL cobrir: checagem exaustiva com `never` em `types-unions-vs-class-hierarchies.md`; `import type` em `architecture-modules-and-files.md`; branded types e a política `undefined` para ausência e `null` só por contrato externo em `types-domain-modeling.md`; objeto de opções acima de 3 parâmetros ou com opcionais e ausência de parâmetros booleanos que mudam o comportamento em `architecture-api-design.md`.

#### Scenario: Switch sobre union
- **WHEN** o modelo escreve um `switch` sobre uma union discriminada
- **THEN** o `default` atribui o valor a uma variável `never`

#### Scenario: IDs de entidades
- **WHEN** o modelo modela `UserId` e `OrderId`
- **THEN** usa branded types e os dois não são atribuíveis entre si

### Requirement: Generators e arquivos de contrato
`types-interface-generators.md` SHALL determinar que apenas o generator raiz cria ou recebe o seed e chama `faker.seed()`, que generators filhos nunca fazem seed, e que toda interface, inclusive interfaces de saída ou derivadas, tem generator. As references de contratos SHALL definir os nomes de arquivo `<nome>.interface.ts`, `<nome>.enum.ts` e `<nome>.generator.ts` em kebab-case, com o generator ao lado da interface, ou espelhado na árvore de generators quando o projeto tiver uma.

#### Scenario: Pedido com itens
- **WHEN** o modelo cria `generateOrder`, que usa `generateOrderLineItem` para cada item
- **THEN** só `generateOrder` chama `faker.seed()`, e os itens gerados não se repetem

#### Scenario: Projeto sem árvore de generators
- **WHEN** o projeto não tem uma pasta própria de generators e o modelo cria `order.interface.ts`
- **THEN** o generator é criado como `order.generator.ts` na mesma pasta

#### Scenario: Interface derivada
- **WHEN** o modelo cria `IOrderSummary` como tipo de retorno de uma função de cálculo
- **THEN** também cria `order-summary.generator.ts`

### Requirement: Roteador atualizado
O roteador da base SHALL apontar os nomes finais das references, incluindo uma linha para código assíncrono e uma para asserções, `satisfies` e tsconfig.

#### Scenario: Função async
- **WHEN** a tarefa é escrever uma função assíncrona
- **THEN** o roteador aponta `references/async-and-promises.md`

