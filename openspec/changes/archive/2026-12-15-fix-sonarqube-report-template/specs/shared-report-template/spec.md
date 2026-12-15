## REMOVED Requirements

### Requirement: Template único de relatório compartilhado
**Reason**: Desde a reescrita em cima do SonarQube real, o relatório é gerado por `scripts/lib/render.mjs`; `references/_shared/report-template.md` e o template por linguagem não existem mais.
**Migration**: O formato é definido pelo `render.mjs` e documentado em `sonarqube-audit/references/report-template.md` (ver requisito "Documentação do formato sincronizada com o renderizador").

### Requirement: audit.md contém apenas metodologia
**Reason**: Os arquivos `references/<linguagem>/audit.md` foram removidos; a detecção é feita pelo SonarQube.
**Migration**: Nenhuma; a metodologia agora fica na seção "Metodologia e Limitações" gerada pelo `render.mjs`.

### Requirement: SKILL.md sem redundâncias do template
**Reason**: Substituído por um requisito que descreve a estrutura atual (renderizador + documentação).
**Migration**: Ver "Documentação do formato sincronizada com o renderizador".

## ADDED Requirements

### Requirement: Documentação do formato sincronizada com o renderizador
O formato do relatório SHALL ter uma única fonte executável, `sonarqube-audit/scripts/lib/render.mjs`, e uma única descrição, `sonarqube-audit/references/report-template.md`, que SHALL refletir as seções, a ordem, os ícones, as fases, o layout do Plano de Ação e o schema do enriquecimento produzidos pelo renderizador. O `SKILL.md` SHALL NOT repetir a estrutura do relatório e SHALL apontar para `references/report-template.md`.

#### Scenario: Mudança de formato
- **WHEN** uma seção, coluna ou layout do relatório é alterado em `render.mjs`
- **THEN** `references/report-template.md` é atualizado na mesma mudança para descrever o novo formato

#### Scenario: SKILL.md enxuto
- **WHEN** o agente lê `SKILL.md`
- **THEN** encontra apenas a referência a `references/report-template.md` para o formato do relatório, sem a lista de seções duplicada
