## 1. Contrato e core

- [x] 1.1 Reescrever o frontmatter `description` da `typescript-standards` com o papel de camada base para qualquer código TypeScript
- [x] 1.2 Escrever a seção "Scope & layering": o que a base cobre, o bloco de extensão esperado das skills especializadas, a tabela de regras fixas × pontos de extensão e a regra de precedência, sem citar framework
- [x] 1.3 Escrever as core rules sem duplicação, incluindo LIFT em uma linha, a regra `Generator`/`Factory`/`Builder` e o item único de regras garantidas pelo lint; remover aspas e ponto e vírgula
- [x] 1.4 Remover as seções When to Load, Composition, Do Not Load, When to Use, Goal, Integration, Procedure, Quality Checklist e Notes
- [x] 1.5 Escrever o roteador em tabela tarefa → arquivo (máximo de 3 por linha, primeira linha "nenhum arquivo"), com links `references/<arquivo>.md`
- [x] 1.6 Escrever a verificação final em uma frase (core rules + lint do projeto)

## 2. Lint

- [x] 2.1 Criar `references/tooling-eslint-prettier.md` com flat config typescript-eslint (`strictTypeChecked` + regras do core) e configuração Prettier, com uma tabela regra da skill → regra ESLint
- [x] 2.2 Incluir a linha do roteador para tooling, só para configuração ou revisão do tooling

## 3. Documentação

- [x] 3.1 Atualizar "How They Compose" e o diagrama do `README.md`: base TypeScript, Angular estendendo, React/Vue/Node.js como futuras, git-commit e sonarqube-audit como skills de fluxo de trabalho
- [x] 3.2 Atualizar a linha da `typescript-standards` no catálogo e a contagem de references

## 4. Verificação

- [x] 4.1 Conferir que nenhum framework é citado na `typescript-standards` (`grep -niE 'angular|react|vue|node'`)
- [x] 4.2 Conferir que todos os links do roteador resolvem para arquivos existentes
- [x] 4.3 Rodar um cenário com um subagente que recebe só a skill: criar um enum e uma interface com generator, e conferir se ele lê só as references indicadas e segue as core rules
- [x] 4.4 Rodar `openspec validate typescript-base-layer`
