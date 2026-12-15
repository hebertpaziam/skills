// Fonte única da orientação sobre falsos positivos conhecidos: usada pelo render (texto padrão) e pelo rules.json (known_hint).
// Texto padrão (sem enriquecimento do LLM) para regras com falso positivo conhecido.
export const RULE_HINTS = {
  "Web:S5256": "Verifique primeiro se os `<th>` já existem em conteúdo projetado (`<ng-content>`/slot) ou em outro template: o Sonar analisa o arquivo isolado e não os vê — nesse caso é falso positivo (marcar como \"False Positive\"). Se não existirem, incluir `<th scope>`. Use `role=\"presentation\"` somente se o `<table>` for de layout, nunca em tabela de dados.",
};
