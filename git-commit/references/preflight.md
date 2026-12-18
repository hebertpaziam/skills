# Preflight

Checks run on the **candidate set** (see SKILL.md §0) before the plan is shown. Content checks look only at
**added lines**, never at pre-existing repository content.

## Commands

```bash
# Added lines of tracked changes (use --staged when the candidate set is the stage).
# Drop the "+++ b/<file>" headers; keep "@@" hunk headers for line numbers.
git diff -U0 | grep -vE '^\+\+\+ ' | grep -E '^(@@|\+)'

# Untracked candidates: every line counts as added. Scan by pattern, never print the file.
git ls-files --others --exclude-standard

# Run the secret checks first; pass excluded files as ':!<path>' to every later diff command.

# Binary / size
git diff --numstat          # "-	-" means binary
```

Line numbers come from the new side of the hunk header (`@@ -a,b +c,d @@` → first added line is `c`).

## Never print secret content

Do not `cat`, `head` or otherwise print a file suspected of holding secrets, not even to yourself.
Inspect it only through pattern matches that print the line number and a masked value, for example:

```bash
grep -nE 'AKIA[0-9A-Z]{16}' .env | sed -E 's/(AKIA[0-9A-Z]{4})[0-9A-Z]{12}/\1************/'
```

Show the user the file, line and pattern name with the value masked. A file already excluded by its name needs
no content scan.

## Outcomes

| Finding | Kind | Effect |
| --- | --- | --- |
| Secret-like file or content | **Exclude** | File leaves the candidate set; the rest goes on |
| Conflict markers | **Stop** | Run ends before the plan |
| Added debug statements | Warn | Shown in the plan |
| New binary or file > 1 MB | Warn | Shown in the plan |
| Current branch is `main`/`master` | Warn + offer | Shown in the plan |

Run every check and report **all** findings at once, so the user fixes everything in one pass.

## Exclude: secrets

File names: `.env`, `.env.*`, `*.pem`, `*.key`, `id_rsa*`, `credentials.json`.
Templates such as `.env.example` / `.env.sample` are not findings.

Added-line patterns:

| Pattern | Meaning |
| --- | --- |
| `-----BEGIN [A-Z ]*PRIVATE KEY-----` | PEM private key |
| `AKIA[0-9A-Z]{16}` | AWS access key id |
| `ghp_[A-Za-z0-9]{36}` / `github_pat_[A-Za-z0-9_]{20,}` | GitHub token |
| `xox[baprs]-[A-Za-z0-9-]{10,}` | Slack token |

The file is left out of the candidate set: never `git add` it. If it was already staged, unstage it with
`git restore --staged <file>` (an untracked file needs nothing). Include it only after the user explicitly
releases that file (e.g. `fixtures/fake.pem` is a test fixture). If nothing is left, say so and end.

## Stop: conflict markers

Added lines starting with `<<<<<<<` or `>>>>>>>`, and `=======` alone on a line inside such a block.
Report file and line for each marker line. Show no plan. Also list the other findings (exclusions, warnings,
the `main`/`master` warning) so the next run holds no surprises.

## Ending a stopped run

Print the findings, say what the user must do (resolve the conflict) and that `/commit` should be run again.
Do not wait in a loop, do not edit files to fix it, and create no commit.

## Warn: debug statements

Added lines containing any of: `console.log`, `console.debug`, `console.trace`, `debugger`, `print(`,
`pprint(`, `breakpoint()`, `pdb.set_trace`, `fmt.Println`, `System.out.println`, `var_dump(`, `dd(`.
Lines in test files are not findings. Show file:line in the plan. Do not block.

## Warn: large or binary files

Newly added files over 1 MB, or binary. Show name and size.

## Warn + offer: protected branch

When `git branch --show-current` is `main` or `master`, warn in the plan and offer to create a branch named
from the plan (`<type>/<short-kebab-subject>`). Accepting creates and switches to it before committing;
declining commits on the current branch. Never block. Not offered on a stopped run.
