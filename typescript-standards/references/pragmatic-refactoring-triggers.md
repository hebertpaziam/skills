# Pragmatic refactoring triggers

## Rules

- Refactor when the pain is present and recurring, not because a pattern fits in theory.
- Real triggers:
  - the same spot changes again and again, with growing friction;
  - tests are hard to write because of coupling or mixed side effects;
  - a contract is bloated or ambiguous;
  - a class or module has too many responsibilities;
  - conditionals keep growing for behavior variants;
  - the same rule is duplicated at several points.
- Without a trigger, leave it as it is.

## Do / Don't

```ts
// ❌ "a Strategy would be elegant here": no second variant exists yet
class TaxStrategy {}

// ✅ a third country branch appeared in the same function: now a lookup table is justified
const TAX_BY_COUNTRY: Record<string, number> = { BR: 0.17, US: 0.07, DE: 0.19 };
```
