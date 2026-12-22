## Context

O Snyk Agent Scan classificou a `sonarqube-audit` com E004 (efeito não declarado: checagens do Elasticsearch desativadas) e W013 (modificação de serviços: container, rede, volumes e mudanças via API no SonarQube local). A skill tem um único usuário, que roda em WSL2 (Ubuntu 24.04, Docker Engine nativo, `vm.max_map_count = 1048576`) e, ocasionalmente, em Windows com Docker Desktop.

## Goals / Non-Goals

**Goals:**
- Eliminar o efeito não declarado que gerou o E004.
- Declarar com precisão os efeitos do modo Docker, para que o W013 reflita um comportamento documentado e de escopo claro.
- Não alterar issues, relatório nem o fluxo de perguntas.

**Non-Goals:**
- Zerar o W013: a skill continua usando Docker e a API do Sonar.
- Detectar `vm.max_map_count` antes de criar o container ou relaxar as checagens de forma condicional (descartado, ver Decisões).
- Recriar automaticamente containers antigos que tenham a flag.

## Decisions

**1. Remover a flag em vez de ligá-la de forma condicional.** Medir `vm.max_map_count` e só ligar a flag quando o valor fosse baixo preservaria o comportamento em hosts fora do padrão, mas manteria um caminho que enfraquece o Elasticsearch e acrescentaria código e testes. Com um único usuário e um ambiente principal que já atende ao requisito, remover a flag é mais simples e elimina a causa do alerta.

**2. Falha acionável no lugar do relaxamento.** O `serverFailure` já mostra os logs e a dica de `vm.max_map_count`. A dica passa a cobrir as duas plataformas:
- WSL2/Linux: `sudo sysctl -w vm.max_map_count=262144`, persistido em `/etc/sysctl.d/`.
- Windows com Docker Desktop: `kernelCommandLine = "sysctl.vm.max_map_count=262144"` na seção `[wsl2]` do `%USERPROFILE%\.wslconfig`, seguido de `wsl --shutdown`.

**3. Container existente recriado manualmente, uma vez.** O `planContainer` só recria o container quando a imagem muda. Ensinar o `planContainer` a inspecionar as variáveis de ambiente do container seria código permanente para resolver uma migração de uma única máquina. A recriação vira uma tarefa manual. Os volumes nomeados preservam dados e histórico.

**4. Declaração de efeitos no `SKILL.md`.** Uma seção curta, "Efeitos colaterais (modo Docker)", com o escopo explícito: as mudanças de senha, projeto e tokens acontecem somente no container `sonarqube-audit-server` criado pela skill, e o modo servidor (`SONAR_URL`) usa o token fornecido e só publica uma análise com `--publish`. A nota atual sobre `vm.max_map_count` em "Limitações conhecidas" é corrigida para descrever o comportamento real.

## Risks / Trade-offs

- [Windows puro com `vm.max_map_count` baixo deixa de subir o servidor] → falha com instrução de correção para a plataforma; o usuário aceitou o risco.
- [A nota do scanner é gerada por um classificador com LLM e pode variar] → o objetivo é eliminar a causa apontada. A nota final não é garantida, e um novo scan (`uvx snyk-agent-scan@latest --skills sonarqube-audit`) valida o resultado.
