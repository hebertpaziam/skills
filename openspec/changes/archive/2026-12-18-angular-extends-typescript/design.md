## Context

`angular-standards/SKILL.md` tem 2.234 palavras e 20 seções. As 42 references somam 21.422 palavras, de 181 (`router-lifecycle.md`) a 3.148 (`signal-forms.md`). A maior parte delas é documentação oficial do Angular reescrita; quatro são convenções da casa marcadas "(Project)"; uma é o catálogo de um projeto específico.

Decisões do usuário: o catálogo de utilitários passa a ser lido do projeto; BEM/SCSS, a11y e convenções de teste ficam no Angular por enquanto; references de documentação estável viram deltas com link para angular.dev.

## Goals / Non-Goals

**Goals:**
- A angular-standards só contém o que é do Angular, mais o que é portável para frameworks web e ainda não tem outra casa.
- Core curto, com cada reference citada uma vez.
- References proporcionais ao valor: integrais onde o modelo precisa de ajuda, curtas onde ele já sabe.

**Non-Goals:**
- Criar uma skill de camada web (BEM, a11y, testes) agora.
- Mudar convenções da casa (ordem de propriedades, OnPush, `inject()`, regras de RxJS, BEM).
- Reescrever o conteúdo das references de APIs novas.

## Decisions

### D1. Abertura e escopo do `SKILL.md`
Primeira seção: o bloco de extensão de `typescript-base-layer` (D1 daquela change). Em seguida, o escopo do Angular: os pontos de extensão que ele ocupa (organização de recursos, DI do Angular, signals/RxJS, TestBed e harnesses, estrutura de pastas e CLI). Sem tabelas de quando carregar ou não a base.

### D2. Core rules do Angular
Mantidas, sem repetição: standalone sem `standalone: true`, OnPush, `inject()`, APIs de signal (`input`, `output`, `model`, `viewChild`), signals para estado e `computed` no lugar de getters/setters, control flow nativo, `class`/`style` bindings, `NgOptimizedImage`, ordem de propriedades e de métodos, regras de RxJS (`pipe`, operadores semânticos, `takeUntilDestroyed`, nada dentro de `subscribe`), effects simples, `.spec.ts` quando houver lógica a testar, WCAG AA/AXE sem expor a11y como API configurável, e "verifique a versão do Angular do projeto antes de recomendar APIs".
Removidas por pertencerem à base: LIFT (vira "LIFT da base vale também para components, services, directives, guards e testes"), generator faker, `Generator`/`Factory`/`Builder`, KISS/YAGNI e métodos testáveis.

### D3. Validação
Uma regra: "valide com os scripts configurados no `package.json` do projeto (lint, typecheck/build, testes); não invente comandos nem rode `ng build` se o projeto não o expuser como script". Isso substitui a instrução 3 do topo e a nota contraditória.

### D4. Níveis e fusão das references
| Nível | Critério | Tratamento |
|---|---|---|
| Integral | API nova (v19+) ou convenção da casa | Mantida; só ajuste de formato e de links |
| Delta | Tema estável que o modelo conhece | Só regras da casa, armadilhas e link para angular.dev; fundida por assunto |
| Removida | Específica de um projeto | Sai da skill; a regra vira "leia do projeto" |

Mapa (42 → 21):
| Novo arquivo | Origem | Nível |
|---|---|---|
| `components.md` | components, inputs, outputs, host-elements | Delta |
| `dependency-injection.md` | di-fundamentals, creating-services, defining-providers, injection-context, hierarchical-injectors | Delta |
| `routing.md` | define-routes, loading-strategies, show-routes-with-outlets, navigate-to-routes, route-guards, data-resolvers, router-lifecycle | Delta |
| `rendering-strategies.md` | rendering-strategies | Delta |
| `forms-legacy.md` | reactive-forms, template-driven-forms | Delta |
| `animations.md` | angular-animations, route-animations | Delta + view transitions integral |
| `tailwind-css.md` | tailwind-css | Delta |
| `testing-tools.md` | testing-fundamentals, component-harnesses, router-testing, e2e-testing | Delta |
| `tooling.md` | cli, mcp + "Creating New Projects" do core | Delta |
| `component-styles.md` | component-styles + component-styling (encapsulamento) | Integral |
| `signal-forms.md`, `signals-overview.md`, `linked-signal.md`, `resource.md`, `effects.md`, `angular-aria.md` | mesmos | Integral |
| `bem-reference.md`, `testing-conventions.md`, `testing-signals.md`, `testing-services.md`, `testing-guards-pipes.md` | mesmos | Integral |
| — | utility-classes | Removida |

### D5. Catálogo de utilitários lido do projeto
A regra de estilos passa a ser: "antes de criar uma classe ou usar estilo inline, procure no projeto o catálogo de utilitários (ex.: pasta `objects`/`utilities` do ITCSS, prefixo `u-`) e reutilize". A convenção de prefixo `u-` e de BEM continua em `component-styles.md`/`bem-reference.md`.

### D6. Marcação de conteúdo portável
`component-styles.md`, `bem-reference.md`, `testing-conventions.md` e a regra de a11y recebem uma marca curta no topo, por exemplo `<!-- portable: web -->`, indicando que serão extraídas para uma skill web quando houver outro framework web. O texto delas não muda nesta change.

### D7. Roteador
Mesmo formato da base: tabela "quando você estiver…" → arquivo(s), no máximo 3 por linha, primeira linha "componente simples seguindo as core rules → nenhum arquivo". Links `references/<arquivo>.md`.

## Risks / Trade-offs

- [Enxugar uma reference estável e perder uma regra da casa escondida nela] → antes de enxugar, extrair toda regra que difere do padrão do Angular; o delta contém exatamente essas regras.
- [Versão do Angular do projeto anterior às APIs novas] → a core rule de verificar a versão continua, e `forms-legacy.md` cobre projetos sem signal forms.
- [Projeto sem catálogo de utilitários] → a regra é "procure e reutilize"; sem catálogo, segue BEM normalmente.
- [Links externos para angular.dev mudarem] → os deltas trazem as regras essenciais; o link é complemento.

## Migration Plan

Aplicar depois de `typescript-base-layer`. Substituição do `SKILL.md`, fusões e remoções em `references/`, atualização do README. Rollback: reverter o commit.

## Open Questions

- Nenhuma.
