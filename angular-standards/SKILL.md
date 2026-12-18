---
name: angular-standards
description: 'Generates Angular code and provides architectural guidance. Trigger when creating projects, components, services, directives, pipes, guards, resolvers or routes, or for best practices on reactivity (signals, linkedSignal, resource), forms, dependency injection, routing, SSR, accessibility (ARIA), animations, styling (component styles, Tailwind CSS), testing, or CLI tooling. Enforces OnPush, inject(), signal-first state, BEM/SCSS standards and opinionated testing rules. Extends typescript-standards'
---

# Angular Standards

> **Extends `typescript-standards`.** Load it first. This skill only adds Angular rules and never restates TypeScript rules.

## Scope

This skill owns the base's extension points for Angular: organization and naming of Angular resources (components, services, directives, pipes, guards, resolvers, interceptors), dependency injection, state and reactivity (Signals, RxJS), TestBed and harness test tooling, folder structure and the CLI. Everything else (typing, contracts, imports, design principles) comes from the base, and the base's LIFT also applies to components, services, directives, guards, helpers and tests.

## Core rules

- Check the project's Angular version before recommending an API. Scaffold with the Angular CLI, and do not pin a version when creating a project unless the user asks.
- Standalone by default; never set `standalone: true`. Always `ChangeDetectionStrategy.OnPush`.
- Signals for all component state; `computed` instead of getters and setters. Use `input`, `output`, `model` and `viewChild`.
- `inject()` instead of constructor injection.
- Native control flow (`@if`, `@for`, `@switch`); `class` and `style` bindings over `ngClass` and `ngStyle`; `NgOptimizedImage` for static images.
- Property order: enums, injects, queries, inputs, models, signals, outputs, computed, public properties, private properties. Method order: constructor, Angular hooks, public methods, private methods.
- Avoid complex `effect`s; use RxJS for complex logic and API calls. In RxJS never put logic in `subscribe`: use `pipe` with semantic operators, and `takeUntilDestroyed` for subscriptions.
- Create new components or services when there is complexity or reuse; keep implementations separate.
- Create the `.spec.ts` when there is logic to test, reusing only the test tool already configured in the project.
- Look for the project's own utility class catalog before creating a class or inline style.
- 100% AXE and WCAG AA. Never expose accessibility as configurable API (`aria-label` inputs, helper text only for a11y); keep the semantics internal to the component.
- Validate with the scripts configured in the project (lint, typecheck/build, tests); do not invent commands.

## Router

Read the files on every row that matches the task, and nothing else. The references link to the official documentation for anything deeper.

| When you are… | Read |
| --- | --- |
| Writing a simple component that follows the core rules | nothing |
| Building components: inputs, outputs, host bindings, template syntax | [components](references/components.md) |
| Modeling state with signals | [signals-overview](references/signals-overview.md) |
| Deriving writable state or loading async data into signals | [linked-signal](references/linked-signal.md), [resource](references/resource.md) |
| Adding a side effect | [effects](references/effects.md) |
| Creating a form (new) | [signal-forms](references/signal-forms.md) |
| Maintaining an existing reactive or template-driven form | [forms-legacy](references/forms-legacy.md) |
| Creating a service, provider or injection token | [dependency-injection](references/dependency-injection.md) |
| Defining routes, guards, resolvers or navigation | [routing](references/routing.md) |
| Choosing CSR, SSR or SSG, or configuring hydration | [rendering-strategies](references/rendering-strategies.md) |
| Writing component styles or template classes | [component-styles](references/component-styles.md), [bem-reference](references/bem-reference.md) |
| Using Tailwind CSS | [tailwind-css](references/tailwind-css.md) |
| Animating elements or route transitions | [animations](references/animations.md) |
| Building an accessible custom widget (accordion, listbox, combobox, menu, tabs, toolbar, tree, grid) | [angular-aria](references/angular-aria.md) |
| Writing or changing unit tests | [testing-conventions](references/testing-conventions.md), [testing-tools](references/testing-tools.md) |
| Testing signals, effects or resources | [testing-signals](references/testing-signals.md) |
| Testing services or HTTP calls | [testing-services](references/testing-services.md) |
| Testing guards, pipes or interceptors | [testing-guards-pipes](references/testing-guards-pipes.md) |
| Using the CLI or MCP server, or creating a new project | [tooling](references/tooling.md) |

## Final check

Review the result against the core rules and the base's rules, then run the project's validation scripts.
