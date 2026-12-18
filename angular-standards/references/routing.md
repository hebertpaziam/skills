# Routing

Official docs: https://angular.dev/guide/routing

Covers route definition, loading, outlets, navigation, guards, resolvers and router events.

## House rules

- Eager loading only for the main pages; lazy loading (`loadComponent`, `loadChildren`) for features and secondary routes.
- Loader functions run in an injection context, so `inject()` works there for context-aware loading.
- The wildcard `**` route goes last; routes match first-wins, so specific paths come before generic ones.
- Every route that renders a page has a `title` (static, or a `ResolveFn` or `TitleStrategy` when dynamic).
- Provide the router in `app.config.ts` with `provideRouter(routes, withComponentInputBinding())`, so route params and resolved data arrive as `input()`.

## Guards and resolvers

- Guards are functional (`CanActivateFn`, `CanMatchFn`, `CanDeactivateFn`). Redirect by returning `router.parseUrl('/login')` or a `RedirectCommand`, not by calling `navigate` inside the guard.
- `CanMatch` decides whether a route is even considered (feature flags, roles); returning `false` lets the router try the next route.
- Client-side guards are never a substitute for server-side authorization.
- Resolvers (`ResolveFn`) fetch only critical data. A failing resolver blocks navigation, so handle errors with `catchError` returning a fallback or a `RedirectCommand`. The UI stays on the old page while it runs: show global progress from router events.

## Navigation and outlets

- Use `routerLink` with `routerLinkActive` in templates; `Router.navigate` (commands array) or `navigateByUrl` (string) in code. Relative navigation needs `relativeTo`.
- Child routes need their own `<router-outlet />` in the parent. Named outlets use `outlet` on the route and `name` on the outlet.
- Pass context to a routed component with `[routerOutletData]` and read it through `inject(ROUTER_OUTLET_DATA)` (a signal).

## Router events

- Order: `NavigationStart`, `RoutesRecognized`, `GuardsCheckStart/End`, `ResolveStart/End`, then `NavigationEnd`, `NavigationCancel` or `NavigationError`.
- Never put logic inside `subscribe`. Turn events into state with `toSignal`, or use `pipe` with operators and `takeUntilDestroyed`.
- `withDebugTracing()` logs every event while debugging; remove it afterwards.

## Example

```ts
export const routes: Routes = [
  { path: '', component: HomePage, title: 'Home' },
  {
    path: 'orders/:id',
    loadComponent: () => import('@app/orders/order-page').then((m) => m.OrderPage),
    canActivate: [authGuard],
    resolve: { order: orderResolver },
  },
  { path: '**', loadComponent: () => import('@app/shell/not-found').then((m) => m.NotFound) },
];

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return inject(AuthService).isLoggedIn() ? true : router.parseUrl('/login');
};

export const isNavigating = (router = inject(Router)) =>
  toSignal(
    router.events.pipe(
      filter(
        (e) =>
          e instanceof NavigationStart ||
          e instanceof NavigationEnd ||
          e instanceof NavigationCancel ||
          e instanceof NavigationError,
      ),
      map((e) => e instanceof NavigationStart),
    ),
    { initialValue: false },
  );
```
