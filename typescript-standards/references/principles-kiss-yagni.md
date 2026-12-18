# Principles: KISS, YAGNI and duplication

## Rules

- **KISS**: choose the simplest solution that stays correct and readable.
- **YAGNI**: no extensibility, generics, strategies, factories or extra layers without a current need. An abstraction that exists only for a hypothetical future should not exist yet.
- Similar-looking code is not necessarily duplication. Extract an abstraction when it is the same rule, the same variation and the same direction of evolution.
- Do not unify snippets that look alike but evolve for different reasons. Small, local duplication beats an opaque, premature abstraction.
- Mental test: if I change one, will the other almost certainly change for the same reason? If not, do not abstract yet.

## Do / Don't

```ts
// ❌ layers for a second payment provider that does not exist
export interface IPaymentProvider {
  charge(amountInCents: number): Promise<void>;
}
export class PaymentProviderFactory {
  create(): IPaymentProvider {}
}

// ✅ one function until a second provider appears
export async function chargeCard(amountInCents: number): Promise<void> {
  await cardGateway.charge(amountInCents);
}
```

```ts
// ✅ these look alike today but change for different reasons (postal rules vs access policy): keep them apart
function isValidZipCode(value: string): boolean {
  return /^\d{5}$/.test(value);
}
function isValidAccessCode(value: string): boolean {
  return /^\d{5}$/.test(value);
}
```
