---
name: devvisual-git-engineering
description: Manage DevVisual Git workflows, atomic commits, Conventional Commits, staged change reviews, branches, pull requests, safe history operations, and release preparation. Use when planning, staging, reviewing, committing, merging, pushing, reverting, or releasing repository changes.
---

# DevVisual Git engineering

Read `docs/engineering/git-workflow.md` from the repository root for authorization, commit types and scopes, branches, pull requests, reverts, and releases. Use the [staged review checklist](references/review-checklist.md) for commit preparation and handoff.

1. Identify the task or goal, current branch, and whether HEAD exists. Read status, unstaged and staged diffs, and relevant untracked files. Identify unrelated user changes and preserve them.
2. Map dependencies across changes. Propose independently reviewable commits with the implementation, tests, and related documentation needed for each change. For a multi-commit batch, include the order, exact files or hunks, validation, and review considerations.
3. Screen candidate paths and content for secrets, generated files, tooling caches, and third-party notices. Keep the lockfiles and reviewed agent materials required by the change. Redact sensitive output.
4. Stage only explicitly authorized, reviewed paths or hunks. Inspect the exact staged diff, the staged file list, and the whitespace check. Draft a message that describes that diff. Run relevant checks and validate the message with the local tooling. Report actual pass, fail, or unexecuted status.
5. Present the proposed commit count, exact messages, staged set, checks, security findings, exclusions, and unrelated work. Obtain owner authorization before creating commits. Stop if the staged set or other material assumptions change after approval.
6. Create only the approved commits. Verify the resulting history and worktree. Treat switching branches, changing a remote, pushing, merging, tagging, and deploying as separate decisions. Never amend, bypass hooks, or rewrite published history on your own.

Commit approval does not authorize a push, release, or deployment. Never claim a check passed without evidence.
