# Tooling: ESLint and Prettier

Reference baseline that enforces the base rules mechanically. Load it only when configuring or reviewing a
project's lint and formatting. When the project already has its own config, follow that config and use this
file only to spot rules that are missing.

## Rules

- ESLint (flat config, `typescript-eslint`) guarantees the mechanical rules; Prettier owns formatting.
- Type-aware linting is on (`projectService`), because several rules need type information.
- `eslint-config-prettier` goes last, so no stylistic rule fights Prettier.
- Never disable a rule inline to get past it; fix the code or change the shared config.

## Rule map

| Skill rule | Enforced by |
| --- | --- |
| Never `any` | `@typescript-eslint/no-explicit-any` |
| Interfaces start with `I` | `@typescript-eslint/naming-convention` |
| No `../../` or deeper imports | `no-restricted-imports` |
| `import type` for type-only imports | `@typescript-eslint/consistent-type-imports` |
| No floating promises | `@typescript-eslint/no-floating-promises` |
| Exhaustive `switch` on unions | `@typescript-eslint/switch-exhaustiveness-check` |
| No non-null assertion `!` | `@typescript-eslint/no-non-null-assertion` |
| Single quotes, semicolons, formatting | Prettier |

Several of these are already in `strictTypeChecked`; listing them keeps the intent visible and survives a
future change of preset.

## Do / Don't

```js
// eslint.config.mjs
import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/naming-convention': [
        'error',
        { selector: 'interface', format: ['PascalCase'], custom: { regex: '^I[A-Z]', match: true } },
      ],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['../../*'], message: 'Use a path alias instead of deep relative imports.' }] },
      ],
    },
  },
  prettier,
);
```

```json
// .prettierrc
{ "singleQuote": true, "semi": true }
```

```ts
// ❌ caught by the config above
import { Order } from '../../orders/order';
interface Order { id: string }
fetchOrder(id); // floating promise

// ✅
import type { IOrder } from '@app/orders/order.interface';
await fetchOrder(id);
```

## Check

- The project's own lint config wins when it differs from this baseline.
- Path aliases used in imports exist in `tsconfig` `paths`.
