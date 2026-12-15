## Why

O usuário quer a auditoria **completa**, mesmo que demore mais. Hoje a skill deixa coisas de fora ou analisa com menos fidelidade do que o SonarQube permite:

- O modo servidor não faz scan e lê a última análise do servidor, que pode estar desatualizada.
- As exclusões fixas (`build/`, `vendor/`, `dist/`, `target/`) e um parser próprio de `.gitignore` decidem o que é analisado. Além disso, o `-Dsonar.exclusions` passado pela skill **sobrescreve** as exclusões e o `sonar.sources` definidos no `sonar-project.properties` do projeto.
- Projetos Java são analisados sem bytecode e sem bibliotecas, sem oferecer a compilação.
- A coleta acima de 10.000 issues pode ficar incompleta.
- Os hotspots recebem uma severidade inventada a partir da probabilidade.

## What Changes

- **Modo servidor com scan.** No modo `server`, a skill passa a exigir uma escolha explícita: `--publish` (roda o scanner e publica uma análise nova no servidor) ou `--no-scan` (lê a última análise, como hoje). O agente sempre pergunta ao usuário, porque publicar altera o histórico de um servidor compartilhado. O scanner usa a imagem Docker quando o Docker está disponível; caso contrário, usa `@sonar/scan` (npm, versão fixa) instalado no diretório temporário.
- **Fonte única do que é analisado.** Em repositórios git, os caminhos ignorados vêm do próprio git (`git ls-files -o -i --exclude-standard --directory`). Fora do git, valem as exclusões fixas. O `sonar-project.properties` do projeto é respeitado: `sonar.sources`, `sonar.tests`, `sonar.exclusions`, `sonar.issue.ignore.*` e as demais chaves de análise não são sobrescritos, e as exclusões da skill são **somadas** às do projeto.
- **Compilação Java opcional, sempre com pergunta.** O `detect` informa se há projeto Java sem bytecode e qual comando de build usaria (wrapper `mvnw`/`gradlew` primeiro). O agente **sempre pergunta** antes de compilar. Com `--build-java`, a skill compila sem rodar testes e, no Maven, também coleta o classpath de dependências para `sonar.java.libraries`. Se o build falhar, a análise continua sem bytecode e o relatório registra a falha.
- **Coleta exata acima de 10k.** O particionamento passa a ir até diretório e arquivo, com enumeração por `api/components/tree` quando um facet vier truncado. A soma coletada é conferida contra o total do Sonar.
- **Hotspots sem severidade inventada.** A ordenação passa a usar `vulnerabilityProbability` (HIGH > MEDIUM > LOW) e o relatório ganha a coluna Categoria (`securityCategory`).

## Capabilities

### New Capabilities
<!-- Nenhuma. -->

### Modified Capabilities
- `sonar-analysis-engine`: seleção de modo (scan no modo servidor com escolha explícita), execução do scanner (git como fonte das exclusões, respeito ao `sonar-project.properties`, build Java opcional) e coleta paginada exata.
- `audit-report`: hotspots ordenados por probabilidade e com categoria; a metodologia passa a registrar o resultado do build Java e o modo servidor com ou sem publicação.
- `audit-skill-invocation`: confirmações obrigatórias antes de ações com efeito colateral (publicar no servidor e compilar o projeto).

## Impact

- Código: `scripts/audit.mjs` (flags `--publish`, `--no-scan`, `--build-java`; saída do `detect`), `scripts/lib/docker.mjs` (propriedades do scanner, montagem do `~/.m2`), `scripts/lib/sonar-api.mjs` (particionamento), `scripts/lib/util.mjs` (listagem via git), novo `scripts/lib/java-build.mjs`, novo `scripts/lib/scanner-npm.mjs`, `scripts/lib/normalize.mjs`, `scripts/lib/render.mjs`.
- `SKILL.md`: novas perguntas obrigatórias (publicar no servidor e compilar Java).
- Comportamento: a contagem de issues tende a **mudar** (para mais ou para menos), porque o que é analisado passa a coincidir com o git e com a configuração do projeto. Compilar executa o build do usuário na máquina dele, sempre com confirmação.
- Dependência de ordem: aplicar depois de `harden-sonarqube-audit` (usa a chave do projeto no modo servidor, os testes e a espera correta pela task).
