# Types: collections and immutability

## Rules

- Prefer `Record` when string or number keys are enough; use `Map` only for its API, controlled iteration order or non-serializable keys.
- Use `readonly` (and `ReadonlyArray`, `as const`) in shared contracts to state that data must not change after creation.
- Expose reads and encapsulate mutation where domain rules require it.
- Controlled local mutation is fine when it is the simplest, clearest approach; do not impose ritual immutability.

## Do / Don't

```ts
// ❌ Map with string keys and no need for its API
const labels = new Map<string, string>([['paid', 'Paid']]);

// ✅ plain Record, serializable and easy to type
const LABELS: Record<string, string> = { paid: 'Paid' };

// ✅ Map when keys are objects
const cache = new Map<IUser, number>();
```

```ts
// ✅ shared contract that cannot be mutated by consumers
export interface IReport {
  readonly id: string;
  readonly lines: readonly IReportLine[];
}
```
