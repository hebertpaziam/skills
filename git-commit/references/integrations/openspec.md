# OpenSpec Integration

Load only when `openspec/` exists at the repository root. Needs the `openspec` CLI.

## 1. Find related changes

```bash
openspec list --json      # name, completedTasks, totalTasks, status per active change
```

A change is related to the candidate set when:
- files under `openspec/changes/<name>/` are in it, or
- files it touches are named in that change's `proposal.md` Impact section (paths or the module folder they live in).

If the link is only a guess, say so in the plan rather than adding the footer silently.

## 2. Use them in the message

For each related change: use it as context for scope/body and add the footer `OpenSpec: <name>`
to the commit that carries its implementation.

## 3. Check progress

Use `completedTasks`/`totalTasks` from `openspec list --json` (fall back to counting `- [ ]` vs `- [x]`
in `tasks.md`).

- Pending tasks: show `N/M tasks done` in the plan. **Do not offer archive.**
- All done: add the archive question to the plan. It must say what archiving does: moves the change to
  `openspec/changes/archive/` and applies its delta specs to the listed `openspec/specs/<capability>/`
  (capabilities = folder names under `openspec/changes/<name>/specs/`).

## 4. Archive (only after an explicit yes in the plan)

Never archive without an affirmative answer. Never put the archive in an implementation commit.

1. Run the implementation commits from the plan first.
2. Record `git status --porcelain openspec/` so you can tell the archive's output from other pending edits.
3. Archive, one of:
   - **Delegate**: if the agent has a skill for archiving OpenSpec changes, invoke it for `<name>`. It may
     ask the user its own questions (spec sync) — relay them; do not answer for the user. It must not commit;
     the commit is made in step 5.
   - **CLI**: run `openspec archive <name>` **without `-y` and without `--no-validate`**. The user's yes in the
     plan is the answer to the CLI's "Proceed with spec updates?" prompt; when the shell is not interactive,
     answer it through stdin: `printf 'y\n' | openspec archive <name>`. Any other prompt the plan did not
     cover: stop and ask the user.
4. If archiving fails: show the error and create **no** archive commit. Implementation commits stay.
5. Stage only what the archive produced:

```bash
git add -A openspec/changes/<name> openspec/changes/archive/<date>-<name> openspec/specs/<capability> ...
git commit -m "docs(openspec): archive <name>"
```

Other OpenSpec edits that were already pending (step 2) stay out of this commit.

6. Report CLI warnings (e.g. proposal lint warnings) in the final summary.

If the candidate set already contains archived folders (moved into `openspec/changes/archive/`) together with
implementation code, split them into separate commits (see `splitting.md`).
