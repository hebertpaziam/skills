## ADDED Requirements

### Requirement: Rótulo de issues removidas pelo SonarQube
Issues fechadas com resolução `REMOVED` SHALL ser apresentadas como `➖ N/A (removida pelo SonarQube: arquivo removido/excluído ou regra desativada)`, e não como "arquivo removido".

#### Scenario: Regra desativada
- **WHEN** uma issue foi fechada com resolução `REMOVED` porque a regra saiu do perfil
- **THEN** a seção de estado anterior a conta como `➖ N/A` com o rótulo que cobre arquivo removido/excluído e regra desativada
