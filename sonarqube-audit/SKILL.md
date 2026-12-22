---
name: sonarqube-audit
description: 'Audita o projeto com o SonarQube Community real (rodando em Docker, ou servidor existente via SONAR_URL/SONAR_TOKEN) e gera um relatório de saúde em Markdown em sonarqube-reports/, com plano de ação em 5 fases e diff persiste/corrigida/nova por issue. Sem Docker, cai num modo APROXIMADO (eslint-plugin-sonarjs, só JS/TS) sinalizado no relatório. Use SOMENTE quando o usuário pedir explicitamente uma auditoria SonarQube.'
---

# SonarQube Audit

A detecção é feita pelo **SonarQube** (não por regex nem por LLM). Os scripts executam a análise, coletam issues e hotspots, comparam com a execução anterior e renderizam o relatório. **O LLM apenas explica regras, sugere correções e escreve o prompt de correção.**

**Idioma do relatório:** pt-BR · **Requisitos:** `node` >= 18 + `docker` (modo principal).

## Quando ativar

Somente com pedido **explícito**: "audit sonarqube", "scan sonarqube", "relatório sonarqube", "verificar violações", "revisar compliance". Pedidos ambíguos ("analisa o projeto", "qualidade do código", "verifica esse código") **não** ativam — pergunte antes.

Se a intenção não for 100% clara, rode `detect` (abaixo) e confirme informando o modo:

> Vou rodar uma auditoria SonarQube neste projeto no modo **{modo}**. {Docker: baixa/sobe o SonarQube Community em Docker (~2–4 GB de RAM; a 1ª execução demora alguns minutos) e mantém um container e volumes `sonarqube-audit-*` no seu Docker entre execuções | Aproximado: sem Docker o resultado é apenas aproximado e só cobre JS/TS}. O relatório vai para `sonarqube-reports/`. Confirma? (sim/não)

Só execute após confirmação explícita.

## Perguntas obrigatórias (mesmo com o pedido explícito)

Duas situações têm efeito colateral e **sempre** exigem pergunta ao usuário antes do `scan`, independentemente de a intenção estar clara. Use o resultado do `detect`:

1. **Java sem bytecode** (`java.binaries = "missing"` e `java.build` preenchido). Compilar executa o build do projeto na máquina do usuário. Pergunte citando o comando exato de `java.build.command`:

   > O projeto Java não está compilado, e sem bytecode o SonarQube perde precisão nas regras semânticas. Posso executar `{java.build.command}` (sem rodar testes) antes do scan? (sim/não)

   Só com "sim" passe `--build-java` ao `scan`. Com "não", rode sem a flag (o relatório registra a limitação). Se `java.build` for `null`, não há como compilar: não pergunte e siga sem a flag.

2. **Modo servidor** (`mode = "server"`). O `scan` recusa rodar sem `--publish` ou `--no-scan`. Pergunte e passe a flag da resposta:

   > Há um SonarQube configurado em `{server.url}`. Posso **publicar uma nova análise** do código atual nele (substitui a análise atual do projeto `{server.project_key}`), ou prefere usar apenas a **última análise existente** (de `{server.last_analysis}`, que pode estar desatualizada)?

   Publicar → `--publish`. Usar a última → `--no-scan`. Nunca publique sem resposta afirmativa.

## Fluxo

`SK` = diretório desta skill (onde está este arquivo). `PROJ` = raiz do projeto. Todos os comandos usam apenas Node.

1. **Detecção** (sempre; base da confirmação e das perguntas obrigatórias): `node SK/scripts/audit.mjs detect PROJ` → `{"mode": "docker|server|approximate", "notes": [...], "java": {"has_java", "binaries": "present|missing|n/a", "build": {"tool", "command", "wrapper"} | null}, "server": {"url", "project_key", "last_analysis"}}` (`java` só com projeto Java fora do modo aproximado; `server` só no modo servidor).
2. **Scan:** `node SK/scripts/audit.mjs scan PROJ [opções]` → imprime uma linha JSON `{"issues": "<caminho>", "rules": "<caminho>"}`. Escolha automática do modo: `SONAR_URL`+`SONAR_TOKEN` (servidor; chave do projeto: `SONAR_PROJECT_KEY` → `sonar.projectKey` do `sonar-project.properties` → derivada) → Docker → aproximado. Opções: `--mode`, `--keep` (mantém o container rodando ao final), `--port N`, `--scanner-timeout <min>` (padrão 60), `--build-java` (só após o "sim" do usuário), `--publish` | `--no-scan` (modo servidor, obrigatório: uma das duas). O scan respeita o `sonar-project.properties` do projeto e, em repositórios git, analisa tudo que o git não ignora.
3. **Enriquecimento (LLM):** leia **somente** o `rules` impresso pelo `scan` (`rules.json`: uma entrada por regra com `name`, `type`, `max_severity`, `count`, `description`, `sample_messages`, `top_files` e, quando existir, `known_hint`) e escreva um JSON de enriquecimento com `como_corrigir` curto em pt-BR para **cada regra presente**, conforme `references/report-template.md`. Regras com `known_hint` têm orientação de falso positivo conhecido: incorpore-a ao `como_corrigir`. Só se faltar contexto consulte o `issues.json` pontualmente ou `api/rules/show`. Não altere contagens, severidades nem a lista de issues.
4. **Render:** `node SK/scripts/audit.mjs render PROJ --issues <issues.json> --enrich <enriquecimento.json>` → grava `sonarqube-reports/<projeto>_<timestamp>.md`. Se o stderr trouxer `AVISO: N regra(s) sem como_corrigir: ...`, complete o enriquecimento dessas regras e rode o `render` de novo (uma vez). O diff corrigida/persiste/nova vem do histórico do próprio SonarQube (nenhum arquivo de estado é criado no projeto); no modo aproximado não há diff.

Salve o JSON de enriquecimento em diretório temporário do sistema (nunca dentro do projeto).

## Regras de ouro

- **O Sonar é a fonte de verdade.** Nunca detecte, adicione, remova ou reclassifique violações por conta própria. Se um alerta parecer falso positivo (ou a regra trouxer `known_hint`), registre isso no `como_corrigir`; não o oculte nem proponha mudança que degrade acessibilidade ou duplique markup.
- **Hotspots não são vulnerabilidades** — o relatório os mostra à parte.
- **Modo aproximado:** o relatório já traz o aviso; nunca descreva esses números como "do SonarQube".
- **Saída no terminal:** nenhum texto intermediário (as perguntas obrigatórias acima, feitas antes do scan, são a única exceção). Ao final, apenas a linha impressa pelo `render` (`Relatório gerado: <arquivo>.md`). Se um script falhar (`ERRO: ...`), emita uma única mensagem com o erro e a ação corretiva.
- Nunca instale nada globalmente; nunca imprima tokens/senhas.

## Limitações conhecidas (já descritas no relatório)

- Community não tem análise de taint; JSP é coberto só pelas regras do plugin Web do Sonar.
- Java sem bytecode perde precisão em regras semânticas — por isso a skill oferece compilar (Maven: bytecode e dependências; Gradle: só o bytecode). Se o usuário recusar, a limitação fica registrada no relatório.
- Docker local: o Elasticsearch embutido roda com as checagens de inicialização ativas e exige `vm.max_map_count >= 262144` no host. Se o servidor não subir por isso, o erro traz o ajuste para WSL2/Linux e para Windows com Docker Desktop.
- Sem permissão no socket do Docker (usuário fora do grupo `docker`) → a skill cai no modo aproximado e avisa.
- `--publish` sem Docker usa o scanner npm (`@sonar/scan`, instalado em diretório temporário), que precisa de um JRE (Java 17+ ou o fornecido por um SonarQube >= 10.6). O token precisa da permissão *Execute Analysis*.

## Operação do SonarQube local (modo Docker)

- **Uma auditoria por vez:** um lock em `~/.config/sonarqube-audit/server.lock` serializa as execuções; uma segunda auditoria aguarda até 10 min e depois falha com mensagem. Lock de processo encerrado é removido automaticamente.
- **Container:** a skill só para o container se foi ela que o iniciou (e sem `--keep`). Se `SONAR_IMAGE` mudar em `scripts/lib/config.mjs`, o container é recriado com a nova imagem preservando os volumes (o Sonar migra o banco; rebaixar versão exige apagar os volumes).
- **Chave do projeto:** `<nome-da-pasta>-<hash do caminho>`; pastas homônimas não compartilham histórico. Projetos auditados antes dessa regra ficam órfãos no Sonar local (sem efeito); para limpar, apague-os pela UI (`--keep` deixa o servidor no ar) ou via `api/projects/delete`.
- **Tokens:** cada execução usa um token próprio e o revoga ao final.
- **Cache do scanner:** volume `sonarqube-audit-scanner-cache` (plugins de análise); pode ser removido a qualquer momento com `docker volume rm`.

## Efeitos colaterais (modo Docker)

Além do relatório em `sonarqube-reports/`, o modo Docker deixa estes recursos na máquina:

- **Docker:** container `sonarqube-audit-server`, rede `sonarqube-audit-net` e volumes `sonarqube-audit-data`, `sonarqube-audit-extensions`, `sonarqube-audit-logs` e `sonarqube-audit-scanner-cache`. Os volumes persistem entre execuções.
- **Somente nesse SonarQube local criado pela skill:** troca da senha padrão do `admin` (a senha gerada fica em `~/.config/sonarqube-audit/`), criação do projeto da auditoria e geração/revogação dos tokens da própria skill (`sonarqube-audit-*`).
- **Modo servidor (`SONAR_URL`):** nada disso é feito. A skill usa o token fornecido e só publica uma análise com `--publish`, após confirmação.

Para remover tudo:

```
docker rm -f sonarqube-audit-server
docker network rm sonarqube-audit-net
docker volume rm sonarqube-audit-data sonarqube-audit-extensions sonarqube-audit-logs sonarqube-audit-scanner-cache
rm -r ~/.config/sonarqube-audit
```
