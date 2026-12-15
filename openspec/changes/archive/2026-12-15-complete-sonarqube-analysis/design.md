## Context

Depois de `harden-sonarqube-audit`, a skill tem a chave de projeto estável, o lock, os timeouts e uma suíte de testes. Este change amplia **o que** é analisado e **como** é coletado. O critério do usuário é: completude acima de velocidade, e sempre perguntar antes de ações com efeito colateral.

Fatos relevantes do código atual:
- O scanner roda com `WORKDIR /usr/src`, então já lê o `sonar-project.properties` do projeto. Mas `-Dsonar.sources=.` e `-Dsonar.exclusions=...` na linha de comando têm precedência e **apagam** a configuração do projeto, incluindo os ajustes do time.
- `sonar.scm.disabled=true` é intencional: com SCM ligado, o Sonar retroage a `creationDate` de issues novas em código antigo para a data do blame, o que quebraria o diff baseado em `creationDate`. Isso continua assim.
- `collect()` particiona por severidade, tipo, regra e `files` usando facets, que têm tamanho limitado.

## Goals / Non-Goals

**Goals:**
- Analisar exatamente o que o time considera código: git e `sonar-project.properties`.
- O modo servidor refletir o código atual quando o usuário quiser.
- Java com bytecode e bibliotecas sempre que o usuário autorizar.
- A coleta conferida contra o total do Sonar.

**Non-Goals:**
- Classpath de bibliotecas para Gradle (só o bytecode; fica como questão em aberto).
- Cobertura de testes (relatórios lcov/jacoco). Não afeta issues.
- Branches e pull requests (a edição Community não suporta).

## Decisions

### D1. Modo servidor exige escolha explícita
`scan` no modo `server` sem `--publish` nem `--no-scan` termina com `ERRO: modo servidor exige --publish (publica uma nova análise em <SONAR_URL>) ou --no-scan (usa a última análise de <data>)`. O `detect` devolve `server: { url, project_key, last_analysis }` para o agente montar a pergunta. Isso torna impossível publicar sem passar pela pergunta e também impossível ler dados desatualizados sem saber.
Publicação:
- Com Docker disponível: imagem do scanner na rede padrão. Se a `SONAR_URL` apontar para `localhost`/`127.0.0.1`, ela é reescrita para `host.docker.internal` com `--add-host=host.docker.internal:host-gateway`.
- Sem Docker: `@sonar/scan` fixado em **4.3.5** (a linha 5.x exige Node >= 22.12; a skill suporta Node >= 18), instalado com `--ignore-scripts` instalado em `WORK_ROOT/scanner-npm/` (mesmo padrão do toolchain do ESLint). Ele baixa o JRE do próprio servidor (SonarQube >= 10.6) ou usa o Java local. Se não houver nenhum dos dois, aborta com a ação corretiva.
- O token precisa da permissão *Execute Analysis*. Um 403 vira uma mensagem acionável.
*Alternativa descartada:* publicar por padrão. Isso substituiria silenciosamente a análise do CI num servidor compartilhado.

### D2. Exclusões: git + projeto, somadas
- **Repositório git** (`git rev-parse --is-inside-work-tree`): ignorados = `git ls-files -o -i --exclude-standard --directory -z`. Os diretórios viram `dir/**` e os arquivos viram o próprio caminho. Esse é o resultado exato do git, incluindo `.gitignore` aninhados, negações e `.git/info/exclude`. Os padrões fixos de minificados (`*.min.js` etc.) continuam valendo.
- **Fora do git:** `EXCLUDE_DIRS` como hoje, e o parser próprio de `.gitignore` deixa de ser usado. A remoção dele fica para `slim-and-pin`.
- **`sonar-project.properties` do projeto:** um parser simples (`key=value`, continuação com `\`, comentários `#`/`!`) lê o arquivo. A skill **não** passa `sonar.sources` se o projeto o definir. `sonar.exclusions` final = exclusões do projeto ∪ exclusões da skill. As chaves `sonar.issue.ignore.*`, `sonar.tests`, `sonar.test.*`, `sonar.cpd.*` e `sonar.java.*` do projeto não são tocadas. A skill só sobrescreve `sonar.host.url`, `sonar.token`, `sonar.projectKey` (no modo Docker), `sonar.working.directory`, `sonar.scm.disabled` e `sonar.sourceEncoding` (este último só se ausente).
- **Limite de linha de comando** (Windows tem cerca de 32k caracteres): se as propriedades somarem mais de 24k, a skill grava um `scanner.properties` mesclado (projeto + skill) em `WORK_ROOT/<key>/` e usa `-Dproject.settings`.
- `detect` e o modo aproximado passam a usar a mesma lista de arquivos (git ou walker), de modo que contagens e análise coincidam.
- `node_modules`, `bower_components`, `.git` e `sonarqube-reports` são **sempre** excluídos, mesmo no modo git (protege contra repositórios que versionam dependências e contra a skill analisar os próprios relatórios). Os demais diretórios padrão (`vendor`, `dist`, `build`, `target`, `.angular`, `coverage`) só valem fora do git: dentro do git, um `build/` versionado é código e é analisado.
- Entradas ignoradas pelo git que contêm `,`, `*` ou `?` não viram glob (quebrariam `sonar.exclusions`) e são contadas como puladas.
*Alternativa descartada:* uma lista explícita de `sonar.inclusions`. Seria enorme e mudaria a semântica de `sonar.sources`.

### D3. Build Java opcional
- `detect` → `java: { has_java, binaries: "present"|"missing", build: { tool: "maven"|"gradle", command, wrapper } | null }`.
- Comandos:
  - Maven: `./mvnw` (ou `mvn`) `-q -B -DskipTests compile dependency:build-classpath -Dmdep.outputFile=<tmp>/cp.txt`.
  - Gradle: `./gradlew` (ou `gradle`) `-q classes` (a task `classes` não depende de `test`, então `-x test` é desnecessário).
  - O wrapper tem preferência. No Windows, a skill usa `mvnw.cmd`/`gradlew.bat`.
- Descoberta de bytecode: varredura limitada em profundidade que só aceita diretórios contendo `.class` (`target/classes`, `build/classes/java/main` etc.), cobrindo projetos multi-módulo; todos entram em `sonar.java.binaries`.
- O build roda no host, no diretório do projeto, com timeout de 30 min. A saída vai para o log e o erro é resumido.
- Bibliotecas (Maven): os caminhos do `cp.txt` dentro de `~/.m2/repository` são remapeados para `/m2/...`, com `~/.m2/repository` montado como somente leitura no scanner. Caminhos fora dele são ignorados e contados no log.
- Resultado em `meta.java_build`: `"not_needed" | "skipped" | "success" | "failed"`, mais um resumo do erro. A Metodologia exibe esse valor.
- O SKILL.md exige perguntar **sempre** que `binaries = missing` e `build != null`, citando o comando exato. Se o usuário recusar, a skill segue sem `--build-java` (como hoje, com o aviso).

### D4. Coleta exata
A ordem de partição é: severidades → tipos → regras → diretórios → arquivos. Para cada dimensão, se a soma dos valores do facet for menor que o total da consulta (facet truncado), a skill enumera via `api/components/tree` (qualificadores `DIR` e depois `FIL`, paginado) e consulta por `directories`/`files`. Ao final, compara `byKey.size` com `total`: se forem diferentes, `meta.truncated = { collected, total }` e o relatório mostra os dois números. Os testes usam fixtures sintéticas (do `harden`).

### D5. Hotspots
`normalize` deixa de gerar o campo `severity` dos hotspots e mantém `probability` e `category`. O render ordena por probabilidade (HIGH > MEDIUM > LOW), depois categoria, arquivo e linha, e exibe as colunas `# | Arquivo | Linha | Regra | Categoria | Probabilidade | Descrição`, com a probabilidade em pt-BR (Alta/Média/Baixa) e ícone.

## Risks / Trade-offs

- [Build do usuário com efeitos colaterais (plugins Maven, downloads, geração de código)] → Sempre com confirmação, sem testes, com timeout e erro resumido. A recusa mantém o comportamento atual.
- [`--publish` substitui a análise do CI no servidor (Community tem uma branch só)] → A pergunta do SKILL.md diz isso explicitamente, e o padrão nunca é publicar.
- [A contagem muda depois da troca das exclusões] → Esperado; a Metodologia registra a fonte das exclusões (git ou padrão) e se o `sonar-project.properties` foi usado.
- [`host.docker.internal` não resolve em Docker antigo no Linux] → `--add-host=host.docker.internal:host-gateway` resolve no Docker 20.10+. Em versões anteriores, a skill usa o fallback `@sonar/scan`.
- [Servidor local escutando só em `127.0.0.1` do host] → o container chega ao host pela interface do gateway, não pelo loopback; nesse caso o scan Docker não conecta. Ação: publicar a porta em `0.0.0.0` (ou na interface do Docker) ou usar o scanner npm. Validado no smoke test com porta publicada pelo Docker.
- [`@sonar/scan` sem JRE disponível] → Mensagem acionável: instalar Java 17+ ou usar Docker.

## Open Questions

- Classpath de dependências para Gradle (exigiria um init script). Fica fora do escopo por ora.
