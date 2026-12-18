# Types: interface generators

## Rules

- Every interface has a generator, including output and derived interfaces (for example `IOrderSummary`).
- The generator uses `faker.js`, lives in `<name>.generator.ts` (kebab-case) and covers at least every required field. Overrides are welcome when they keep the contract valid.
- Location: next to the interface. If the project keeps generators in a separate tree, mirror the interface's path there.
- Enum fields use `faker.helpers.enumValue(MyEnum)`; branded ids go through their constructor (`toUserId(faker.string.uuid())`). Enums and brands need no generator of their own.
- Signature: `(overrides: Partial<IThing> = {}, seed?: number)`. A generator never defaults the seed.
- One seed per execution. `faker.seed()` is global, so a generator calls it only when it **receives** a seed, and never forwards a seed to the generators it composes. The caller (a test) creates the seed and passes it to the top generator only.

## Do / Don't

```ts
// ❌ always reseeds (the default seed makes every call reseed): every line item repeats the same values
export function generateOrderLineItem(seed = 1): IOrderLineItem {
  faker.seed(seed);
  return { sku: faker.string.alphanumeric(8), quantity: faker.number.int({ min: 1, max: 9 }) };
}
```

```ts
// ✅ order-line-item.generator.ts: seeds only when it receives a seed
export function generateOrderLineItem(
  overrides: Partial<IOrderLineItem> = {},
  seed?: number,
): IOrderLineItem {
  if (seed !== undefined) {
    faker.seed(seed);
  }
  return { sku: faker.string.alphanumeric(8), quantity: faker.number.int({ min: 1, max: 9 }), ...overrides };
}

// ✅ order.generator.ts: the root receives the seed, children never do
export function generateOrder(overrides: Partial<IOrder> = {}, seed?: number): IOrder {
  if (seed !== undefined) {
    faker.seed(seed);
  }
  return {
    id: faker.string.uuid(),
    lineItems: faker.helpers.multiple(() => generateOrderLineItem(), { count: 3 }),
    ...overrides,
  };
}
```

## Layouts

- Side by side: `src/orders/order.interface.ts` and `src/orders/order.generator.ts`.
- Mirrored tree: `src/orders/order.interface.ts` and `src/mock/generators/orders/order.generator.ts`.
