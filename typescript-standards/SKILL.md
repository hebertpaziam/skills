---
name: typescript-standards
description: 'Base layer for ALL TypeScript work: typing decisions (interfaces, types, enums, generics), contracts and domain modeling, modules and boundaries, runtime validation, and design principles (LIFT, KISS, YAGNI, SoC, SOLID, GoF). Load it first, alongside any skill that specializes in TypeScript (framework, runtime or tooling skills), and on its own for plain TypeScript tasks'
---

# TypeScript Standards

## Scope & layering

This is the **base layer**. Specialized skills (framework, runtime, tooling) extend it and add only their own rules.
Each of them opens with:

> **Extends `typescript-standards`.** Load it first. This skill only adds the rules of its own ecosystem and never restates TypeScript rules.

| Owned by this base (never overridden) | Extension points (owned by the specialized skill) |
| --- | --- |
| Typing: `any`/`unknown`, narrowing, assertions | Organization and naming of the ecosystem's resources |
| Contracts: `I` prefix, interface and enum files, faker generators | Dependency injection mechanism |
| Imports: path aliases, no deep relative paths | State and reactivity |
| Design principles: LIFT, KISS, YAGNI, SoC, pragmatic SOLID | Test tooling and conventions of the ecosystem |
| Errors, results and async code | Folder structure specific to the ecosystem |
| Names: `Generator` vs `Factory`/`Builder` | |

**Precedence:** inside an extension point the specialized skill wins; outside it, this base wins.
A specialized skill may *apply* a base rule to its own resources ("LIFT also applies to X"), never redefine or copy it.

## Core rules

- **LIFT** before creating any type, helper, module, class or abstraction: locate what exists, reuse or extend it first.
- Never `any`; use `unknown` and narrow explicitly.
- Import through the project's path aliases; no `../../` or deeper. Relative imports (`./`, at most one `../`) only inside the same feature folder.
- Interfaces start with `I`, live in their own file, and every interface has a `faker.js` generator in a dedicated `<name>.generator.ts` beside the interface (or in the project's generator tree, mirroring its folders) and derives all data from one seed per execution.
- Enums live one per file, with a label map in the same file. Consider a literal union first.
- `Generator` names are only for mock and test data; use `Factory` or `Builder` for everything else.
- One contract per file, unless the types are strongly related. Reuse an existing contract before creating an equivalent.
- Prefer functions and modules over classes, and composition over inheritance.
- KISS, YAGNI and SoC by default. SOLID and Object Calisthenics are heuristics, not law. GoF patterns only under real pressure for change, repetition or decoupling.
- Prefer `Record` over `Map` unless you need its API or non-serializable keys.
- Validate data at runtime where it enters from outside the system.
- The project's ESLint and Prettier enforce the mechanical rules (no `any`, `I` prefix, no deep imports, `import type`, no floating promises, exhaustive switches, no `!`, formatting). Write code already compliant and follow the project's lint config.

## Router

Read the files on every row that matches the task, and nothing else.

| When you are… | Read |
| --- | --- |
| Writing ordinary code with simple types | nothing: the core rules are enough |
| Creating or changing an interface | [types-interface-vs-type](references/types-interface-vs-type.md), [types-interface-generators](references/types-interface-generators.md) |
| Creating an enum | [types-enums](references/types-enums.md) |
| Using generics or utility types | [types-generics](references/types-generics.md), [types-utility-types](references/types-utility-types.md) |
| Modeling a domain, entity ids (branded types), or choosing unions vs class hierarchies | [types-domain-modeling](references/types-domain-modeling.md), [types-unions-vs-class-hierarchies](references/types-unions-vs-class-hierarchies.md) |
| Receiving data from outside the system | [types-runtime-validation](references/types-runtime-validation.md), [types-narrowing-and-unknown](references/types-narrowing-and-unknown.md) |
| Modeling errors and results | [types-errors-and-result-shapes](references/types-errors-and-result-shapes.md) |
| Writing asynchronous code | [async-and-promises](references/async-and-promises.md) |
| Using `as`, `!` or `satisfies`, or setting up `tsconfig` | [types-strictness-and-assertions](references/types-strictness-and-assertions.md) |
| Handling collections or immutability | [types-collections-and-immutability](references/types-collections-and-immutability.md) |
| Choosing function, module or class | [architecture-functions-vs-classes](references/architecture-functions-vs-classes.md) |
| Drawing module boundaries, naming files or organizing imports | [architecture-modules-and-files](references/architecture-modules-and-files.md) |
| Wiring dependencies or isolating side effects | [architecture-composition-and-ports](references/architecture-composition-and-ports.md) |
| Designing a public API surface | [architecture-api-design](references/architecture-api-design.md) |
| About to create something new | [principles-lift](references/principles-lift.md), [principles-kiss-yagni](references/principles-kiss-yagni.md) |
| Unsure if a design is overengineered or needs refactoring | [pragmatic-refactoring-triggers](references/pragmatic-refactoring-triggers.md), [principles-kiss-yagni](references/principles-kiss-yagni.md) |
| Reviewing a design (SOLID, SoC, Calisthenics) | [principles-design](references/principles-design.md) |
| Considering a GoF pattern | [patterns-overview](references/patterns-overview.md), [patterns-catalog](references/patterns-catalog.md) |
| Configuring or reviewing a project's lint and formatting | [tooling-eslint-prettier](references/tooling-eslint-prettier.md) |

## Final check

Review the result against the core rules and run the project's lint.
