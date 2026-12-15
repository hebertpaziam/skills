## 1. Fonte do que é analisado

- [x] 1.1 `listProjectFiles`: em repositórios git, usar `git ls-files -co --exclude-standard -z` (filtrando binários/minificados); fora do git, o walker com `EXCLUDE_DIRS`. Usar a mesma lista no `detect` e no modo aproximado
- [x] 1.2 Exclusões do scanner: em git, `git ls-files -o -i --exclude-standard --directory -z` convertido em `dir/**`/arquivo, mais os minificados; fora do git, `EXCLUDE_DIRS`
- [x] 1.3 Parser de `sonar-project.properties` (`key=value`, continuação com `\`, comentários) e mesclagem: não sobrescrever as chaves do projeto, somar exclusões, sobrescrever só host/token/projectKey/working dir/scm
- [x] 1.4 Quando as propriedades passarem de 24k caracteres, gravar o `scanner.properties` mesclado e usar `-Dproject.settings`
- [x] 1.5 Testes: `.gitignore` aninhado e negação (repositório git temporário), diretório `build` versionado, mesclagem de propriedades

## 2. Build Java opcional

- [x] 2.1 Novo `scripts/lib/java-build.mjs`: detectar Maven/Gradle e wrapper (incluindo `.cmd`/`.bat` no Windows) e montar o comando conforme o design
- [x] 2.2 `detect` passa a devolver `java: { has_java, binaries, build }`
- [x] 2.3 Flag `--build-java`: executar o build (timeout de 30 min), gravar `meta.java_build` e o resumo do erro
- [x] 2.4 Maven: ler `cp.txt`, remapear `~/.m2/repository` para `/m2`, montar como somente leitura e definir `sonar.java.libraries`
- [x] 2.5 Testes: detecção de wrapper e montagem de comando; remapeamento do classpath

## 3. Modo servidor com scan

- [x] 3.1 `detect` devolve `server: { url, project_key, last_analysis }`; `scan` no modo servidor exige `--publish` ou `--no-scan`
- [x] 3.2 `--publish` com Docker: scanner com `--add-host=host.docker.internal:host-gateway` e reescrita de localhost; espera pela task da execução (reusar o `harden`)
- [x] 3.3 Novo `scripts/lib/scanner-npm.mjs`: `@sonar/scan` em versão fixa em `WORK_ROOT/scanner-npm/` quando não houver Docker; erro acionável sem JRE
- [x] 3.4 Tratar 403 (token sem Execute Analysis) com mensagem acionável
- [x] 3.5 Testes: escolha obrigatória, reescrita de URL

## 4. Coleta exata

- [x] 4.1 Estender `collect()` com as dimensões `directories` e `files`, com fallback para `api/components/tree` quando o facet vier truncado
- [x] 4.2 Conferência final e `meta.truncated = { collected, total }`
- [x] 4.3 Testes com fixtures sintéticas (facet truncado; total conferido)

## 5. Hotspots e relatório

- [x] 5.1 `normalize`: remover a severidade sintética dos hotspots e manter `probability` e `category`
- [x] 5.2 `render`: ordenar por probabilidade/categoria/arquivo/linha e adicionar as colunas Categoria e Probabilidade (pt-BR com ícone)
- [x] 5.3 `render`/Metodologia: resultado do build Java, fonte das exclusões, uso do `sonar-project.properties`, servidor com ou sem publicação
- [x] 5.4 Atualizar os snapshots de render e `references/report-template.md`

## 6. SKILL.md e verificação

- [x] 6.1 `SKILL.md`: perguntas obrigatórias (compilar Java citando o comando; publicar ou usar a última análise no modo servidor) e as novas flags
- [x] 6.2 Smoke test: projeto Maven sem `target/` (aceitar e recusar o build); projeto com `sonar-project.properties` próprio; repositório com `.gitignore` aninhado; servidor com `--no-scan` e `--publish`
- [x] 6.3 `node --test sonarqube-audit/tests/` e `openspec validate complete-sonarqube-analysis --strict`
