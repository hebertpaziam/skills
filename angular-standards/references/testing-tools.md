# Testing Tools

Official docs: https://angular.dev/guide/testing

Tooling and patterns for Angular tests. Project rules for logic-only unit tests are in [testing-conventions.md](testing-conventions.md); signals, services and guards have their own files ([testing-signals.md](testing-signals.md), [testing-services.md](testing-services.md), [testing-guards-pipes.md](testing-guards-pipes.md)).

## Zoneless, async-first

- Never call `fixture.detectChanges()` to force updates.
- Use Act, Wait, Assert: change state, `await fixture.whenStable()`, then assert.
- `fakeAsync` with `tick()` only for timer-based code (`setTimeout`, `debounceTime`); call `discardPeriodicTasks()` when intervals remain.
- For Observables, prefer `await firstValueFrom(...)` over a `done` callback; use `done` only for error paths you cannot await.
- Teardown: `httpMock.verify()` in `afterEach`, and reset shared signal state between tests.

## Component harnesses

- Avoid HTML testing by default. Use harnesses only when the scope needs UI interaction validation.
- Get a loader with `TestbedHarnessEnvironment.loader(fixture)` and target components with `Harness.with({ text: '...' })`.
- Assert on behavior, never on styling or internal DOM structure.

## Router tests

- In navigation tests, do not mock `Router`: use `RouterTestingHarness` with `provideRouter(testRoutes)`. Logic-only tests follow [testing-conventions.md](testing-conventions.md).
- Navigate with `harness.navigateByUrl(url, Component)` (it returns the activated instance), then `await harness.fixture.whenStable()` and assert on `harness.router.url` and component state, not on HTML.

## End-to-end

- E2E tests only when explicitly required. The project uses Cypress.
- Select elements with `data-*` attributes (for example `data-cy`), never CSS classes.
- Encapsulate repeated action sequences in custom commands; wait for elements or network requests instead of fixed `cy.wait()` delays.

## Example

```ts
it('shows the new title', async () => {
  component.title.set('New title');
  await fixture.whenStable();

  expect(fixture.nativeElement.querySelector('h1').textContent).toContain('New title');
});
```
