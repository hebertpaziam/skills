# Rendering Strategies

Official docs: https://angular.dev/guide/ssr

## Decision matrix

| Requirement | Strategy |
| --- | --- |
| SEO and static content (marketing, docs) | SSG (prerendering at build time) |
| SEO and dynamic or personalized content | SSR (needs a Node server) |
| No SEO and high interactivity (dashboards, internal tools) | CSR (default) |
| A mix | Hybrid, chosen per route |

## House rules

- CSR is the default; add SSR or SSG only when SEO or first-paint needs justify the server and build cost.
- SSG output is static: it cannot hold user-specific data and needs a rebuild to change.
- With SSR, enable hydration. Use incremental hydration (`@defer` with hydrate triggers) for heavy sections, and event replay so early user events are not lost.
- Code that touches `window`, `document` or `localStorage` must not run on the server; guard it or move it to `afterNextRender`.
