## Why

As 30 references da `typescript-standards` têm conteúdo genérico e pouco exemplo:

- Só 6 das 30 têm exemplo de código. Os modelos imitam exemplos muito mais do que seguem listas de regras, e regras como "SRP: keep a single responsibility" não dizem como o código da casa deve ficar.
- O molde atual (`When to Use`, `Local Rules`, `Quality Checklist`) repete: o `When to Use` é trabalho do roteador, e o checklist quase sempre repete as regras.
- Faltam práticas que hoje aparecem em zero arquivos: `strict` e flags do tsconfig, `satisfies` e `as const`, asserções `as` e non-null `!`, async e promises, `import type`, branded types, política de `null` vs `undefined`, assinaturas de função. Checagem exaustiva com `never` aparece em um arquivo, de passagem.
- Há temas fragmentados em arquivos pequenos que se sobrepõem (patterns em 5 arquivos, princípios em 5, KISS/YAGNI e duplicação vs abstração separados).

Como as references só são carregadas sob demanda, trocar repetição por exemplos melhora a qualidade com custo pequeno.

## What Changes

- Novo formato para toda reference: `Rules` (curtas), `Do / Don't` (código ❌/✅) e `Check` (só o que não se deduz das regras). Sai o `When to Use`.
- Duas references novas:
  - `types-strictness-and-assertions.md`: flags do tsconfig esperadas, asserções `as` só em fronteiras já validadas, sem `!`, `satisfies` e `as const`;
  - `async-and-promises.md`: sem promises soltas, `catch (error: unknown)`, `Promise` de resultado tipado, paralelo vs sequencial, cancelamento.
- Práticas acrescentadas a references existentes: checagem exaustiva com `never` (unions), `import type` (módulos), branded types e política de `null`/`undefined` (modelagem de domínio), assinaturas de função com objeto de opções e sem parâmetros booleanos (API design).
- Fusões de temas sobrepostos, de 30 para ~23 arquivos (incluindo as 2 novas).
- Roteador da base atualizado com os novos arquivos e nomes.

## Capabilities

### New Capabilities
- `typescript-reference-format`: estrutura obrigatória de cada reference da base.
- `typescript-practices-coverage`: práticas que a base deve cobrir e onde cada uma fica.

### Modified Capabilities
<!-- Nenhuma. O roteador continua obedecendo `typescript-skill-core` (criado em `typescript-base-layer`); só as linhas mudam. -->

## Impact

- `typescript-standards/references/` (todas reescritas no novo formato; fusões; 2 novas).
- `typescript-standards/SKILL.md`: só as linhas do roteador.
- `README.md`: contagem de references.
- Dependência: aplicar depois de `typescript-base-layer` (roteador em tabela e formato de links). Independente de `angular-extends-typescript`.
