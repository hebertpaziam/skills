# Testing Guards, Pipes, and Interceptors

This guide covers patterns for testing Angular functional guards, pipes, and HTTP interceptors in isolation.

## When to Use

- Creating or updating `*.guard.spec.ts`, `*.pipe.spec.ts`, or `*.interceptor.spec.ts` files.
- Testing functional guards that use `inject()` and signal-based state.
- Testing pipes as pure transformations or with DI dependencies.
- Testing HTTP interceptors that modify requests or handle errors.

## Testing Functional Guards

Functional guards are plain functions that run in an injection context. Use `TestBed.runInInjectionContext()` to test them.

### Redirecting Guard with Signal-based State

Guards redirect by returning `router.parseUrl(...)` (see [routing.md](routing.md)), never by calling `navigate`. The Router is platform infrastructure, so it is stubbed with `useValue`; the stub returns a sentinel `UrlTree` and the test checks the result and the URL passed to `parseUrl`.

```ts
// auth.guard.ts
export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AuthStore).isAuthenticated() ? true : router.parseUrl('/login');
};
```

```ts
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Data, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthStore } from '../stores/auth.store';

// RouterStateSnapshot has no usable public constructor: this helper holds the only cast.
function createRouterState(url: string): RouterStateSnapshot {
  return { url } as RouterStateSnapshot;
}

describe('authGuard', () => {
  const loginTree = new UrlTree();
  const route = new ActivatedRouteSnapshot();
  const state = createRouterState('/orders');
  let authStore: AuthStore;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { parseUrl: jest.fn().mockReturnValue(loginTree) } }, // adapt to the project's runner
      ],
    });
    authStore = TestBed.inject(AuthStore);
    router = TestBed.inject(Router);
  });

  it('should allow access when user is authenticated', () => {
    authStore.setAuthenticated(true);

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(result).toBe(true);
  });

  it('should redirect to login when user is not authenticated', () => {
    authStore.setAuthenticated(false);

    const result = TestBed.runInInjectionContext(() => authGuard(route, state));

    expect(result).toBe(loginTree);
    expect(router.parseUrl).toHaveBeenCalledWith('/login');
  });
});
```

### Guard with ActivatedRouteSnapshot

Build the route with `Object.assign(new ActivatedRouteSnapshot(), { data })`, with no cast. The guard here follows the same rule: allow or return a `UrlTree`.

```ts
function createRoute(data: Data): ActivatedRouteSnapshot {
  return Object.assign(new ActivatedRouteSnapshot(), { data });
}

describe('roleGuard', () => {
  const forbiddenTree = new UrlTree();
  const state = createRouterState('/admin');
  let authStore: AuthStore;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { parseUrl: jest.fn().mockReturnValue(forbiddenTree) } },
      ],
    });
    authStore = TestBed.inject(AuthStore);
    router = TestBed.inject(Router);
  });

  it('should allow access when user has required role', () => {
    const route = createRoute({ requiredRole: 'admin' });
    authStore.setRole('admin');

    const result = TestBed.runInInjectionContext(() => roleGuard(route, state));

    expect(result).toBe(true);
  });

  it('should redirect when user lacks required role', () => {
    const route = createRoute({ requiredRole: 'admin' });
    authStore.setRole('viewer');

    const result = TestBed.runInInjectionContext(() => roleGuard(route, state));

    expect(result).toBe(forbiddenTree);
    expect(router.parseUrl).toHaveBeenCalledWith('/forbidden');
  });
});
```

The sentinel check proves the guard returns a redirect and which URL it asked for. The real URL it produces is covered by a navigation test (see [testing-tools.md](testing-tools.md)).

### Guard that Returns Observable

```ts
import { firstValueFrom } from 'rxjs';

describe('asyncGuard', () => {
  it('should resolve to true when permission is granted', async () => {
    const route = new ActivatedRouteSnapshot();
    const state = createRouterState('/reports');
    // Setup: ensure permission is granted in the real service state

    const result$ = TestBed.runInInjectionContext(() => asyncGuard(route, state));
    const result = await firstValueFrom(result$);

    expect(result).toBe(true);
  });
});
```

## Testing Pipes

Pipes are pure transformations. Test them as plain classes — no TestBed needed.

### Pure Pipe (no dependencies)

```ts
import { faker } from '@faker-js/faker';
import { CurrencyBrlPipe } from './currency-brl.pipe';

describe('CurrencyBrlPipe', () => {
  let pipe: CurrencyBrlPipe;

  beforeEach(() => {
    pipe = new CurrencyBrlPipe();
  });

  it('should format number as BRL currency', () => {
    const input = 1234.56;

    const result = pipe.transform(input);

    expect(result).toBe('R$ 1.234,56');
  });

  it('should return empty string when value is null', () => {
    const result = pipe.transform(null);

    expect(result).toBe('');
  });

  it('should handle zero correctly', () => {
    const result = pipe.transform(0);

    expect(result).toBe('R$ 0,00');
  });

  it('should format negative values', () => {
    const input = -500.99;

    const result = pipe.transform(input);

    expect(result).toBe('-R$ 500,99');
  });
});
```

### Pipe with Dependencies (inject)

```ts
import { TestBed } from '@angular/core/testing';
import { TranslatePipe } from './translate.pipe';
import { TranslationService } from '../services/translation.service';

describe('TranslatePipe', () => {
  let pipe: TranslatePipe;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    pipe = TestBed.runInInjectionContext(() => new TranslatePipe());
  });

  it('should translate key using translation service', () => {
    const result = pipe.transform('greeting.hello');

    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
  });
});
```

## Testing HTTP Interceptors

Functional interceptors are tested by executing a real HTTP call through `HttpClient` with the interceptor registered.

### Auth Token Interceptor

```ts
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthStore } from '../stores/auth.store';

describe('authInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let authStore: AuthStore;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authStore = TestBed.inject(AuthStore);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should add Authorization header when token exists', () => {
    const token = faker.string.alphanumeric(32);
    authStore.setToken(token);

    httpClient.get('/api/data').subscribe();

    const req = httpMock.expectOne('/api/data');
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    req.flush({});
  });

  it('should not add Authorization header when no token', () => {
    authStore.setToken(null);

    httpClient.get('/api/data').subscribe();

    const req = httpMock.expectOne('/api/data');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
```

### Error Handling Interceptor

```ts
describe('errorInterceptor', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should retry once on 500 error then propagate', async () => {
    const result = firstValueFrom(httpClient.get('/api/data'));

    // First attempt
    httpMock.expectOne('/api/data').flush(null, { status: 500, statusText: 'Error' });
    // Retry attempt
    httpMock.expectOne('/api/data').flush(null, { status: 500, statusText: 'Error' });

    await expect(result).rejects.toMatchObject({ status: 500 });
  });

  it('should pass through successful responses', async () => {
    const expectedData = { id: faker.string.uuid() };

    const result = firstValueFrom(httpClient.get('/api/data'));
    httpMock.expectOne('/api/data').flush(expectedData);

    expect(await result).toEqual(expectedData);
  });
});
```

## Quality Checklist

- Guards tested with `TestBed.runInInjectionContext()`.
- Router stubbed with `useValue` in guard tests (platform infrastructure): `parseUrl` returns a sentinel `UrlTree`.
- Redirecting guards: assert the returned `UrlTree` and the URL passed to `parseUrl`, never `navigate`.
- Guards called with `route` and `state`, as the router does.
- State services kept real in guard tests for signal-based decisions.
- Pipes without DI tested with plain `new Pipe()`.
- Pipes with DI tested via `TestBed.runInInjectionContext()`.
- Interceptors tested by making real `HttpClient` calls with `withInterceptors([...])`.
- Interceptor tests verify request headers, body modifications, and error handling.
- Observables awaited with `firstValueFrom`, no `done` callbacks.
- `httpMock.verify()` in `afterEach` for interceptor tests.
- All edge cases covered: null inputs, missing tokens, error responses.
