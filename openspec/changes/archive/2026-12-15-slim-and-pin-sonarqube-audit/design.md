## Context

Hoje o passo 3 do `SKILL.md` manda o LLM ler o `issues.json` (campos `issues`, `hotspots` e `rules`). O enriquecimento é feito **por regra**, então o LLM só precisa de uma linha por regra; ler milhares de issues é desperdício. O `validateEnrich` não confere a cobertura.

O modo aproximado (`fallback-eslint.mjs`) instala `eslint@^9 eslint-plugin-sonarjs typescript-eslint typescript` sem versão fixa, ativa `sonarjs.configs.recommended` e mapeia 24 regras à mão. Em `eslint-plugin-sonarjs` v2+, cada regra tem `meta.docs.url` apontando para o rspec, de onde sai o código `Sxxxx`.

## Goals / Non-Goals

**Goals:**
- O custo em tokens do enriquecimento passa a depender do número de regras, não do número de issues.
- Nenhuma regra fica sem enriquecimento sem que alguém perceba.
- O modo aproximado dá o mesmo resultado para o mesmo código, e as severidades vêm do SonarQube.
- Menos código e uma única fonte para a orientação de falso positivo.

**Non-Goals:**
- Fazer o modo aproximado cobrir Java, JSP ou HTML.
- Atualizar automaticamente as versões fixas do plugin.

## Decisions

### D1. `rules.json`
Gerado por `scripts/lib/rules-summary.mjs` no fim do `scan`, a partir dos mesmos dados do `issues.json`:
```json
{ "rules": [ {
  "rule": "java:S2095", "name": "...", "type": "BUG", "max_severity": "CRITICAL",
  "count": 12, "hotspot": false,
  "description": "<= 600 caracteres",
  "sample_messages": ["até 3 mensagens distintas"],
  "top_files": [{"file": "src/A.java", "count": 5}],
  "known_hint": "texto de RULE_HINTS, se houver"
} ] }
```
O arquivo é ordenado por severidade máxima e depois por contagem, e inclui também as regras dos hotspots (`hotspot: true`). A saída do `scan` passa a ser uma linha JSON `{"issues": "...", "rules": "..."}`.
`RULE_HINTS` sai de `render.mjs` para `scripts/lib/rule-hints.mjs`, de onde é lido pelo `render` (texto padrão) e pelo `rules-summary` (`known_hint`). É a fonte única.

### D2. Aviso de cobertura no render
Depois de `validateEnrich`, o render calcula as regras presentes (issues + hotspots) sem `como_corrigir`. Se houver alguma, escreve no stderr `AVISO: N regra(s) sem como_corrigir: <lista>` e grava o relatório normalmente, com o texto padrão. O `SKILL.md` instrui: "se aparecer o AVISO, complete o enriquecimento para essas regras e rode o `render` de novo (uma vez)". O stdout continua sendo só `Relatório gerado: ...`.
*Alternativa descartada:* falhar o render. Um relatório com o texto padrão ainda é útil, e falhar travaria o fluxo.

### D3. Versões fixas do toolchain aproximado
`config.mjs` → `FALLBACK_DEPS = { eslint: "<x.y.z>", "eslint-plugin-sonarjs": "<x.y.z>", "typescript-eslint": "<x.y.z>", typescript: "<x.y.z>" }`. As versões exatas são escolhidas na implementação e precisam ser as mesmas usadas para gerar a tabela. O `ensureToolchain` compara a versão instalada (lida do `node_modules/<pkg>/package.json`) com a fixada e reinstala se diferir. A instalação usa `npm install --no-audit --no-fund --ignore-scripts --save-exact`.

### D4. Tabela gerada pelo SonarQube real
`scripts/maintenance/gen-sonarjs-map.mjs`, executado manualmente pelo mantenedor:
1. Instala o toolchain fixo (reusa `ensureToolchain`) e importa o plugin para ler, de cada regra, `meta.docs.url` e extrair `S\d+`.
2. Sobe o SonarQube via `ensureServer` (reusa o lock e o ciclo de vida do `harden`) e consulta `api/rules/search?languages=js,ts&ps=500` (paginado) para obter severidade, tipo e `SECURITY_HOTSPOT`, e `api/qualityprofiles/search` + `api/rules/search?qprofile=<Sonar way js/ts>&activation=true` para saber o que pertence ao "Sonar way".
3. Grava `sonarjs-map.json` = `{ plugin_version, sonar_version, generated_at, rules: { "<eslint-name>": { code, severity, type, hotspot, sonar_way } } }`, ordenado para dar um diff estável.

Em tempo de execução, o config do ESLint ativa as regras com `sonar_way: true` (com a configuração padrão de cada uma, nível `error`). Um achado de regra ausente da tabela tenta extrair o código do `meta.docs.url`, recebe `severity: "MAJOR"` e `mapped: false`, e a Metodologia lista essas regras como "severidade não mapeada".
*Alternativa descartada:* uma tabela manual maior. Continuaria divergindo a cada versão.

### D5. Remoções
- `normalizeSonar` deixa de chamar `addFingerprints`. A função vai para `fallback-eslint.mjs`, que é quem a usa. `sha1` continua em `util` porque a chave do projeto (`harden`) também usa.
- `lastAnalysisDate` → `(await analysisDates(key, 1))[0] ?? null`.
- `parseGitignore`, `isIgnored`, `globToRegex` e `gitignoreToSonarExclusions` são removidos de `util.mjs` (o `complete` já não os usa). Antes de remover, um `grep` confirma que não há outras referências.
- `SKILL.md` perde a seção "Falsos positivos conhecidos" e ganha uma linha: "regras com `known_hint` no `rules.json` têm orientação de falso positivo: incorpore-a ao `como_corrigir`".

### D6. Ajustes feitos na implementação
- Versões fixadas: `eslint` 9.39.5, `eslint-plugin-sonarjs` 4.2.3, `typescript-eslint` 8.76.0, `typescript` 6.0.3 (o `typescript-eslint` não aceita a 7.x).
- O SonarQube 26.x não tem um perfil chamado "Sonar way": os perfis são "Sonar way core/extended/comprehensive". O gerador usa o perfil **padrão** do servidor (`isDefault`, "Sonar way core"), que é o que um scan real aplica. Por isso `S3776` não fica ativa.
- A API de regras da 26.x (MQR) não marca regras JS/TS como hotspot: o filtro `types=SECURITY_HOTSPOT` volta vazio, e um scan real reporta `S2245` e `S1313` como issues. A tabela guarda o `type` que o servidor devolve; `hotspot` só vale `true` em versões que ainda usam esse tipo.
- As regras com "test" no nome (ex.: `no-empty-test-file`) só são ativadas em `*.test.*`, `*.spec.*` e `__tests__/`, como o SonarQube faz ao aplicá-las só aos testes.
- As regras com `requiresTypeChecking` ficam fora: o modo não tem tsconfig.
- O gerador cria e depois apaga um projeto temporário (`sonarqube-audit-maintenance`) para obter o token.

## Risks / Trade-offs

- [O mapa gerado fica desatualizado se alguém mudar a versão do plugin sem rodar o script] → `ensureToolchain` compara `FALLBACK_DEPS["eslint-plugin-sonarjs"]` com `sonarjs-map.json.plugin_version` e aborta se forem diferentes, com a instrução de rodar o gerador. Um teste também verifica essa igualdade.
- [O "Sonar way" do SonarQube e o do plugin divergem em parâmetros de regra (ex.: limiar de complexidade)] → É aceito: o modo continua sendo "aproximado" e o aviso no relatório já diz isso.
- [O LLM pode precisar de mais contexto do que 3 mensagens de exemplo] → `issues.json` continua disponível e o `SKILL.md` permite consultá-lo pontualmente ("só se faltar contexto"), como já faz com `api/rules/show`.
