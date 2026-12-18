## Why

O cenário de `angular-extends-typescript` (um subagente criando componente, service HTTP, rota com guard e specs) mostrou que as references de teste da angular-standards, mantidas integrais por serem convenções da casa, contradizem as outras references:

- `testing-guards-pipes.md` testa um guard que chama `Router.navigate` e retorna `false`, mas `routing.md` determina que guards redirecionam retornando `router.parseUrl(...)`. O exemplo não serve para testar o guard que a casa prescreve, e chama `authGuard()` sem os dois argumentos de `CanActivateFn`.
- `testing-conventions.md` usa `declarations: [AppComponent]`, que contradiz o standalone por padrão e a regra de nomes sem sufixo `Component`.
- `testing-services.md` e `testing-guards-pipes.md` usam callbacks `done`, enquanto `testing-tools.md` orienta `await firstValueFrom(...)`.
- Não há exemplo de como testar `input` e `output` de um componente sem `fixture.detectChanges()`, e o subagente acabou usando `subscribe` com lógica dentro.
- Comentários em português ("adapte ao runner do projeto") no meio de references em inglês.

## What Changes

- `testing-guards-pipes.md`: exemplo de guard alinhado a `routing.md` (redireciona com `parseUrl`), chamado com os dois argumentos de `CanActivateFn`; o Router continua stubado com `useValue`, conforme a pirâmide de dependências da casa, agora stubando `parseUrl`.
- `testing-conventions.md`: exemplo de configuração do TestBed com componente standalone (`imports`) e nome sem sufixo; nova seção curta de como testar `input` (`fixture.componentRef.setInput` + `whenStable`) e `output` (`outputToObservable` + `firstValueFrom`), sem `fixture.detectChanges()` e sem lógica em `subscribe`.
- `testing-services.md` e `testing-guards-pipes.md`: callbacks `done` trocados por `await firstValueFrom(...)`, inclusive nos caminhos de erro.
- Comentários e textos das references de teste padronizados em inglês.
- Nenhuma mudança nas convenções da casa (pirâmide de dependências, spies pontuais, faker, estrutura dos testes).

## Capabilities

### New Capabilities
- `angular-testing-references`: coerência dos exemplos das references de teste da angular-standards com as demais references e com as regras da base.

### Modified Capabilities
<!-- Nenhuma: `angular-skill-structure` (de `angular-extends-typescript`) não muda de requisito. -->

## Impact

- `angular-standards/references/testing-guards-pipes.md`, `testing-conventions.md`, `testing-services.md`.
- Dependência: aplicar depois de `angular-extends-typescript` (usa `routing.md` e `testing-tools.md` criados lá).
