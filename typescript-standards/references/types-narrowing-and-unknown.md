# Types: narrowing and unknown

## Rules

- Type uncertain input as `unknown`, never `any`.
- Narrow explicitly with type guards (`value is IUser`), `typeof`, `in`, `instanceof` or validation.
- A guard checks every field the type promises, not only one.
- Never use `as` to skip a check while uncertainty remains; see [types-strictness-and-assertions.md](types-strictness-and-assertions.md).

## Do / Don't

```ts
// ❌ checks one field and promises the whole type
function isUser(value: unknown): value is IUser {
  return typeof value === 'object' && value !== null && 'id' in value;
}

// ✅ checks everything the type promises
function isUser(value: unknown): value is IUser {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'name' in value &&
    typeof value.name === 'string'
  );
}
```
