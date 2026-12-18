---
name: git-commit
description: 'Create git commits with Conventional Commits through a phased pipeline: repo context (commitlint/czrc, scopes, branch issue), preflight (secrets, conflict markers, debug, large files), a confirmed plan that splits into several commits only when the diff mixes unrelated concerns, and a validated message. Optionally links OpenSpec changes and offers to archive completed ones in their own commit. Use when user asks to commit changes, create a git commit, or mentions "/commit". Stops at the commit: no push, no PR'
license: MIT
allowed-tools: Bash
---

# Git Commit

Analyze the real changes, check them, plan the commits, validate the messages, commit. The skill ends at the commit.

```
0 Context ─▶ 1 Preflight ─▶ 2 Plan (user confirms) ─▶ 3 Commit
```

Each phase names the reference it needs; load it then, not before.

## 0. Context

```bash
git status --porcelain
git diff --staged --name-status   # names only: never print diff content before preflight
git branch --show-current
git log -n 50 --format=%s         # scopes in use, language
ls -A | grep -E '^(commitlint\.config\..+|\.commitlintrc.*|\.czrc|package\.json)$'   # commit config
```

Read diff content (`git diff [--staged] -- <paths>`) only after preflight, and only for files it did not exclude.

**Candidate set** — what this run may commit:

- Something is staged → only the staged changes. The user chose them; leave the rest alone.
- Nothing staged → all tracked changes (`git diff`) **plus** untracked files
  (`git ls-files --others --exclude-standard`). Untracked files are listed by name in the plan.
- Candidate set empty → say there is nothing to commit and stop.

Also collect: repo commit config, scopes and language from the log, issue reference from the branch name
(rules in [references/message-rules.md](references/message-rules.md), loaded in phase 2).
If `openspec/` exists, load [references/integrations/openspec.md](references/integrations/openspec.md);
otherwise skip it entirely.

## 1. Preflight

Load [references/preflight.md](references/preflight.md) and run every check on the candidate set.
Report all findings together.

- **Stop** — conflict markers: show all findings (including warnings), tell the user to resolve and run `/commit` again, end the run.
- **Exclude** — secrets: the file leaves the candidate set; the rest goes on. Never print its contents.
- **Warn** — debug statements, large/binary files, `main`/`master` (with a branch offer): shown in the plan.

## 2. Plan

Load [references/splitting.md](references/splitting.md) and [references/message-rules.md](references/message-rules.md).

Default is **one commit**; split only when the candidate set mixes unrelated concerns. Draft each message and
validate it now, so the plan shows final messages.

Arguments given at invocation (type, scope, description) replace the inferred values; if they fail validation
they are rewritten, never dropped, and the change is listed under "Adjusted".

Show the plan once: commits with full messages and files, warnings, adjustments, pending questions (branch,
OpenSpec archive). The user confirms, adjusts, or asks for a single commit. This is the only confirmation
point; do not commit before it.

## 3. Commit

For each planned commit, in order:

1. Stage only its files: `git add <paths>`.
2. Re-check the message against the `message-rules.md` checklist if the user adjusted it.
3. Commit:

```bash
git commit -m "$(cat <<'EOF'
<type>[scope]: <subject>

<optional body>

<optional footers>
EOF
)"
```

4. If a hook rejects the commit, fix the cause and create a **new** commit; never `--no-verify`.

Then the OpenSpec archive, if the user said yes (see the integration reference).

Finish by listing the created hashes and subjects, plus any warnings from tools. Do not push or open a PR.

## Git Safety Protocol

- NEVER update git config
- NEVER run destructive commands (`--force`, `reset --hard`) without explicit request
- NEVER skip hooks (`--no-verify`) unless the user asks
- NEVER force push to main/master
- NEVER amend a commit that was already pushed
- NEVER commit or print secrets (see preflight); a hook failure means a new commit, not an amend
