# Async and promises

## Rules

- Every promise is awaited, returned, or explicitly marked `void` with a reason. A promise nobody handles hides its error.
- `catch (error: unknown)`: narrow before using it. When rethrowing, keep the original with `new Error('message', { cause: error })`.
- Expected failures are part of the contract: return a typed result (see [types-errors-and-result-shapes.md](types-errors-and-result-shapes.md)). Throw only for the unexpected.
- `Promise.all` for independent tasks; sequential `await` when one step needs the previous; `Promise.allSettled` when partial failure is acceptable.
- Cancellable operations accept an `AbortSignal` and pass it down (`fetch(url, { signal })`). An abort is the caller's decision: rethrow it unchanged.
- `fetch` rejects only on network failure or abort. HTTP errors resolve: check `response.status` / `response.ok` yourself.
- Do not mark a function `async` if it never awaits, and do not mix `.then` chains with `await` in one function.

## Do / Don't

```ts
// ❌ floating promise, untyped error, sequential work that is independent
saveAudit(order);
try {
  const user = await loadUser(id);
  const orders = await loadOrders(id);
} catch (e) {
  console.error(e.message);
}

// ✅ handled, parallel where independent
void saveAudit(order); // fire-and-forget: audit loss is acceptable
const [user, orders] = await Promise.all([loadUser(id, signal), loadOrders(id, signal)]);

// ✅ fetch: abort passes through, network failure keeps its cause, 404 is a result
let response: Response;
try {
  response = await fetch(`${USERS_URL}/${encodeURIComponent(id)}`, { signal });
} catch (error: unknown) {
  if (signal?.aborted === true) {
    throw error;
  }
  throw new Error('Network failure while fetching user', { cause: error });
}
if (response.status === 404) {
  return { ok: false, error: 'not-found' };
}
if (!response.ok) {
  throw new Error(`Unexpected status ${String(response.status)}`);
}
return { ok: true, value: parseUser(await response.json()) };
```

## Check

- No promise is left floating without `void` and a reason.
