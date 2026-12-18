## Context

As references de teste da angular-standards (`testing-conventions`, `testing-services`, `testing-guards-pipes`, `testing-signals`) ficaram integrais em `angular-extends-typescript`, porque guardam convenções da casa: pirâmide de dependências, spies pontuais, faker, nomes e estrutura dos testes. Na mesma change, `routing.md` passou a exigir guards que redirecionam com `parseUrl` e `testing-tools.md` passou a orientar `firstValueFrom` e o padrão Act, Wait, Assert. Os exemplos integrais não foram atualizados para isso.

## Goals / Non-Goals

**Goals:**
- Todo exemplo de teste pode ser seguido sem contradizer outra reference da angular-standards nem a base.
- Um padrão claro para testar `input` e `output` de componentes.

**Non-Goals:**
- Mudar as convenções da casa: o Router continua stubado com `useValue` em testes de lógica, e a pirâmide de dependências não muda.
- Escolher um test runner; os exemplos continuam ilustrativos.
- Decidir sufixos de arquivo de services, guards e resolvers (pergunta em aberto abaixo).

## Decisions

### D1. Guard de exemplo
O guard de exemplo passa a ser o de `routing.md`: retorna `true` ou `router.parseUrl('/login')`. No teste, o Router continua sendo stub de `useValue`, agora com `parseUrl` retornando um `UrlTree` sentinela, e a asserção confere que o resultado é esse sentinela e que `parseUrl` foi chamado com `'/login'`. O guard é chamado com `route` e `state`. `ActivatedRouteSnapshot` se monta sem `as` (`Object.assign(new ActivatedRouteSnapshot(), { data })`), mas `RouterStateSnapshot` não tem construtor público utilizável: um helper de teste concentra a única asserção `as`, com comentário.
*Alternativa descartada:* Router real com `provideRouter([])` nos testes de guard. Mudaria a regra da casa de stubar infraestrutura de plataforma.

### D2. `firstValueFrom` no lugar de `done`
Sucesso: `const result = await firstValueFrom(obs$)`. Erro: `await expect(firstValueFrom(obs$)).rejects.toMatchObject({ status: 500 })`. Em testes HTTP, a requisição é respondida com `httpMock.expectOne(...).flush(...)` depois de criar a promise e antes do `await`.

### D3. Componentes: `input` e `output`
- `input`: `fixture.componentRef.setInput('order', order)`, `await fixture.whenStable()`, e asserção sobre o `computed` ou o estado.
- `output`: `const emitted = firstValueFrom(outputToObservable(component.selected))`, aciona o método, e `expect(await emitted).toBe(...)`.
- Sem `fixture.detectChanges()` e sem lógica em `subscribe`.

### D4. TestBed com standalone
O exemplo de `testing-conventions.md` usa `imports: [App]` e a classe `App` (sem sufixo), mantendo `RouterOutlet` e `provideRouter([])`.

## Risks / Trade-offs

- [Stub de `parseUrl` não valida a URL real gerada] → a asserção confere o argumento passado a `parseUrl`; a URL real é responsabilidade do teste de navegação com `RouterTestingHarness`.
- [Exemplos com sintaxe de um runner específico] → mantidos como ilustrativos, com um comentário em inglês para adaptar ao runner do projeto.

## Migration Plan

Edição de três references. Rollback: reverter o commit.

## Open Questions

- Sufixos de arquivo: componentes não têm sufixo (`order-card.ts`), mas os exemplos usam `order.service.ts`. Fica como está até o usuário decidir se services, guards e resolvers também perdem o sufixo.
