# Types: domain modeling

## Rules

- Name types after the domain, not after technical accidents (`ICustomer`, not `IUserDto2`).
- Keep internal domain types separate from external transport shapes when it removes ambiguity, and convert at the boundary. Do not treat an API response shape as the domain model by default.
- Use types to make invalid states impossible (unions with a discriminator instead of optional flags).
- Entity ids are branded types, so `UserId` and `OrderId` cannot be swapped. Build a brand only inside one function that validates the value; that `as` is the one allowed. The brand and its constructor live in one file beside the interface that uses it (`user-id.ts`).
- The constructor throws, because a bad id inside the system is a bug. Input from outside goes through a parser that validates the whole shape and calls the constructor (a `value is IUser` guard cannot check a brand).
- Use `undefined` for absence. Use `null` only when an external contract (JSON, an API) requires it, and convert it at the boundary.

## Do / Don't

```ts
// ❌ ids are interchangeable strings; absence is a mix of null and undefined
declare function findOrder(userId: string, orderId: string): IOrder | null | undefined;

// ✅ branded ids, one way to say "absent"
export type TUserId = string & { readonly __brand: 'UserId' };
export type TOrderId = string & { readonly __brand: 'OrderId' };

export function toUserId(value: string): TUserId {
  if (value.length === 0) {
    throw new Error('Invalid user id');
  }
  return value as TUserId;
}

declare function findOrder(userId: TUserId, orderId: TOrderId): IOrder | undefined;
```

```ts
// ✅ invalid states are unrepresentable
type TPayment =
  | { status: 'pending' }
  | { status: 'paid'; receiptId: string };
```
