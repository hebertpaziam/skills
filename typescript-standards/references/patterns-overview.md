# Patterns: overview and when not to use

GoF patterns are solution vocabulary, not an initial architecture template.

## Rules

- Decision order:
  1. Try a function, module, composition, object literal or union.
  2. If repetition or variation keeps recurring, consider a pattern.
  3. Confirm against KISS and YAGNI ([principles-kiss-yagni.md](principles-kiss-yagni.md)).
- Most useful in pragmatic TypeScript: Factory Method, Builder, Adapter, Decorator, Facade, Proxy, Strategy, Observer, Command, State, Chain of Responsibility.
- Warning signs that a pattern came too early:
  - only one implementation and no pressure for variation;
  - introduced for a hypothetical future;
  - a function, module or object literal would do;
  - the code got harder to navigate or explain;
  - the new layer only forwards calls.
- If a pattern violates KISS and YAGNI, remove it and keep the simplest form.
- Catalog of what each family offers: [patterns-catalog.md](patterns-catalog.md).

## Do / Don't

```ts
// ❌ a Strategy hierarchy for two cases
interface IShippingStrategy {
  cost(weight: number): number;
}
class StandardShipping implements IShippingStrategy {}
class ExpressShipping implements IShippingStrategy {}

// ✅ a lookup of functions covers the same need
const SHIPPING_COST: Record<'standard' | 'express', (weight: number) => number> = {
  standard: (weight) => weight * 2,
  express: (weight) => weight * 5,
};
```
