# Message Rules

Format, validation checklist and precedence rules for commit messages.

## Format

```
<type>[optional scope][!]: <subject>

[optional body]

[optional footer(s)]
```

## Types

| Type       | Purpose                        |
| ---------- | ------------------------------ |
| `feat`     | New feature                    |
| `fix`      | Bug fix                        |
| `docs`     | Documentation only             |
| `style`    | Formatting/style (no logic)    |
| `refactor` | Code refactor (no feature/fix) |
| `perf`     | Performance improvement        |
| `test`     | Add/update tests               |
| `build`    | Build system/dependencies      |
| `ci`       | CI/config changes              |
| `chore`    | Maintenance/misc               |
| `revert`   | Revert commit                  |

## Precedence

Apply the first source that defines a rule; fall through for rules it leaves undefined:

1. Repository config: `commitlint.config.*`, `.commitlintrc*`, `package.json#commitlint`, `.czrc`.
   Find it with `ls -A | grep -E '^(commitlint\.config\..+|\.commitlintrc.*|\.czrc|package\.json)$'`
   (a bare glob fails in shells like zsh when nothing matches). Read it as text and apply `type-enum`, `scope-enum`, `header-max-length`, `subject-case`.
   Do not run commitlint — the repo's `commit-msg` hook does that. If the config is dynamic JS that
   cannot be read statically, apply only what is readable and say the hook has the final word.
2. Conventions learned from `git log` (scopes in use, language).
3. Defaults in this file.

Scope: if `scope-enum` exists and the inferred scope is not in it, pick one from the list or omit the scope.
Reuse scopes already present in `git log -n 50 --format=%s` (e.g. keep `sonarqube-audit`, do not invent `audit`).

## Validation checklist (run before every `git commit`)

A message that fails any item is rewritten and re-validated. Never commit an unvalidated message.

- [ ] Header matches `type(scope)!: subject`; scope and `!` optional
- [ ] Type is in the allowed list (`doc:` → `docs:`; a missing type gets one)
- [ ] Header ≤ 72 chars (or the repo's `header-max-length`); move detail to the body
- [ ] Subject starts lowercase, except proper nouns/acronyms (or the repo's `subject-case`), imperative mood ("add", not "added"/"adds"), no trailing period
- [ ] Blank line between header and body, and between body and footers
- [ ] Breaking change coherence (below)
- [ ] No secrets or file contents pasted into the body

## Breaking changes

`!` in the header and a `BREAKING CHANGE: <impact>` footer must appear together.

- Footer without `!` → add `!` to the header and list it under "Adjusted" in the plan (it can trigger a major release).
- `!` without footer → add the footer; if the impact is unknown, ask the user.

```
feat(api)!: remove deprecated endpoint

BREAKING CHANGE: /v1/users was removed, use /v2/users
```

## Footers

- Issue reference derived from the branch name (`feat/ABC-123-login` → `Refs: ABC-123`;
  `42-fix-login` or `fix/#42-login` → `Refs: #42`). Do not duplicate a reference already in the message.
- Use `Closes #123` only when the user says the commit closes the issue.
- OpenSpec: `OpenSpec: <change-name>` (see `integrations/openspec.md`).

## Choosing type and body

- Type comes from what the diff does. When the diff is ambiguous (e.g. a behaviour change that is not clearly
  a bug), the branch prefix (`feat/`, `fix/`, `docs/`…) is the tie-breaker.
- Scope: reuse one from `git log`; if history uses the type without a scope (`docs: …`), keep it unscoped.
- Body: add one when the subject alone does not explain *why*, when the commit groups several changes, or
  when the header had to be shortened. Wrap at 72 columns. Skip it for self-explanatory changes.

## Language

Write in the dominant language of recent commits (`git log -n 20 --format=%s`). English when the repo has no history.

## User overrides

Type, scope or description given at invocation replace the inferred values. They go through the same checklist:

- When one fails, rewrite it keeping its meaning (`doc` → `docs`, lowercase the first word unless it is a
  proper noun or acronym, drop the trailing period, shorten the header and move the rest to the body).
- Never fall back to the inferred value instead of the user's.
- List every change made to the override under "Adjusted" in the plan, so the user sees it before confirming.
- If the description claims more than the diff shows, keep it and note the mismatch in the plan.
