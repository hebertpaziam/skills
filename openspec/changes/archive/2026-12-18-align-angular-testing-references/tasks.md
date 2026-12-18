## 1. Guards

- [x] 1.1 Reescrever o exemplo de guard e o teste em `testing-guards-pipes.md` (D1): guard com `parseUrl`, chamado com `route` e `state` sem asserção `as`, Router stubado com `parseUrl`
- [x] 1.2 Atualizar o checklist de `testing-guards-pipes.md` que cita o stub do Router, mantendo a regra da casa

## 2. Observables

- [x] 2.1 Trocar os callbacks `done` de `testing-services.md` por `firstValueFrom` (D2), inclusive nos caminhos de erro
- [x] 2.2 Trocar os callbacks `done` do teste de interceptor em `testing-guards-pipes.md` por `firstValueFrom`

## 3. Componentes

- [x] 3.1 Corrigir o exemplo de TestBed de `testing-conventions.md` para standalone (`imports: [App]`, sem `declarations`, sem sufixo) (D4)
- [x] 3.2 Acrescentar a `testing-conventions.md` a seção de teste de `input` e `output` (D3)

## 4. Idioma e verificação

- [x] 4.1 Traduzir para inglês os comentários e textos em português das references de teste
- [x] 4.2 Conferir que não há `done)`, `declarations` nem `AppComponent` nas references de teste
- [x] 4.3 Rodar `openspec validate align-angular-testing-references`
