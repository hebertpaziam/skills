# Architecture: modules and files

## Rules

- Each module has one understandable responsibility. Separate domain, external boundary, parsing, persistence and side effects when it reduces coupling.
- The domain module does not depend on transport or IO details when that hurts testing and evolution. Prefer direct imports over circular webs.
- Organize by domain or responsibility, not by generic suffixes. File names say what the file is for.
- One contract per file, unless the types are strongly cohesive. Do not scatter micro-files without a readability gain.
- File naming, kebab-case: `<name>.interface.ts`, `<name>.enum.ts` (with its label map), `<name>.generator.ts`. An interface or an enum never lives in a file that is not dedicated to it.
- Import through the project's path aliases. Use `import type` for imports used only as types, so they vanish at build time and cannot create cycles.

## Do / Don't

```ts
// ❌ deep relative import of a type, loaded at runtime
import { IOrder } from '../../orders/order.interface';

// ✅ alias, type-only import
import type { IOrder } from '@app/orders/order.interface';
```

```
src/orders/
  order.interface.ts      order.generator.ts
  order-status.enum.ts    order.parser.ts
```
