## Context

`typescript-standards` tem um `SKILL.md` de 188 linhas e 30 references de ~115 palavras em média (3.480 no total). O `SKILL.md` repete o mesmo conteúdo em seções diferentes (When to Load, When to Use, Goal, Integration, Notes, Main Rules, Procedure, Quality Checklist) e cita o Angular em 3 lugares. A angular-standards, por sua vez, decide quando a TypeScript entra ou não e copia LIFT, a regra do faker e KISS/YAGNI.

O usuário definiu a arquitetura alvo: **TypeScript > (Angular, React, Vue, Node.js)**. A TypeScript é a camada mais genérica e é carregada em todo contexto TypeScript; cada skill especializada parte dela e só acrescenta o que é do seu ecossistema. As regras da casa (prefixo `I`, generator faker para toda interface, aliases de path) valem para todos os projetos, e todos os projetos têm ESLint e Prettier configurados.

## Goals / Non-Goals

**Goals:**
- Core da base mínimo, porque é taxa fixa de todas as skills TypeScript.
- Nenhuma menção a framework na base; o contrato vale para skills que ainda não existem.
- O modelo sabe, pela tarefa, quais references ler, e na maioria das tarefas não lê nenhuma.
- Regras mecânicas garantidas pelo lint, não só pelo texto.

**Non-Goals:**
- Reescrever o conteúdo das references (é a change `typescript-practices-refresh`).
- Alterar a angular-standards (é a change `angular-extends-typescript`).
- Criar as skills de React, Vue ou Node.js.
- Medir tokens formalmente (o usuário dispensou).

## Decisions

### D1. Declaração de extensão no corpo, não no frontmatter
Skills não têm um campo padrão de herança, e a skill deve continuar agnóstica de agente. Cada skill especializada abre o corpo com um bloco fixo:

> **Extends `typescript-standards`.** Load it first. This skill only adds <framework> rules and never restates TypeScript rules.

A base, por sua vez, diz no frontmatter `description` que é a camada base de qualquer trabalho em TypeScript e que deve ser carregada junto de qualquer skill especializada.
*Alternativa descartada:* campo `extends:` no frontmatter. Não é padrão e a maioria dos agentes o ignoraria.

### D2. Contrato: regras fixas e pontos de extensão
| Pertence à base (não sobrescrevível) | Ponto de extensão (skill especializada) |
|---|---|
| Tipagem: `any`/`unknown`, narrowing, asserções | Organização e nomes dos recursos do framework |
| Contratos: prefixo `I`, interface/enum em arquivo próprio, generator faker | Mecanismo de DI |
| Imports: aliases, sem `../../` | Estado e reatividade |
| Princípios: LIFT, KISS, YAGNI, SoC, SOLID pragmático | Ferramentas e convenções de teste do framework |
| Erros, resultados e async | Estrutura de pastas própria do framework |
| Nomes: `Generator` só para mock/teste; `Factory`/`Builder` nos demais | |

Precedência: dentro de um ponto de extensão vale a skill especializada; fora dele, vale a base. Uma skill especializada pode **aplicar** uma regra da base a um recurso seu (ex.: "LIFT vale também para components"), mas não pode redefini-la nem copiá-la.

### D3. Estrutura do novo `SKILL.md`
1. Frontmatter: gatilho para qualquer código TypeScript e papel de base.
2. **Scope & layering** (~6 linhas): o que a base cobre, o bloco D1 esperado das skills especializadas, a tabela de D2 resumida e a regra de precedência.
3. **Core rules** (~15 itens): só regras que se aplicam a quase toda tarefa. LIFT em uma linha, com o detalhe em `principles-lift.md`.
4. **Router**: tabela "quando você estiver…" → arquivo(s). A primeira linha é "escrevendo código comum com tipos simples → nenhum arquivo; as core rules bastam". Máximo de 3 arquivos por linha. Links no formato `references/<arquivo>.md`.
5. **Final check** (uma frase): revisar o resultado contra as core rules e rodar o lint do projeto.
Sem Procedure, Notes, Goal ou checklist separados.

### D4. Lint no lugar do texto
Regras garantidas por lint ficam como um item curto no core ("o lint garante: sem `any`, prefixo `I`, sem imports `../../`, `import type`, sem promises soltas, switch exaustivo, sem `!`; escreva já de acordo"). Aspas e ponto e vírgula saem: o Prettier formata.
`references/tooling-eslint-prettier.md` traz a flat config de referência (`typescript-eslint` com `strictTypeChecked` + regras listadas, `no-restricted-imports` para `../../*`, `@typescript-eslint/naming-convention` para o prefixo `I`) e a configuração do Prettier. É carregada só quando a tarefa é configurar ou revisar o tooling de um projeto. A configuração é montada do zero e revisada pelo usuário na implementação.

### D5. Formato do roteador
| Quando você estiver… | Leia |
|---|---|
| criando um enum | `types-enums.md` |
| criando ou alterando uma interface | `types-interface-generators.md` |
| recebendo dados de fora do sistema | `types-runtime-validation.md`, `types-narrowing-and-unknown.md` |
| … | … |
A tabela usa os nomes de arquivo atuais. A change `typescript-practices-refresh` atualiza as linhas quando fundir ou criar references.

## Risks / Trade-offs

- [Core enxuto demais e o modelo deixa de aplicar uma regra que antes estava repetida] → a verificação final aponta para as core rules, e as regras mecânicas passam a ser garantidas pelo lint.
- [Agente que só lê o frontmatter não carrega a base junto da especializada] → o bloco D1 fica na primeira linha do corpo da especializada, e a `description` da base diz explicitamente que é a camada base.
- [Configuração ESLint de referência diverge da que cada projeto tem] → a reference é um ponto de partida, e a skill sempre segue o lint configurado no projeto.
- [Remover aspas e ponto e vírgula da skill e um projeto ficar sem Prettier] → o usuário confirmou que todos os projetos usam Prettier.

## Migration Plan

Substituição do `SKILL.md`, uma reference nova e a atualização do README. A angular-standards continua funcionando até a change `angular-extends-typescript` remover as cópias. Rollback: reverter o commit.

## Open Questions

- Nenhuma.
