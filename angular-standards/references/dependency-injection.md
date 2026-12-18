# Dependency Injection

Official docs: https://angular.dev/guide/di

Covers services, providers, injection context and hierarchical injectors.

## House rules

- Use `inject()`; never constructor injection.
- Services own logic and integration; components stay simple.
- `providedIn: 'root'` for singleton services. Provide at a route or component level only when the state must be scoped.
- `InjectionToken` for configuration values and primitives, with a `factory` default when one exists.

## Injection context

- `inject()` works only in an injection context: a constructor, a field initializer, a provider factory, and the functions Angular runs for guards, resolvers, interceptors and route loaders.
- Outside a context, get an `EnvironmentInjector` earlier and wrap the call with `runInInjectionContext(injector, () => ...)`.
- Use `assertInInjectionContext` in helpers that call `inject()`, so misuse fails with a clear message.

## Resolution and scope

- Lookup order: element injectors (component and directive `providers`, `viewProviders`), then environment injectors (route `providers`, root).
- `providers` are visible to content children; `viewProviders` only to the component's own view.
- Modifiers: `inject(Token, { optional: true })`, `self`, `skipSelf`, `host`.
- Provider kinds: `useClass`, `useValue`, `useFactory` (with `inject()` inside), `useExisting`.

## Example

```ts
import type { IApiConfig } from '@app/core/api-config.interface';

export const API_CONFIG = new InjectionToken<IApiConfig>('API_CONFIG', {
  factory: () => ({ baseUrl: '/api' }),
});

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG);

  load(id: string): Observable<IOrder> {
    return this.http.get<IOrder>(`${this.config.baseUrl}/orders/${id}`);
  }
}
```
