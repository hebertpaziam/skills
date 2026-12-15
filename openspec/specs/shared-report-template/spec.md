# shared-report-template Specification

## Purpose

Manter o formato do relatório da skill sonarqube-audit com uma única fonte executável (`scripts/lib/render.mjs`) e uma única descrição sincronizada (`references/report-template.md`), sem estrutura duplicada no SKILL.md.
## Requirements
### Requirement: Documentação do formato sincronizada com o renderizador
O formato do relatório SHALL ter uma única fonte executável, `sonarqube-audit/scripts/lib/render.mjs`, e uma única descrição, `sonarqube-audit/references/report-template.md`, que SHALL refletir as seções, a ordem, os ícones, as fases, o layout do Plano de Ação e o schema do enriquecimento produzidos pelo renderizador. O `SKILL.md` SHALL NOT repetir a estrutura do relatório e SHALL apontar para `references/report-template.md`.

#### Scenario: Mudança de formato
- **WHEN** uma seção, coluna ou layout do relatório é alterado em `render.mjs`
- **THEN** `references/report-template.md` é atualizado na mesma mudança para descrever o novo formato

#### Scenario: SKILL.md enxuto
- **WHEN** o agente lê `SKILL.md`
- **THEN** encontra apenas a referência a `references/report-template.md` para o formato do relatório, sem a lista de seções duplicada

