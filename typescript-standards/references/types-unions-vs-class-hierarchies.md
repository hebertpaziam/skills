# Types: unions vs class hierarchies

## Rules

- Prefer discriminated unions and composition over class hierarchies for data variants.
- Use classes when state, identity, lifecycle, encapsulated invariants or real polymorphism justify them.
- Never introduce inheritance only to represent data variants.
- Every `switch` over a union ends with an exhaustive check, so adding a member fails the build.

## Do / Don't

```ts
// ❌ a hierarchy to represent two data variants
abstract class PaymentResult {}
class Approved extends PaymentResult {}
class Denied extends PaymentResult {}

// ✅ a discriminated union plus an exhaustive switch
type TPaymentResult =
  | { status: 'approved'; receiptId: string }
  | { status: 'denied'; reason: string };

function describe(result: TPaymentResult): string {
  switch (result.status) {
    case 'approved':
      return `Receipt ${result.receiptId}`;
    case 'denied':
      return result.reason;
    default: {
      const exhaustive: never = result;
      return exhaustive;
    }
  }
}
```
