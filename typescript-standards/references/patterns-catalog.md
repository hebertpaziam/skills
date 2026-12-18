# Patterns: catalog

Read [patterns-overview.md](patterns-overview.md) first. Patterns here are options, not a checklist.

## Creational

- Prefer a plain factory before Abstract Factory.
- Builder only when construction is truly incremental and stays valid and readable.
- Be skeptical of Singleton: it adds global coupling and makes tests harder.
- Prototype is rare in TypeScript and usually loses to a clear factory.

## Structural

- Adapter: excellent when an external API does not fit the internal contract.
- Decorator: add behavior without bloating the original implementation.
- Facade: reduce coupling with a complex subsystem.
- Proxy: cache, lazy access, authorization or access control.
- Bridge, Composite and Flyweight need strong justification.

## Behavioral

- Strategy: a real interchangeable algorithm.
- Observer: event flows, without letting it become diffuse coupling.
- Command: encapsulate an action, a queue, undo or structured dispatch.
- State: explicit states with different behavior.
- Template Method, Visitor and Interpreter need very strong justification in application code.

## Do / Don't

```ts
// ❌ the domain depends on the vendor's response shape
const price = vendorResponse.data.items[0].amt_cents;

// ✅ an Adapter converts at the boundary, once
export function toPrice(response: IVendorResponse): IPrice {
  return { amountInCents: response.data.items[0]?.amt_cents ?? 0 };
}
```
