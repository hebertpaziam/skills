# Types: runtime validation

## Rules

- TypeScript types do not exist at runtime: validate everything that enters from outside (APIs, storage, environment, query strings, queues).
- Validate at the boundary and convert to a safe internal shape once.
- Centralize validation in dedicated parsers or adapters (or the project's schema library), not in scattered checks.
- A parser returns the validated type through a guard or a schema; it never casts.

## Do / Don't

```ts
// ❌ casts the payload and trusts it
function parseUser(input: unknown): IUser {
  return input as IUser;
}

// ✅ validates with a guard, fails loudly at the boundary
export function parseUser(input: unknown): IUser {
  if (!isUser(input)) {
    throw new Error('Invalid user payload');
  }
  return input;
}
```

`isUser` is the full guard from [types-narrowing-and-unknown.md](types-narrowing-and-unknown.md). Call the parser where data enters, and let internal code receive `IUser` only.
