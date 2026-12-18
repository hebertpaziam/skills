## Why

A `angular-standards` é a primeira skill especializada sobre a base TypeScript, mas não está escrita como extensão dela:

- Ela decide quando a `typescript-standards` entra ou não (tabelas "Load ALONGSIDE" e "Do NOT load"), o que contradiz o modelo em que a base está sempre presente.
- Ela copia regras da base: a seção LIFT inteira, a regra do generator faker, KISS/YAGNI e a regra de nomes `Generator`/`Factory`/`Builder`. Carregadas juntas, as duas skills pagam essas regras duas vezes, e uma cópia fica desatualizada quando a outra muda.
- O `SKILL.md` (2.234 palavras, sempre carregado) manda seguir as references de estilo 5 vezes e a de testes 5 vezes, e o checklist repete as Main Rules.
- Há uma contradição: o topo manda rodar o build depois de gerar código, e as Notes proíbem rodar `ng build` automaticamente.
- As 42 references (21.422 palavras) misturam três origens: documentação oficial reescrita sobre temas estáveis, que o modelo já conhece; APIs novas, que ele conhece mal; e convenções da casa. Uma delas (`utility-classes.md`) é o catálogo de um projeto específico.

## What Changes

- O `SKILL.md` abre com a declaração de extensão da `typescript-standards` definida em `typescript-base-layer`, e as tabelas de quando carregar ou não a base são removidas.
- Removidas as cópias de regras da base (LIFT, faker, KISS/YAGNI, `Generator`/`Factory`/`Builder`, métodos testáveis). Onde for preciso, uma linha aplica a regra da base aos recursos do Angular.
- `SKILL.md` reescrito no mesmo formato da base: core rules do Angular sem duplicação, roteador em tabela tarefa → arquivo e verificação final de uma frase. Cada reference de estilo e de teste é citada uma única vez.
- Contradição resolvida: a validação usa os scripts já configurados no projeto (lint, typecheck/build, testes), sem inventar comandos.
- A seção "Creating New Projects" (passos do `ng new`) sai do core e vai para a reference de tooling, porque raramente é necessária.
- References reorganizadas de 42 para ~21 arquivos:
  - mantidas integrais: APIs novas (signal forms, `linkedSignal`, `resource`, effects, signals, Angular Aria, view transitions) e convenções da casa (testes, estilos, BEM);
  - temas estáveis (componentes, DI, rotas, formulários legados, ferramentas de teste, CLI/MCP, renderização, Tailwind, animações) enxugados para as regras da casa mais um link para angular.dev, e fundidos por assunto;
  - `utility-classes.md` removido: a regra passa a ser procurar e reutilizar o catálogo de utilitários do próprio projeto.
- Conteúdo útil para outros frameworks web (BEM/SCSS, acessibilidade WCAG/AXE, convenções de teste) continua na angular-standards e é marcado como portável, para ser extraído quando existir outra skill de framework web.

## Capabilities

### New Capabilities
- `angular-skill-structure`: forma do `SKILL.md` da angular-standards como extensão da base, organização e níveis das references, e regras de validação e de catálogo de utilitários.

### Modified Capabilities
<!-- Nenhuma. A change segue o contrato `skill-layering-contract` criado em `typescript-base-layer` sem alterar seus requisitos. -->

## Impact

- `angular-standards/SKILL.md` (reescrito) e `angular-standards/references/` (fundidos, enxugados; `utility-classes.md` removido).
- `README.md`: linha da angular-standards no catálogo, contagem de references e árvore de pastas.
- Dependência: aplicar depois de `typescript-base-layer`, que define o bloco de extensão e passa a regra `Generator`/`Factory`/`Builder` para a base.
- Projetos que dependiam do catálogo `utility-classes.md` dentro da skill passam a ter o catálogo lido do próprio repositório.
