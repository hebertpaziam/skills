## 1. SKILL.md

- [x] 1.1 Abrir o corpo com a declaração de extensão de `typescript-base-layer` e o escopo do Angular (pontos de extensão que ocupa); remover When to Load, Composition e Do Not Load
- [x] 1.2 Reescrever as core rules do Angular (D2) sem duplicação; remover LIFT, faker, `Generator`/`Factory`/`Builder`, KISS/YAGNI e métodos testáveis, deixando a linha "LIFT da base vale também para…"
- [x] 1.3 Substituir a instrução de build e a nota contraditória pela regra de validação com os scripts do projeto (D3)
- [x] 1.4 Mover "Creating New Projects" para `references/tooling.md`
- [x] 1.5 Escrever o roteador em tabela (D7) com os novos nomes de arquivo e a verificação final; remover Integration, Procedure, Quality Checklist e Notes

## 2. References: fusões em delta

- [x] 2.1 Para cada reference de nível Delta, listar as regras que diferem do padrão do Angular antes de enxugar
- [x] 2.2 Criar `components.md`, `dependency-injection.md` e `routing.md` a partir das fontes do mapa D4
- [x] 2.3 Criar `forms-legacy.md`, `animations.md` (view transitions integral) e `testing-tools.md`
- [x] 2.4 Criar `tooling.md` (CLI, MCP e passos do `ng new`) e enxugar `rendering-strategies.md` e `tailwind-css.md`
- [x] 2.5 Fundir `component-styling.md` em `component-styles.md` (seção de encapsulamento)
- [x] 2.6 Remover os arquivos de origem fundidos

## 3. References: integrais, remoção e marcação

- [x] 3.1 Remover `utility-classes.md` e escrever a regra de catálogo lido do projeto (D5) em `component-styles.md`
- [x] 3.2 Conferir que as references integrais não repetem regras da base (faker só como uso em teste)
- [x] 3.3 Marcar `component-styles.md`, `bem-reference.md` e `testing-conventions.md` como portáveis (D6)
- [x] 3.4 Corrigir links internos entre references após as fusões

## 4. Documentação

- [x] 4.1 Atualizar a linha da angular-standards no catálogo do `README.md`, a contagem de references e a árvore de pastas

## 5. Verificação

- [x] 5.1 Conferir que o `SKILL.md` não tem LIFT explicado, regra de faker nem tabelas de carregamento da base
- [x] 5.2 Conferir que cada reference aparece uma única vez no `SKILL.md` e que todos os links resolvem
- [x] 5.3 Rodar um cenário com um subagente que recebe as duas skills: criar um componente com input, um service com HTTP e uma rota com guard, e conferir se segue as core rules das duas camadas e lê só as references indicadas
- [x] 5.4 Rodar `openspec validate angular-extends-typescript`
