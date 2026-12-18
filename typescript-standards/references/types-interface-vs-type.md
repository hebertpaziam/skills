# Types: interface vs type

## Rules

- Use `interface` for object contracts and stable public surfaces. The name starts with `I` (`IOrder`).
- Use `type` for unions, intersections, mapped and utility aliases, and expressive modeling.
- Every interface lives in its own file (`<name>.interface.ts`) and has a generator; see [types-interface-generators.md](types-interface-generators.md).
- Never declare an interface inside an implementation file (services, helpers, UI code, state stores).
- Do not create an interface or type where a direct alias is enough.

## Do / Don't

```ts
// ❌ interface inside an implementation file, no prefix
// order.service.ts
interface Order {
  id: string;
}

// ✅ order.interface.ts
export interface IOrder {
  id: string;
  customerName: string;
}

// ✅ a union is a type
export type TOrderEvent = { kind: 'created' } | { kind: 'cancelled'; reason: string };
```
