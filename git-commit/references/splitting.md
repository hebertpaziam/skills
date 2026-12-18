# Plan and Splitting

Always load this file in the plan phase: it decides the number of commits and holds the plan format.

Default: **one commit**. Propose several only when the candidate set holds groups of changes with no relation
to each other. When in doubt, do not split.

## Signals of mixed concerns

- Unrelated types with no dependency between them (a `fix` in one module and an independent `docs` change).
- Different top-level modules/scopes (e.g. `sonarqube-audit/` and `angular-standards/`).
- OpenSpec artifacts (archived changes, `openspec/specs/`) mixed with implementation of something else.
- Formatting-only or rename-only churn mixed with logic changes.

Size is not a signal: two unrelated one-line changes are still two concerns.

## Not a reason to split

- Tests that accompany the code they test → **same commit** as that code.
- A module plus its docs/config directly required by it.
- Many files with the same purpose (a rename across 40 files is one commit).

## Grouping procedure

1. List the candidate set (`git status --porcelain`, `git diff --stat`).
2. Cluster by scope/module, then merge clusters that depend on each other (code + its tests).
3. Order commits so each leaves the repo coherent (dependencies first, OpenSpec archive last).
4. Stage per file with `git add <paths>`. If two concerns live in one file and splitting needs interactive
   `git add -p`, keep the whole file in one commit and say so in the plan.

## Plan format

Show each commit's full message (header, body if any, footers) and files. Omit the Warnings, Adjusted and
Questions lines when empty. Offer "single commit" only when the plan has more than one commit.

Single commit:

```
Plan (1 commit)
  1. feat(cart): multiply item price by quantity
       Refs: ABC-123
     files: src/cart/total.js, src/cart/total.test.js

Confirm / adjust
```

Several commits:

```
Plan (3 commits)
  1. fix(sonarqube-audit): handle stale analysis task
       OpenSpec: harden-sonarqube-audit
     files: scripts/lib/sonar-api.mjs, tests/sonar-api.test.mjs
  2. docs(angular-standards): fix signals example
     files: references/signals.md
  3. docs(openspec): archive harden-sonarqube-audit      [only if you say yes below]
     files: openspec/changes/harden-sonarqube-audit → archive, openspec/specs/audit-report

Warnings: console.log added in scripts/audit.mjs:42; on branch main (offer: create branch feat/…)
Adjusted: your type `doc` → `docs`; subject shortened, detail moved to body
Questions: archive harden-sonarqube-audit? Moves the change to archive and applies its delta specs
           to openspec/specs/audit-report (all 8 tasks done)

Confirm / adjust / single commit
```

The user may confirm, adjust, or collapse into a single commit (one message covering everything, validated as usual).
