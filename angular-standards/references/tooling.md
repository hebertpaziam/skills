# Tooling (CLI, MCP and new projects)

Official docs: https://angular.dev/tools/cli

## House rules

- Prefer the CLI over creating files by hand: `ng g c|s|d|p|g path/name` for component, service, directive, pipe and guard.
- There is no route generator: generate a component, then add it to the `Routes` array in `app.routes.ts`.
- Add Angular libraries with `ng add` (it installs and runs the init schematics), not `npm install`. Update with `ng update @angular/core @angular/cli`.
- Validate with the scripts configured in the project's `package.json` (lint, typecheck/build, tests). Do not invent commands, and do not run `ng build` when the project does not expose it as a script.
- Proxy API calls in development with a `proxyConfig` in the `serve` target (`src/proxy.conf.json`).

## Creating a new project

Unless the user says otherwise: latest stable Angular, and Signal Forms for forms (v21+, see [signal-forms.md](signal-forms.md)). Choose the command in this order:

1. A specific version was requested: `npx @angular/cli@<version> new <name>`.
2. No version, and `ng version` succeeds: `ng new <name>`.
3. No version, and `ng version` fails: `npx @angular/cli@latest new <name>`.

When creating a new project with the CLI, do not pass a version unless the user asked for one.

## Angular CLI MCP server

Run with `npx -y @angular/cli mcp` (command `npx`, args `["-y", "@angular/cli", "mcp"]` in the host's MCP config).

- Default tools: `get_best_practices`, `search_documentation`, `find_examples`, `list_projects`, `onpush_zoneless_migration`, `ai_tutor`.
- Experimental tools need `-E <name>`: `build`, `test`, `e2e`, `modernize`, `devserver.start|stop|wait_for_build`.
- `--read-only` registers only tools that do not modify the project; `--local-only` only tools that work offline.
