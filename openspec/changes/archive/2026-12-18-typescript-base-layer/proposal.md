## Why

A `typescript-standards` deve ser a camada base de toda skill que usa TypeScript (Angular hoje; React, Vue e Node.js no futuro), mas hoje ela não está escrita como base:

- O `SKILL.md` (1.276 palavras, sempre carregado) tem o tamanho de mais de um terço de todas as 30 references somadas. A maior parte é repetição: LIFT aparece 5 vezes, a relação com o Angular 3 vezes, e o Quality Checklist repete as Main Rules quase linha a linha.
- A camada base cita o Angular pelo nome e diz quando *não* deve ser carregada para tarefas que o Angular cobre. A relação está invertida: a base não deveria conhecer as camadas de cima.
- O roteador lista 30 títulos sem dizer qual tarefa pede qual arquivo, e os links apontam para caminhos inexistentes (`[references/x.md](x.md)`).
- Regras mecânicas (aspas, ponto e vírgula, `any`, imports profundos, prefixo `I`) são descritas em texto, embora todos os projetos usem ESLint e Prettier, que as garantiriam de forma determinística.

Como a base será carregada em todo contexto TypeScript, o core dela é uma taxa fixa paga por todas as skills especializadas. Isso torna a economia de tokens aqui prioritária.

## What Changes

- **BREAKING (composição)**: a `typescript-standards` passa a ser a camada base. Toda skill especializada em TypeScript declara que a estende e a carrega primeiro. A base deixa de mencionar qualquer framework.
- Contrato de extensão explícito: regras que nenhuma skill especializada sobrescreve (tipagem, contratos, imports, princípios, erros e async) e pontos de extensão que pertencem à skill especializada (organização e nomes dos recursos do framework, DI e estado/reatividade, ferramentas de teste, estrutura de pastas do framework).
- `SKILL.md` reescrito como core mínimo: escopo e precedência numa seção só, regras centrais sem duplicação, roteador em tabela tarefa → arquivo (no máximo 3 arquivos por tarefa, com a linha "nenhum arquivo" para o caso comum) e verificação final contra as regras centrais, sem checklist duplicado.
- Regras de nome que hoje estão na angular-standards e são de TypeScript passam para o core: `Generator` só para dados de mock/teste; `Factory`/`Builder` nos outros casos.
- Regras garantidas pelo lint viram uma linha no core ("escreva o código já de acordo com o lint"). Aspas e ponto e vírgula saem da skill (são do Prettier).
- Nova reference `tooling-eslint-prettier.md`: configuração base (typescript-eslint flat config + Prettier) que garante as regras da casa. Carregada apenas ao configurar um projeto.
- Links do roteador corrigidos para `references/<arquivo>.md`.

## Capabilities

### New Capabilities
- `skill-layering-contract`: como a camada base e as skills especializadas se relacionam: declaração de extensão, carregamento, regras não sobrescrevíveis, pontos de extensão e precedência genérica.
- `typescript-skill-core`: conteúdo e forma do `SKILL.md` da base: escopo, regras centrais, roteador tarefa → arquivo e verificação final.
- `typescript-lint-baseline`: a configuração ESLint/Prettier de referência e a relação entre as regras da skill e as regras de lint.

### Modified Capabilities
<!-- Nenhuma: não há specs existentes para estas skills. -->

## Impact

- `typescript-standards/SKILL.md` (reescrito).
- Novo: `typescript-standards/references/tooling-eslint-prettier.md`.
- `README.md`: seção "How They Compose" e diagrama passam a mostrar a base TypeScript e as skills especializadas (Angular atual; React, Vue e Node.js como futuras).
- A angular-standards continua funcionando, mas ainda tem cópias de regras da base até a change `angular-extends-typescript`, que depende desta.
- A change `typescript-practices-refresh` também depende desta (usa o roteador e o formato definidos aqui).
