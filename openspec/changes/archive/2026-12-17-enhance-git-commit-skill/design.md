## Context

`git-commit/SKILL.md` tem ~130 linhas: tabela de tipos, exemplo de breaking change, um fluxo linear (diff → stage → mensagem → commit), boas práticas e um protocolo de segurança. Não há `references/` nem scripts. As regras existem só como texto, nada obriga a mensagem gerada a segui-las, e o histórico do próprio repositório tem commits que as violam (ver proposal).

O repositório declara que as skills são **agnósticas de agente** e **econômicas em tokens** (referências carregadas sob demanda). A `sonarqube-audit` já segue esse padrão com `SKILL.md` curto + `references/`.

O OpenSpec está instalado neste repositório (`openspec/`, CLI `openspec`), e o agente atual tem a skill `openspec-archive-change`, que já faz a checagem de artefatos/tasks, o sync de delta specs e as confirmações.

## Goals / Non-Goals

**Goals:**
- Nenhuma mensagem fora do padrão chega ao `git commit` sem ser corrigida.
- Diffs com assuntos misturados viram commits separados, com plano confirmado pelo usuário.
- Problemas óbvios (segredos, conflitos, debug esquecido) são pegos antes do commit.
- Changes OpenSpec concluídas são lembradas no commit, arquivadas só com confirmação e em commit próprio.
- Continuar agnóstica de agente e barata em tokens num repositório sem OpenSpec.

**Non-Goals:**
- Push, abertura de PR, changelog, versionamento.
- Script determinístico de preflight (fica para um change futuro, se as checagens textuais se mostrarem pouco confiáveis).
- Instalar ou configurar commitlint/husky no repositório do usuário.
- Reescrever commits já existentes (rebase, amend de commits enviados).

## Decisions

### D1. Pipeline em fases com um único ponto de confirmação
Fases: **0 Contexto → 1 Preflight → 2 Plano → 3 Commit**. A confirmação do usuário fica concentrada no fim da fase 2: o plano mostra os commits, os arquivos de cada um, as mensagens propostas, os avisos do preflight e as perguntas pendentes (branch, archive). Assim o usuário responde uma vez, não a cada fase.
Exceção: achados **bloqueantes** do preflight (segredo, marcador de conflito) interrompem antes do plano.
*Alternativa descartada:* perguntar em cada fase. Seria cansativo num commit simples.

### D2. Divisão só quando o diff mistura assuntos
Padrão: um commit. A skill só propõe vários commits quando identifica grupos sem relação entre si. Sinais usados, em `references/splitting.md`:
- tipos diferentes que não dependem um do outro (ex.: `fix` num módulo e `docs` sem relação);
- scopes/módulos de topo diferentes;
- artefatos de uma change OpenSpec arquivada misturados à implementação de outra coisa.
Um teste que acompanha o código que testa **fica no mesmo commit** (não é assunto separado). Em caso de dúvida, não dividir.
Quando a divisão exige separar trechos do mesmo arquivo, a skill usa staging por arquivo; se não for possível sem `git add -p` interativo, mantém o arquivo inteiro num commit e explica no plano.
*Alternativa descartada:* sempre dividir por scope. Gera commits demais em mudanças coesas.

### D3. Configuração do repositório tem prioridade sobre as regras da skill
Ordem: `commitlint.config.*` / `.commitlintrc*` / `package.json#commitlint` / `.czrc` → convenções aprendidas do `git log` (scopes usados, idioma) → regras padrão de `references/message-rules.md`. A skill **lê** a configuração e aplica `type-enum`, `scope-enum`, `header-max-length` e `subject-case` quando presentes; não executa o commitlint (o hook do repositório faz isso, se existir).
*Alternativa descartada:* rodar `npx commitlint`. Depende de Node/rede e duplica o hook.

### D4. Validação da mensagem antes do commit
Checklist determinístico em `references/message-rules.md`: tipo na lista permitida; formato `type(scope)!: subject`; assunto ≤ 72 (ou o `header-max-length` do repositório); primeira letra minúscula; imperativo; sem ponto final; linha em branco antes do body; `!` ⇔ footer `BREAKING CHANGE:` coerentes (se houver um, a skill acrescenta o outro ou pergunta). A mensagem que falha é corrigida e revalidada antes do `git commit`.

### D5. Preflight: bloquear, avisar ou oferecer
| Achado | Tratamento |
|---|---|
| Arquivo ou conteúdo com cara de segredo (`.env*`, `*.pem`, `id_rsa`, `credentials.json`, `AKIA…`, `-----BEGIN … PRIVATE KEY`, `ghp_…`) | **Exclui**: sai do conjunto de candidatas (sem imprimir o conteúdo); o resto segue; volta só com liberação explícita |
| Marcadores de conflito (`<<<<<<<`, `>>>>>>>`) | **Encerra** a execução antes do plano, reportando todos os achados de uma vez |
| `console.log`, `debugger`, `print(`, `fmt.Println` **adicionados** no diff | Avisa no plano |
| Arquivo > 1 MB ou binário novo | Avisa no plano |
| Branch atual é `main`/`master` | Avisa e **oferece** criar branch (nome derivado do plano); não bloqueia |
As checagens rodam sobre as **linhas adicionadas** do diff, não no repositório inteiro, para não acusar código antigo. Sem nada no stage, o conjunto de candidatas inclui os arquivos não rastreados (ajuste após os cenários de teste: o `git diff` sozinho não os via).

### D6. Integração com OpenSpec em referência própria, carregada só se `openspec/` existir
`SKILL.md` tem uma única linha condicional: "se `openspec/` existir, carregue `references/integrations/openspec.md`". Repositórios sem OpenSpec não pagam esses tokens. O diretório `integrations/` deixa espaço para outras integrações no mesmo formato.

### D7. Archive em commit próprio, com confirmação e delegação condicional
Fluxo dentro da fase 2:
1. `openspec list --json` → changes ativas.
2. Para cada change cujos arquivos (`openspec/changes/<name>/`) ou cujo escopo descrito na proposal aparecem no diff: usar o nome como contexto do scope/body e acrescentar o footer `OpenSpec: <name>`.
3. Contar `- [ ]` vs `- [x]` no `tasks.md`. Pendentes → só avisa no plano. Todas concluídas → o plano inclui a pergunta "arquivar `<name>`?".
4. Se o usuário aceitar: primeiro os commits de implementação, **depois** o archive e um commit separado `docs(openspec): archive <name>` contendo a pasta movida e as specs atualizadas.
5. Como arquivar: se o agente tiver uma skill de archive do OpenSpec, delegar a ela (ela cuida do sync das specs e das próprias confirmações); caso contrário, rodar `openspec archive <name>` **sem `-y`**, para que o CLI faça a própria confirmação.
Nunca arquivar sem resposta afirmativa, e nunca juntar o archive a um commit de implementação.
*Alternativa descartada:* arquivar antes e incluir no mesmo commit. Foi o que gerou o `8e33f8b`.

### D8. Referência de issue a partir da branch
Padrões reconhecidos no nome da branch: `ABC-123` (Jira/Linear) e `#123` / `123-` no início do segmento após `/` (GitHub). O resultado vira footer `Refs: <id>`. Se a mensagem já referencia uma issue, não duplica.

### D9. Compatibilidade de uso
`/commit` continua sendo a entrada. Argumentos livres (tipo, scope, descrição) continuam aceitos como sobrescritas. Num diff coeso sem achados, o fluxo tem só um passo a mais que hoje: confirmar o plano de um commit.

## Risks / Trade-offs

- [Heurística de divisão errada] → padrão conservador (na dúvida, não dividir) e o plano sempre pode ser ajustado ou trocado por "commit único".
- [Falso positivo de segredo bloqueia o commit] → o bloqueio mostra o trecho e aceita liberação explícita do usuário para aquele arquivo.
- [Configuração commitlint em JS dinâmico que não dá para ler como texto] → aplicar só o que for legível e avisar que o hook do repositório tem a palavra final.
- [Mais tokens por commit] → `SKILL.md` curto; referências carregadas conforme a fase precisa; integração OpenSpec só quando aplicável.
- [Archive falha no meio, por exemplo validação do OpenSpec] → os commits de implementação já foram feitos; o erro é mostrado e nenhum commit de archive é criado.
- [Delegar a outra skill pode não ser portável] → delegação condicional com o CLI como alternativa garantida.

## Migration Plan

Substituição direta do `SKILL.md` e adição de `references/`. Sem estado persistente. Rollback: reverter o commit.

## Open Questions

- Idioma das mensagens: seguir o idioma predominante no `git log` (padrão proposto) ou fixar inglês? O design adota o `git log`, com inglês quando não houver histórico.
