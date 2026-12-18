# Types: generics

## Rules

- Use a generic only when the type truly varies and that variation must be propagated to the result.
- Keep generics small and constrained (`T extends ...`), with names that say what they are (`TItem`, `TKey`) once there is more than one.
- When an explicit union is enough, prefer it.
- Never add a generic just to look flexible.

## Do / Don't

```ts
// ❌ the generic adds nothing: T is never related to the result
function logValue<T>(value: T): void {
  console.warn(value);
}

// ✅ the variation is propagated to the result
function firstBy<TItem, TKey extends keyof TItem>(items: readonly TItem[], key: TKey): TItem[TKey] | undefined {
  return items[0]?.[key];
}
```
