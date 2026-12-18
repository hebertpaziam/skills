## Context

As references da base têm de 78 a 250 palavras. Todas seguem o molde `When to Use` / `Local Rules` / `Quality Checklist`; 6 têm `Example`. Depois de `typescript-base-layer`, o roteador do `SKILL.md` diz quando cada arquivo é lido, então o `When to Use` de cada reference fica redundante.

## Goals / Non-Goals

**Goals:**
- Cada reference mostra, com código, como a casa quer o resultado.
- Cobrir as práticas ausentes que mais geram bugs ou inconsistência.
- Menos arquivos, cada um com um assunto claro.

**Non-Goals:**
- Mudar as regras da casa (prefixo `I`, faker, aliases, enums em arquivo próprio com mapa de labels).
- Mexer na estrutura do `SKILL.md` além das linhas do roteador.
- Cobrir assuntos de framework (ficam nas skills especializadas).

## Decisions

### D1. Formato
```md
# <Assunto>

## Rules
- regra curta e verificável

## Do / Don't
```ts
// ❌ <o que evitar>
// ✅ <como a casa quer>
```

## Check
- só o que não se deduz das regras (opcional)
```
Exemplos curtos (até ~15 linhas por par), sem nomes de framework, usando as convenções da casa (prefixo `I`, aliases, enums com mapa de labels).
*Alternativa descartada:* manter o checklist completo. Repetia as regras e não acrescentava informação.

### D2. Mapa de arquivos (30 → 23)
| Arquivo final | Origem |
|---|---|
| `principles-lift.md` | mesmo |
| `principles-kiss-yagni.md` | principles-kiss-yagni + pragmatic-duplication-vs-abstraction |
| `principles-design.md` | principles-solid + principles-separation-of-concerns + principles-object-calisthenics |
| `pragmatic-refactoring-triggers.md` | mesmo |
| `patterns-overview.md` | patterns-overview + patterns-when-not-to-use |
| `patterns-catalog.md` | patterns-creational + patterns-structural + patterns-behavioral |
| `architecture-modules-and-files.md` | architecture-modules-and-boundaries + architecture-file-organization (+ `import type`) |
| `architecture-composition-and-ports.md` | architecture-dependency-injection-and-composition + architecture-side-effects-and-ports |
| `architecture-functions-vs-classes.md` | mesmo |
| `architecture-api-design.md` | mesmo (+ assinaturas de função) |
| `types-interface-vs-type.md`, `types-interface-generators.md`, `types-enums.md`, `types-generics.md`, `types-utility-types.md`, `types-runtime-validation.md`, `types-errors-and-result-shapes.md`, `types-narrowing-and-unknown.md` | mesmos |
| `types-domain-modeling.md` | mesmo (+ branded types, `null`/`undefined`) |
| `types-unions-vs-class-hierarchies.md` | mesmo (+ `never` exaustivo) |
| `types-collections-and-immutability.md` | types-record-vs-map + types-readonly-and-immutability |
| `types-strictness-and-assertions.md` | novo |
| `async-and-promises.md` | novo |
`tooling-eslint-prettier.md` (criado em `typescript-base-layer`) já nasce no novo formato e não conta nesta tabela.

### D3. Conteúdo das práticas novas
- **Strictness**: `strict: true`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `useUnknownInCatchVariables`; asserção `as` só depois de validação em runtime; nunca `!`; `satisfies` para conferir sem alargar o tipo; `as const` para tabelas e mapas de labels.
- **Async**: toda promise é aguardada, retornada ou explicitamente marcada com `void`; `catch (error: unknown)` com narrowing; funções async retornam um resultado tipado (alinhado a `types-errors-and-result-shapes.md`); `Promise.all` só para tarefas independentes; aceitar `AbortSignal` em operações canceláveis.
- **`never`**: `switch` sobre unions termina com `const exhaustive: never = value`.
- **`import type`**: para imports usados só como tipo.
- **Branded types**: IDs de entidades diferentes não são intercambiáveis (`type UserId = string & { readonly __brand: 'UserId' }`).
- **`null` vs `undefined`**: `undefined` para ausência; `null` só quando o contrato externo (JSON, API) o exige.
- **Assinaturas**: mais de 3 parâmetros ou parâmetros opcionais → objeto de opções; sem parâmetro booleano que muda o comportamento (separar em duas funções ou usar uma union).

### D3b. Lacunas encontradas no cenário de `typescript-base-layer`
Um subagente seguiu a base para criar enum, interfaces e generators e precisou adivinhar em quatro pontos:
- **Seed com generators aninhados**: `faker.seed()` é global, então um generator filho que faz seed de novo repete os mesmos valores. Regra: só o generator chamado na raiz cria ou recebe o seed e chama `faker.seed()`; os generators filhos nunca fazem seed e só consomem a sequência já semeada. Mostrar o par ❌/✅ em `types-interface-generators.md`.
- **Nomes e local dos arquivos de contrato**: sufixos `<nome>.interface.ts`, `<nome>.enum.ts` e `<nome>.generator.ts`, em kebab-case. O generator fica ao lado da interface, a menos que o projeto já tenha uma árvore própria de generators, que então é espelhada. Documentar em `types-interface-generators.md` e `types-enums.md`, e apontar esses nomes em `architecture-modules-and-files.md`.
- **Tipos derivados**: a regra da casa é "toda interface tem generator", e isso inclui interfaces de saída ou derivadas (ex.: um resumo calculado). A reference passa a dizer isso explicitamente.
- **Exemplo com erro**: a estrutura de exemplo de `types-interface-generators.md` lista `user.interface.ts` duas vezes; corrigir para mostrar os dois layouts (lado a lado e árvore espelhada).

### D4. Roteador
Atualizar as linhas do roteador da base para os nomes finais; acrescentar "escrevendo código assíncrono → `async-and-promises.md`" e "usando asserção, `satisfies` ou configurando tsconfig → `types-strictness-and-assertions.md`". Respeitar o máximo de 3 arquivos por linha. Trocar a frase de abertura do roteador por "Read the files on every row that matches the task, and nothing else.": a versão atual ("at most the files on the matching row") ficou ambígua quando uma tarefa casa com várias linhas, como mostrou o cenário de `angular-extends-typescript`.

## Risks / Trade-offs

- [Exemplos aumentam o tamanho das references] → o formato tira `When to Use` e o checklist duplicado; o saldo por arquivo fica parecido, e references só são carregadas sob demanda.
- [Fusões deixam um arquivo grande demais para uma tarefa pequena] → nenhum arquivo final deve passar de ~400 palavras; se passar, dividir por subtema.
- [Regra nova conflita com o lint de um projeto] → as regras novas correspondem às regras da baseline de `tooling-eslint-prettier.md`; em conflito, vale o lint do projeto.

## Migration Plan

Aplicar depois de `typescript-base-layer`. Reescrita e fusão das references e atualização do roteador. Rollback: reverter o commit.

## Open Questions

- Nenhuma.
