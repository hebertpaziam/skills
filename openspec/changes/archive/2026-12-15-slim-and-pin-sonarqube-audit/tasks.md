## 1. Resumo de regras e cobertura do enriquecimento

- [x] 1.1 Mover `RULE_HINTS` para `scripts/lib/rule-hints.mjs` e importar no `render`
- [x] 1.2 Criar `scripts/lib/rules-summary.mjs` e gerar `rules.json` no fim do `scan` (issues + hotspots, ordenado por severidade e contagem, com `known_hint`)
- [x] 1.3 Mudar a saída do `scan` para uma linha JSON `{"issues", "rules"}`
- [x] 1.4 `render`: aviso no stderr de regras sem `como_corrigir` (stdout inalterado)
- [x] 1.5 Testes: tamanho e conteúdo do `rules.json` (limites de 3 mensagens/arquivos, `known_hint`), aviso de cobertura

## 2. Modo aproximado reprodutível

- [x] 2.1 `FALLBACK_DEPS` com versões exatas em `config.mjs`; `ensureToolchain` com verificação de versão, reinstalação e `--ignore-scripts --save-exact`
- [x] 2.2 Criar `scripts/maintenance/gen-sonarjs-map.mjs` (plugin `meta.docs.url` → `Sxxxx`; SonarQube real → severidade/tipo/hotspot/Sonar way) e gerar e versionar `scripts/lib/sonarjs-map.json`
- [x] 2.3 `fallback-eslint.mjs`: config do ESLint gerado a partir das regras `sonar_way` da tabela; classificação pela tabela; regras não mapeadas com `mapped: false` e código extraído da URL
- [x] 2.4 Abortar quando `FALLBACK_DEPS["eslint-plugin-sonarjs"]` ≠ `sonarjs-map.json.plugin_version`
- [x] 2.5 `render`/Metodologia: listar as regras com severidade não mapeada
- [x] 2.6 Testes: versão da tabela igual à fixada; classificação de regra mapeada e não mapeada (com saída do ESLint simulada)

## 3. Remoções

- [x] 3.1 Tirar `addFingerprints` de `normalizeSonar` e movê-lo para `fallback-eslint.mjs`
- [x] 3.2 Remover `lastAnalysisDate` e usar `analysisDates(key, 1)`
- [x] 3.3 Confirmar por `grep` que não sobrou referência e remover `parseGitignore`, `isIgnored`, `globToRegex` e `gitignoreToSonarExclusions`

## 4. SKILL.md e documentação

- [x] 4.1 Reescrever os passos 2 a 4: ler só o `rules.json`; incorporar o `known_hint`; tratar o AVISO do render renderizando de novo uma vez
- [x] 4.2 Remover a seção "Falsos positivos conhecidos" do `SKILL.md`
- [x] 4.3 Documentar em `tests/README.md` (ou no próprio gerador) quando e como regenerar a tabela do modo aproximado

## 5. Verificação

- [x] 5.1 Projeto JS/TS sem Docker: rodar duas vezes e confirmar achados idênticos; conferir as severidades contra um scan Docker do mesmo projeto em uma amostra de regras
- [x] 5.2 Fluxo completo com Docker: o agente lê só o `rules.json` e o relatório sai sem AVISO
- [x] 5.3 `node --test sonarqube-audit/tests/` e `openspec validate slim-and-pin-sonarqube-audit --strict`
