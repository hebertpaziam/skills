## 1. Referências

- [x] 1.1 Criar `git-commit/references/message-rules.md`: formato, tipos, checklist de validação (D4), coerência de breaking change, precedência da configuração do repositório (D3) e regra de idioma
- [x] 1.2 Criar `git-commit/references/preflight.md`: tabela de achados com tratamento bloquear/avisar/oferecer (D5), padrões de segredo, regra de checar só linhas adicionadas, oferta de branch em `main`/`master`
- [x] 1.3 Criar `git-commit/references/splitting.md`: sinais de assuntos misturados, testes no mesmo commit do código, "na dúvida, não dividir", limitação de staging por arquivo e formato do plano (D2)
- [x] 1.4 Criar `git-commit/references/integrations/openspec.md`: listagem de changes ativas, ligação ao diff e footer `OpenSpec: <name>`, contagem de tasks, pergunta de archive, ordem implementação → archive, commit `docs(openspec): archive <name>`, delegação condicional ou `openspec archive <name>` sem `-y`, tratamento de falha (D7)

## 2. SKILL.md

- [x] 2.1 Reescrever o frontmatter `description` para cobrir o novo escopo (pipeline, preflight, divisão, validação, OpenSpec) mantendo os gatilhos atuais (`/commit`, "commit changes")
- [x] 2.2 Reescrever o corpo como pipeline em 4 fases (D1), cada fase indicando qual referência carregar, com o ponto único de confirmação no plano e as exceções bloqueantes
- [x] 2.3 Fase de Contexto: leitura de configuração commitlint/czrc, scopes e idioma do `git log`, id de issue da branch (D8) e carregamento condicional de `integrations/openspec.md` (D6)
- [x] 2.4 Manter o protocolo de segurança git e as sobrescritas de tipo/scope/descrição (D9); deixar explícito que a skill termina no commit, sem push nem PR
- [x] 2.5 Revisar o texto para garantir que nenhuma instrução dependa de ferramenta específica de um agente

## 3. Documentação

- [x] 3.1 Atualizar a linha da `git-commit` no catálogo do `README.md` (descrição e contagem de referências) e o badge de total de referências
- [x] 3.2 Atualizar o diagrama de composição do `README.md` com a relação opcional git-commit → OpenSpec

## 4. Verificação

- [x] 4.1 Cenário diff coeso: alterar um arquivo e seu teste e confirmar que o plano propõe um único commit com mensagem válida
- [x] 4.2 Cenário diff misturado: alterações sem relação em duas skills e confirmar a proposta de dois commits
- [x] 4.3 Cenário preflight: um `.env` e um marcador de conflito no stage e confirmar o bloqueio; um `console.log` novo e confirmar só o aviso
- [x] 4.4 Cenário validação: forçar as mensagens do histórico (`doc:`, sem tipo, assunto de 250 caracteres) e confirmar que são corrigidas antes do commit
- [x] 4.5 Cenário OpenSpec: com esta change completa, confirmar o footer `OpenSpec:`, a pergunta de archive e o commit `docs(openspec): archive enhance-git-commit-skill` separado
- [x] 4.6 Rodar `openspec validate enhance-git-commit-skill` sem erros

## 5. Correções a partir dos cenários

- [x] 5.1 Definir o conjunto de alterações candidatas: só o stage quando houver algo staged; senão, alterações rastreadas mais arquivos não rastreados (respeitando `.gitignore`), listados no plano. Arquivos excluídos saem do conjunto em vez de usar `git restore --staged`
- [x] 5.2 Proibir a leitura de arquivos suspeitos de segredo sem mascarar: só comandos de contagem/linha (`grep -c`, `grep -n` com mascaramento), nunca `cat`
- [x] 5.3 Separar os dois tipos de bloqueio: segredo exclui o arquivo e o resto continua; conflito encerra a execução. Reportar todos os achados de uma vez e definir como termina uma execução bloqueada
- [x] 5.4 Archive: a pergunta do plano descreve o que o archive faz; o "sim" do plano responde ao prompt do CLI (via stdin, nunca `-y`/`--no-validate`); delegação a skill de archive com o commit feito depois pela git-commit; avisos do CLI no resumo final
- [x] 5.5 Stage do commit de archive limitado ao que o archive produziu (pasta da change, pasta arquivada e specs das capabilities da change)
- [x] 5.6 Sobrescritas que falham na validação: reescrever preservando o sentido e mostrar no plano o que mudou; nunca voltar ao valor inferido. O `!` acrescentado por causa do footer também aparece no plano
- [x] 5.7 Ajustes menores: `splitting.md` sempre carregado na fase de plano com template de commit único e footers; comando do preflight excluindo `+++`; lista de debug ampliada; detecção da configuração sem glob; orientação sobre body e sobre usar o prefixo da branch como pista de tipo
- [x] 5.8 Atualizar as specs da change para refletir 5.1 a 5.6 e rodar `openspec validate`
