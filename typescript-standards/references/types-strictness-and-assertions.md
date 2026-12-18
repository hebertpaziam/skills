# Types: strictness and assertions

## Rules

- `tsconfig` enables `strict` plus `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` and `noImplicitOverride`. (`strict` already includes `useUnknownInCatchVariables`.)
- Use `as` only after the value was validated at runtime, or in `as const`. Never use it to silence the compiler.
- Never use the non-null assertion `!`: narrow the value or handle the absence.
- `satisfies` checks a value against a type without widening it; `as const` freezes literal tables and label maps.
- When types do not line up, fix the model, not the call site.

## Do / Don't

```ts
// ❌ hides a missing key and trusts unvalidated JSON
const item = itemsById[id]!;
const user = JSON.parse(text) as IUser;

// ✅ handles absence and validates first
const item = itemsById[id];
if (item === undefined) {
  return undefined;
}
const raw: unknown = JSON.parse(text);
const user = parseUser(raw);
```

```ts
// ✅ keeps literal types and still checks the shape
export const ROUTES = {
  home: '/',
  orders: '/orders',
} as const satisfies Record<string, string>;
```

## Check

- A cast appears only right after a guard or parser, or in `as const`.
