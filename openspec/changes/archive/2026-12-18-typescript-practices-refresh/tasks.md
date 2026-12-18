## 1. References novas

- [x] 1.1 Criar `types-strictness-and-assertions.md` (D3: flags do tsconfig, `as` só após validação, sem `!`, `satisfies`, `as const`)
- [x] 1.2 Criar `async-and-promises.md` (D3: promises aguardadas, `catch (error: unknown)`, resultado tipado, `Promise.all`, `AbortSignal`)

## 2. Fusões

- [x] 2.1 `principles-kiss-yagni.md` ← kiss-yagni + duplication-vs-abstraction; `principles-design.md` ← solid + separation-of-concerns + object-calisthenics
- [x] 2.2 `patterns-overview.md` ← overview + when-not-to-use; `patterns-catalog.md` ← creational + structural + behavioral
- [x] 2.3 `architecture-modules-and-files.md` ← modules-and-boundaries + file-organization (+ `import type`); `architecture-composition-and-ports.md` ← dependency-injection-and-composition + side-effects-and-ports
- [x] 2.4 `types-collections-and-immutability.md` ← record-vs-map + readonly-and-immutability
- [x] 2.5 Remover os arquivos de origem fundidos

## 3. Formato e práticas nas references mantidas

- [x] 3.1 Reescrever as `types-*` mantidas no formato Rules / Do-Don't / Check
- [x] 3.2 Acrescentar `never` exaustivo em `types-unions-vs-class-hierarchies.md` e branded types + `null`/`undefined` em `types-domain-modeling.md`
- [x] 3.3 Reescrever `principles-lift.md`, `pragmatic-refactoring-triggers.md`, `architecture-functions-vs-classes.md` e `architecture-api-design.md` (+ assinaturas de função) no novo formato
- [x] 3.4 Conferir que nenhuma reference passa de ~400 palavras, que todas têm `Do / Don't` e que nenhuma tem `When to Use`

## 3b. Lacunas do cenário da base

- [x] 3b.1 Em `types-interface-generators.md`: regra e par ❌/✅ de seed só no generator raiz (filhos nunca chamam `faker.seed()`)
- [x] 3b.2 Em `types-interface-generators.md` e `types-enums.md`: nomes `<nome>.interface.ts`, `<nome>.enum.ts`, `<nome>.generator.ts` e local do generator (ao lado da interface ou espelhado na árvore de generators do projeto); citar os nomes em `architecture-modules-and-files.md`
- [x] 3b.3 Em `types-interface-generators.md`: deixar explícito que interfaces de saída ou derivadas também têm generator
- [x] 3b.4 Corrigir a estrutura de exemplo de `types-interface-generators.md` (`user.interface.ts` duplicado), mostrando os dois layouts

## 4. Roteador e documentação

- [x] 4.1 Atualizar as linhas do roteador do `SKILL.md` com os nomes finais e as duas linhas novas
- [x] 4.2 Atualizar a contagem de references no `README.md`
- [x] 4.3 Trocar a frase de abertura do roteador do `SKILL.md` ("Read only what the task needs, at most the files on the matching row.") por "Read the files on every row that matches the task, and nothing else.", como já foi feito na angular-standards

## 5. Verificação

- [x] 5.1 Conferir que todos os links do roteador e entre references resolvem
- [x] 5.2 Rodar um cenário com um subagente que recebe só a skill: escrever uma função async que busca um usuário por `UserId` e trata erro, e conferir branded type, `catch` com `unknown`, resultado tipado e as references lidas
- [x] 5.2b Repetir o cenário de `typescript-base-layer` (pedido com itens, enum de status e resumo) e conferir que o subagente não precisa mais adivinhar seed, nomes de arquivo nem generator de tipo derivado
- [x] 5.3 Rodar `openspec validate typescript-practices-refresh`
