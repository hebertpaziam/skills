# Types: errors and result shapes

## Rules

- State success and failure explicitly in contracts where failure is expected (validation, not found, denied).
- Prefer narrow, predictable error shapes (a union of known reasons) over a generic error object.
- Do not rely on exceptions alone for flows where expected failure is part of the contract; keep exceptions for the unexpected.
- If the project already uses a `Result` type, follow it. If not, do not build an internal framework for it.

## Do / Don't

```ts
// ❌ failure is invisible in the signature
function parseAge(input: string): number {
  throw new Error('invalid age');
}

// ✅ failure is part of the contract, with known reasons
export type TResult<TValue, TError> =
  | { ok: true; value: TValue }
  | { ok: false; error: TError };

function parseAge(input: string): TResult<number, 'not-a-number' | 'out-of-range'> {
  const age = Number(input);
  if (Number.isNaN(age)) {
    return { ok: false, error: 'not-a-number' };
  }
  return age < 0 || age > 150 ? { ok: false, error: 'out-of-range' } : { ok: true, value: age };
}
```
