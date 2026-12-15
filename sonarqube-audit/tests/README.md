# Testes da skill sonarqube-audit

```bash
node --test sonarqube-audit/tests/
```

Só Node >= 18, sem `package.json`, sem dependências, sem Docker e sem rede. Credenciais e lock são isolados em diretório temporário (`SONARQUBE_AUDIT_CONFIG_DIR`); os testes nunca tocam `~/.config/sonarqube-audit/`.

| Arquivo | Cobre |
|---------|-------|
| `diff.test.mjs` | persiste / nova / corrigida / REMOVED, primeira auditoria, modo aproximado |
| `normalize.test.mjs` | campos obrigatórios de `issues.json` (fixture real) e `null` para ausentes |
| `util.test.mjs` | esforço, formatação, `sanitizeKey`, ratings |
| `project-key.test.mjs` | chave com hash do caminho, symlink, resolução no modo servidor, `.properties` |
| `docker.test.mjs` | decisões de ciclo de vida do container (`planContainer`, `shouldStop`), `report-task.txt` |
| `lock.test.mjs` | lock exclusivo, lock abandonado, espera com falha acionável |
| `sonar-api.test.mjs` | paginação, partição acima de 10k, retry, espera pela task desta execução, tokens e bootstrap |
| `rules-summary.test.mjs` | `rules.json` (limites de mensagens/arquivos, ordem, `known_hint`) e aviso de regras sem `como_corrigir` no `render` |
| `fallback-map.test.mjs` | modo aproximado: tabela igual à versão fixada, regras ativas, classificação mapeada/não mapeada |
| `render.test.mjs` | snapshots do relatório (SonarQube com histórico, primeira auditoria, aproximado) e integridade das tabelas |

## Fixtures

- `fixtures/api/`: respostas **reais** e reduzidas de um SonarQube Community 26.11 (projeto de demonstração, sem credenciais). Para regravar, suba o servidor com `--keep` e salve as respostas dos mesmos endpoints.
- `fixtures/report/`: `issues.json` sintéticos para os snapshots do relatório.

## Snapshots

`__snapshots__/*.md` são gerados na primeira execução. Mudança intencional de formato no `render.mjs`:

```bash
UPDATE_SNAPSHOTS=1 node --test sonarqube-audit/tests/
```

Revise o diff dos snapshots no commit; atualize também `references/report-template.md`.

## Smoke test manual (Docker real)

Não automatizado: exige Docker, ~2–4 GB de RAM e alguns minutos.

1. **Pastas homônimas:** auditar `/tmp/a/api` e `/tmp/b/api`; cada uma deve ter chave própria (`api-<hash>`) e históricos separados.
2. **Concorrência:** iniciar duas auditorias ao mesmo tempo; a segunda loga que está aguardando e ambas terminam sem erro de token.
3. **Container já rodando:** `scan --keep`, depois `scan` sem `--keep`; o container continua rodando (não foi esta execução que o iniciou).
4. **Troca de imagem:** alterar `SONAR_IMAGE` para uma versão mais nova; o log mostra a recriação e a auditoria termina.
5. **Cache do scanner:** na segunda execução, o scanner não baixa plugins de novo (log do scanner sem "Download").

## Regenerar a tabela do modo aproximado

O modo aproximado ativa as regras do perfil padrão do SonarQube ("Sonar way core" na 26.x) que existem no `eslint-plugin-sonarjs` e classifica cada achado por `scripts/lib/sonarjs-map.json`. Regenere a tabela **sempre que** mudar `FALLBACK_DEPS` em `scripts/lib/config.mjs` (principalmente o `eslint-plugin-sonarjs`) ou `SONAR_IMAGE`:

```bash
node sonarqube-audit/scripts/maintenance/gen-sonarjs-map.mjs   # precisa de Docker; reusa o container e o lock da skill
node --test sonarqube-audit/tests/                              # confere versão da tabela x versão fixada
```

O script instala o toolchain fixo em diretório temporário, sobe o SonarQube, lê regras/severidades/tipos e o perfil padrão de JS e TS, grava a tabela (ordenada, para um diff estável) e encerra o container se foi ele quem o iniciou. Versione o `sonarjs-map.json` no mesmo commit da mudança de versão. Sem isso, o modo aproximado aborta com a instrução de regenerar.
