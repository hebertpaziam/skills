# Principles: LIFT

Apply before creating any type, helper, module, class, adapter, factory or abstraction.

## Rules

- **Locate**: find existing contracts, types, helpers, patterns and modules.
- **Identify**: what already solves part of the problem, and where duplication is emerging.
- **Find**: the smallest coherent point of reuse, extension or composition.
- **Try to be DRY**: remove real duplication without over-engineering. Judging what is "real" is in [principles-kiss-yagni.md](principles-kiss-yagni.md).

## Do / Don't

```ts
// ❌ a second money formatter, because the first was never searched for
export function formatPrice(cents: number): string {
  return (cents / 100).toFixed(2);
}

// ✅ search the codebase first (for example grep for "toFixed" under src), then reuse or extend
import { formatMoney } from '@app/shared/format-money';
```
