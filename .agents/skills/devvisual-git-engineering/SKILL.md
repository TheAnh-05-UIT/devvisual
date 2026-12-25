---
name: devvisual-git-engineering
description: Commit, branch, pull request and release rules enforced in the DevVisual repository. Use when staging, committing, merging, reverting or releasing changes here.
---

# DevVisual Git engineering

Read `docs/engineering/git-workflow.md` for commit types, scopes and authority. These points differ from a default Git workflow:

1. `commitlint` rejects a message without a scope from the list in `commitlint.config.mjs`. Check a draft with `node scripts/check-commit-messages.mjs --edit <file>` before committing. The hook needs the Node version from `.node-version` on `PATH`.
2. Other worktrees of this repository live under `playwright-report/`, which Git ignores. Run `git worktree list` before any cleanup, and never delete that directory.
3. Split commits by behavior. Each one carries its tests and docs and builds on its own.
4. Before each commit, compare `git diff --cached --stat` with the intended change and run `git diff --cached --check`.
5. Get owner authorization for commits. Pushing, merging, tagging and deploying each need their own. Report the checks that ran with their actual results.
