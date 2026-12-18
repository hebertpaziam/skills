# Tailwind CSS

Official docs: https://tailwindcss.com/docs/installation/framework-guides/angular

Use **Tailwind v4** practices only. v3 patterns break the build.

## House rules

- Add it with `ng add tailwindcss`; manually: `npm install tailwindcss @tailwindcss/postcss postcss`.
- PostCSS config in `.postcssrc.json`: `{ "plugins": { "@tailwindcss/postcss": {} } }`.
- Import in the global stylesheet with `@import 'tailwindcss';` (SCSS: `@use 'tailwindcss';`).
- Never create `tailwind.config.js` and never use `@tailwind base/components/utilities`; theme configuration lives in CSS variables.
- Before adding a utility, check the project's existing styling conventions ([component-styles.md](component-styles.md)); do not duplicate a class the project already provides.
