## Why

A skill `git-commit` é um template genérico de Conventional Commits: um único `SKILL.md`, sem regras verificáveis e sem ligação com o fluxo de trabalho do repositório. O histórico mostra o efeito disso:

- `8e33f8b` juntou **4 changes OpenSpec arquivadas** e a implementação num único commit de 58 arquivos.
- Há mensagens que violam as próprias regras da skill: tipo inválido (`doc:`), commit sem tipo (`Add TypeScript…`) e assunto com ~250 caracteres e verbo capitalizado (`feat: Optimize audit templates…`).
- A skill promete "intelligent staging", mas não diz como agrupar mudanças.
- Changes OpenSpec concluídas não são lembradas no momento do commit e acabam arquivadas de forma tardia ou misturadas à implementação.

## What Changes

- O fluxo da skill passa a ser um pipeline em fases que **termina no commit** (sem push nem PR):
  0. **Contexto**: lê a configuração de commit do repositório (`commitlint`, `.czrc`), que tem prioridade sobre as regras da skill; aprende os scopes já usados no `git log`; extrai a referência de issue do nome da branch; detecta se o projeto usa OpenSpec.
  1. **Preflight**: procura segredos, marcadores de conflito, instruções de debug novas e arquivos grandes ou binários; avisa quando o commit for na `main`/`master` e oferece criar uma branch, sem bloquear.
  2. **Plano**: divide em vários commits **somente quando o diff mistura assuntos não relacionados**; caso contrário, um commit único. O plano é mostrado e confirmado antes da execução.
  3. **Commit**: gera a mensagem e a **valida** (tipo válido, assunto ≤ 72 caracteres, verbo em minúscula e no imperativo, `!` coerente com o footer `BREAKING CHANGE`) antes de rodar `git commit`, respeitando os hooks do repositório.
- Integração com OpenSpec, carregada sob demanda apenas quando `openspec/` existe: relaciona o diff às changes ativas (scope, body e footer `OpenSpec: <name>`), avisa sobre tasks pendentes e, com todas as tasks concluídas, **pergunta antes de arquivar**. O archive vai num commit próprio (`docs(openspec): archive <name>`) e é feito pela skill de archive do OpenSpec, se o agente tiver uma, ou por `openspec archive <name>` sem `-y`.
- O conteúdo passa a seguir o padrão de carregamento sob demanda do repositório: `SKILL.md` enxuto e `references/` com regras de mensagem, preflight, divisão e integrações.
- Fora do escopo: push, abertura de PR, geração de changelog e um script determinístico de preflight (possível evolução futura).

## Capabilities

### New Capabilities
- `commit-workflow`: o pipeline em fases (contexto, preflight, plano, commit), a coleta de contexto do repositório, a regra de divisão só para diffs com assuntos misturados e a confirmação do plano.
- `commit-preflight`: as checagens executadas antes do commit e como cada achado é tratado (bloquear, avisar, oferecer ação).
- `commit-message-rules`: o formato e as regras de validação da mensagem, incluindo a precedência da configuração do repositório.
- `commit-openspec-integration`: a detecção de changes ativas, a ligação do diff a elas e o archive confirmado em commit próprio.

### Modified Capabilities
<!-- Nenhuma: as specs existentes são da sonarqube-audit. -->

## Impact

- Código: `git-commit/SKILL.md` (reescrito).
- Novo: `git-commit/references/message-rules.md`, `git-commit/references/preflight.md`, `git-commit/references/splitting.md`, `git-commit/references/integrations/openspec.md`.
- Documentação: linha da skill no catálogo e diagrama de composição no `README.md` (nova relação com o OpenSpec).
- Compatibilidade: o uso atual (`/commit` com commit único) continua funcionando; a única mudança perceptível num diff coeso é a confirmação do plano e as checagens de preflight.
- Agnóstico de agente: nenhuma instrução depende de uma ferramenta específica do Claude Code; a delegação para outra skill é condicional, com o CLI do OpenSpec como alternativa.
