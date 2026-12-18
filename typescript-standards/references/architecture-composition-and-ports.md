# Architecture: composition and ports

## Rules

- Prefer explicit composition and plain parameter injection over complex containers. Passing the dependency directly is often enough and more readable.
- Give a dependency a small contract only when decoupling pays off (testing, swapping an implementation). Do not make every function injectable in advance.
- Isolate side effects (network, storage, filesystem, environment, clock) at clear boundaries, and treat external adapters as ports when it simplifies testing.
- Do not mix domain logic and IO at the same point when separating them improves clarity. Do not build a full hexagonal architecture before the module needs it.

## Do / Don't

```ts
// ❌ domain logic reads the clock directly
export function isExpired(token: IToken): boolean {
  return token.expiresAt < new Date();
}

// ✅ the clock is a small port, passed in (clock.interface.ts)
export interface IClock {
  now(): Date;
}

export function isExpired(token: IToken, clock: IClock): boolean {
  return token.expiresAt < clock.now();
}
```
