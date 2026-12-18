# Architecture: functions vs classes

## Rules

- Functions and modules are the default form in TypeScript.
- Use a class only when internal state, identity, lifecycle, encapsulated invariants or real polymorphism justify it.
- Do not create classes to satisfy OO principles ritually, nor generic services, managers or handlers without real design pressure.

## Do / Don't

```ts
// ❌ a class with no state, only to hold a function
export class EmailNormalizer {
  normalize(email: string): string {
    return email.trim().toLowerCase();
  }
}

// ✅ a function in a module
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
```
