## Why

Três problemas restam depois de `harden` e `complete`:

1. **Custo de tokens.** O LLM lê o `issues.json` inteiro, que tem milhares de issues em projetos legados, só para escrever um texto por **regra**. Se ele esquecer uma regra, o relatório cai em silêncio no texto genérico "Consulte a regra…".
2. **Modo aproximado não reprodutível.** O `npm install` não fixa versões, então o mesmo código dá resultados diferentes ao longo do tempo. A tabela de 24 regras feita à mão transforma todas as outras regras em `MAJOR` com id ESLint. O conjunto de regras ativas (`recommended` do plugin) não é o perfil "Sonar way". O modo continua existindo porque pode vir a ser usado.
3. **Código morto e duplicado** que sobrou das versões anteriores.

## What Changes

- **`rules.json` compacto para o LLM.** O `scan` gera, ao lado do `issues.json`, um resumo por regra: chave, nome, tipo, severidade máxima, ocorrências, descrição curta, até 3 mensagens distintas de exemplo, até 3 arquivos mais afetados e, quando existir, a orientação de falso positivo conhecido. O `scan` passa a imprimir um JSON `{ "issues": "<caminho>", "rules": "<caminho>" }`. O `SKILL.md` passa a mandar ler **somente** o `rules.json`.
- **O `render` avisa regras sem enriquecimento.** Ele lista no stderr as regras presentes sem `como_corrigir`. O `SKILL.md` instrui o agente a completar o enriquecimento e renderizar de novo uma vez.
- **Modo aproximado reprodutível (opção B).**
  - Versões exatas de `eslint`, `eslint-plugin-sonarjs`, `typescript-eslint` e `typescript` em `config.mjs`, instaladas com `--ignore-scripts`. Um toolchain com versão diferente é reinstalado.
  - Tabela `scripts/lib/sonarjs-map.json` **gerada** por um script de manutenção (`scripts/maintenance/gen-sonarjs-map.mjs`) que sobe o SonarQube real e lê as regras JS/TS (código `Sxxxx`, severidade, tipo, hotspot e se pertence ao perfil "Sonar way"). A correspondência entre o nome ESLint e o código vem do `meta.docs.url` de cada regra do plugin.
  - O ESLint passa a ativar exatamente as regras do "Sonar way" presentes na tabela.
  - Uma regra sem mapeamento é **sinalizada** (`mapped: false`) e listada na Metodologia, em vez de virar `MAJOR` em silêncio.
- **Remoções e fonte única:**
  - `addFingerprints` deixa de ser aplicado no modo SonarQube (fica só no aproximado, onde gera a chave).
  - `SonarClient.lastAnalysisDate` (duplica `analysisDates`).
  - O parser próprio de `.gitignore` e `gitignoreToSonarExclusions`, substituídos pelo git em `complete-sonarqube-analysis`.
  - A orientação sobre falsos positivos (ex.: `Web:S5256`) passa a viver só em `render.mjs` (`RULE_HINTS`) e chega ao LLM pelo `rules.json`. A seção duplicada sai do `SKILL.md`.

## Capabilities

### New Capabilities
<!-- Nenhuma. -->

### Modified Capabilities
- `sonar-analysis-engine`: novo artefato `rules.json` e nova saída do `scan`.
- `audit-report`: o LLM trabalha a partir do `rules.json`; o render avisa regras sem enriquecimento.
- `sonar-fallback-mode`: versões fixas, tabela de regras gerada pelo SonarQube real, perfil "Sonar way" e sinalização de regras sem mapeamento.

## Impact

- Código: `scripts/audit.mjs`, `scripts/lib/fallback-eslint.mjs`, `scripts/lib/config.mjs`, `scripts/lib/normalize.mjs`, `scripts/lib/sonar-api.mjs`, `scripts/lib/util.mjs`, `scripts/lib/render.mjs`.
- Novos arquivos: `scripts/lib/sonarjs-map.json` (gerado e versionado), `scripts/maintenance/gen-sonarjs-map.mjs`, `scripts/lib/rules-summary.mjs`.
- `SKILL.md`: passos 2 a 4 reescritos (ler o `rules.json`, tratar o aviso do render) e remoção da seção de falsos positivos.
- Manutenção: atualizar o plugin exige rodar o script de geração (precisa de Docker) e versionar a tabela nova.
- Dependência de ordem: aplicar depois de `complete-sonarqube-analysis` (a remoção do parser de `.gitignore` depende da troca pelo git).
