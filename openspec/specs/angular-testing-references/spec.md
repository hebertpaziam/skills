# angular-testing-references Specification

## Purpose
TBD - created by archiving change align-angular-testing-references. Update Purpose after archive.
## Requirements
### Requirement: Exemplo de guard coerente com a reference de rotas
O exemplo de teste de guard em `testing-guards-pipes.md` SHALL testar um guard que retorna `true` ou `router.parseUrl(...)`, chamado com os dois argumentos de `CanActivateFn`, mantendo o Router como stub de `useValue`.

#### Scenario: Usuário não autenticado
- **WHEN** o teste executa o guard com o serviço de autenticação retornando falso
- **THEN** a asserção confere que o resultado é o `UrlTree` retornado pelo stub de `parseUrl` e que `parseUrl` recebeu `'/login'`

### Requirement: Observables testados com firstValueFrom
As references de teste da angular-standards MUST NOT usar callbacks `done`. Emissões e erros de Observables SHALL ser testados com `await firstValueFrom(...)`.

#### Scenario: Erro HTTP
- **WHEN** um teste de service verifica uma resposta 500
- **THEN** usa `await expect(firstValueFrom(...)).rejects` em vez de um callback `done`

### Requirement: Inputs e outputs de componentes
`testing-conventions.md` SHALL mostrar como testar `input` com `fixture.componentRef.setInput` e `await fixture.whenStable()`, e `output` com `outputToObservable` e `firstValueFrom`, sem `fixture.detectChanges()` e sem lógica em `subscribe`.

#### Scenario: Output de seleção
- **WHEN** o teste verifica que `select()` emite o id do pedido
- **THEN** ele aguarda `firstValueFrom(outputToObservable(component.selected))` e compara o valor

### Requirement: Exemplos standalone e em inglês
Os exemplos das references de teste SHALL usar componentes standalone em `imports`, sem `declarations` e sem sufixo `Component` no nome da classe, e o texto e os comentários SHALL estar em inglês.

#### Scenario: Configuração do TestBed
- **WHEN** se abre o exemplo de TestBed de `testing-conventions.md`
- **THEN** ele usa `imports: [App]` e não contém `declarations`

