# Types: utility types

## Rules

- Prefer native utilities (`Partial`, `Pick`, `Omit`, `Record`, `Readonly`, `ReturnType`) when they state the transformation clearly.
- Do not chain utilities until the type is unreadable.
- When a transformation recurs and has a meaning, give the result a name.

## Do / Don't

```ts
// ❌ unreadable chain, repeated in three places
type Input = Partial<Omit<Pick<IOrder, 'id' | 'status' | 'customerName'>, 'id'>>;

// ✅ named once, reused
export type TOrderUpdate = Partial<Pick<IOrder, 'status' | 'customerName'>>;
```
