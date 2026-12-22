## 1. Checagens do Elasticsearch

- [x] 1.1 Remover `"-e", "SONAR_ES_BOOTSTRAP_CHECKS_DISABLE=true"` de `createContainer` em `sonarqube-audit/scripts/lib/docker.mjs`
- [x] 1.2 Ampliar a dica de `serverFailure` com o comando para WSL2/Linux (`sudo sysctl -w vm.max_map_count=262144`, persistido em `/etc/sysctl.d/`) e a configuração para Windows com Docker Desktop (`kernelCommandLine = "sysctl.vm.max_map_count=262144"` em `[wsl2]` do `%USERPROFILE%\.wslconfig`, seguido de `wsl --shutdown`)
- [x] 1.3 Conferir que nenhum outro arquivo da skill (scripts, testes, referências) define ou menciona `SONAR_ES_BOOTSTRAP_CHECKS_DISABLE`

## 2. Documentação da skill

- [x] 2.1 Em `sonarqube-audit/SKILL.md`, corrigir a nota sobre `vm.max_map_count` em "Limitações conhecidas": as checagens ficam ativas, o host precisa de pelo menos 262144 e a falha traz a orientação por plataforma
- [x] 2.2 Adicionar a seção "Efeitos colaterais (modo Docker)" com o container, a rede e os volumes persistentes; as alterações feitas somente no SonarQube local (senha do admin, credencial em `~/.config/sonarqube-audit/`, projeto, tokens); o que o modo servidor não altera; e os comandos de remoção com os nomes exatos dos recursos
- [x] 2.3 Atualizar a mensagem de confirmação do modo Docker para mencionar o container e os volumes persistentes do SonarQube local

## 3. Verificação

- [x] 3.1 Rodar a suíte `node --test` da skill e confirmar que continua passando
- [x] 3.2 Recriar o container local uma vez (`docker rm -f sonarqube-audit-server`, preservando os volumes) e rodar uma auditoria completa no modo Docker: o servidor fica `UP` sem a flag e o relatório é gerado
- [x] 3.3 Confirmar com `docker inspect sonarqube-audit-server` que o container não tem `SONAR_ES_BOOTSTRAP_CHECKS_DISABLE` no ambiente
- [ ] 3.4 Rodar `uvx snyk-agent-scan@latest --skills sonarqube-audit` (envia o conteúdo da skill para a API da Snyk) e registrar se o E004 desapareceu e qual é a severidade restante do W013 — **Não executada**: pulada a pedido do usuário (o scanner exige `SNYK_TOKEN`); a verificação fica para a auditoria do skills.sh após publicar
