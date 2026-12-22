## Why

A auditoria de segurança de skills (Snyk Agent Scan, exibida no skills.sh) aponta dois problemas na `sonarqube-audit`:

- **E004:** o container local é criado com `SONAR_ES_BOOTSTRAP_CHECKS_DISABLE=true`, que desliga as checagens do Elasticsearch, e o usuário não é avisado. Pior: o `SKILL.md` afirma que o Elasticsearch "exige" `vm.max_map_count >= 262144`, o contrário do que o código faz.
- **W013:** a skill cria container, rede e volumes persistentes e altera o servidor local (senha do admin, projetos, tokens) sem declarar isso nem deixar claro o escopo dessas mudanças.

A flag não é necessária no ambiente em que a skill roda: no WSL2 com Ubuntu 24.04, o `vm.max_map_count` já é 1048576 (definido pelo `procps` em `/etc/sysctl.d/10-map-count.conf`), então o Elasticsearch passa nas checagens.

## What Changes

- Remover `SONAR_ES_BOOTSTRAP_CHECKS_DISABLE=true` da criação do container. As checagens do Elasticsearch passam a valer sempre.
- Mensagem de falha de inicialização com a orientação para `vm.max_map_count` em WSL2/Linux e em Windows com Docker Desktop (`.wslconfig`).
- `SKILL.md`: corrigir a nota sobre `vm.max_map_count` e adicionar a seção "Efeitos colaterais (modo Docker)", que lista container, rede e volumes persistentes, as mudanças feitas **somente** no SonarQube local (senha do admin, projeto, tokens), o que o modo servidor não altera e como remover tudo.
- A confirmação prévia no modo Docker passa a mencionar o container e os volumes persistentes.

## Capabilities

### New Capabilities

### Modified Capabilities
- `sonar-analysis-engine`: o ciclo de vida do container passa a proibir a desativação das checagens do Elasticsearch, e a falha de inicialização orienta o ajuste de `vm.max_map_count` por plataforma.
- `audit-skill-invocation`: a confirmação no modo Docker cita os recursos persistentes, e a skill passa a declarar seus efeitos colaterais no `SKILL.md`.

## Impact

- Código: `sonarqube-audit/scripts/lib/docker.mjs` (`createContainer`, `serverFailure`).
- Documentação: `sonarqube-audit/SKILL.md`.
- Estado local: o container `sonarqube-audit-server` já existente foi criado com a flag e precisa ser recriado uma vez (`docker rm -f sonarqube-audit-server`). Os volumes são preservados, então o histórico do Sonar se mantém.
- Hosts com `vm.max_map_count < 262144` deixam de subir o servidor e passam a falhar com orientação. A skill tem um único usuário e o ambiente dele atende ao requisito, então isso foi aceito.
