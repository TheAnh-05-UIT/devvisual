# Staged review checklist

Compare `git status --short`, `git diff`, `git diff --cached`, `git diff --cached --stat`, and `git diff --cached --check`. For an unborn branch, inspect untracked files and the staged diff without assuming `HEAD` exists. Verify additions, deletions, renames, paths, executable modes, and affected tests.

For each proposed commit, record its position in the batch, exact message, purpose, staged paths or hunks, prerequisite commits, commands and observed results, security findings, exclusions, and review risks. Recheck the staged diff immediately before committing. If it differs from what the owner approved, stop and request renewed authorization.

For a first baseline, follow the First baseline section of `docs/engineering/git-workflow.md` instead of inventing earlier milestone commits. For merge or release work, review the actual final commit message or the artifact and release boundary before seeking approval.
