# Architecture: API design

## Rules

- A public API (functions, factories, builders, adapters, modules) is small, semantic and hard to misuse.
- Name functions and parameters after the domain.
- Up to three simple parameters stay positional. With more, with optional ones, or with parameters that always travel together, take one options object.
- No boolean parameter that switches behavior: split into two functions, or use a union of named modes.
- Do not build giant configuration objects when the case is simple.

## Do / Don't

```ts
// ❌ booleans flip the behavior; call sites read as "true, false"
declare function sendEmail(to: string, subject: string, body: string, html: boolean, urgent: boolean): void;

// ✅ options object, named modes
export interface ISendEmailOptions {
  to: string;
  subject: string;
  body: string;
  format?: 'text' | 'html';
  priority?: 'normal' | 'urgent';
}

declare function sendEmail(options: ISendEmailOptions): void;
```
