# G008 — Git Branching and Merging

Status: Completed. G008 is integrated into green `main` at `d75ffbf`.

## Objective

Teach that a branch names a commit, switching changes the active snapshot, and merge outcomes depend on ancestry and file changes. Make unresolved state and the two parents of a resolved merge visible in the Vietnamese workspace.

## Scope and non-goals

Extend the two-file G007 fixture with `main` and one optional `topic` branch. Support `git branch`, `git branch topic`, `git switch BRANCH`, and `git merge BRANCH`, plus existing edit, add, commit, and status commands for resolution. Defer arbitrary names, deletion, renames, merge flags, autosquash, rebase, abort, remotes, and multi-line merge algorithms. All actions affect virtual state.

## Current repository context

G007 is integrated with post-merge application and governance CI green. Its reviewed Git lesson already has readonly snapshots, limits, and ordered events. Preserve the existing staging exercise and store history per lesson.

## Relevant skills and architecture constraints

Use the DevVisual simulator, technical content, visualization, security, and Git skills. Apply TDD, the existing React guidance, and independent review. Keep reference and merge decisions in the pure Git domain. Project event facts through the existing workspace timeline. Do not change simulation-core or introduce Git execution.

## Implementation milestones

1. Add domain tests for reference operations, ancestry, conflicts, resolution, and replay. Add a Chromium test before wiring the lesson into navigation.
2. Extend the Git domain with parent IDs, refs, pending merges, and deterministic merge outcomes. Keep the G007 fixture and bounds.
3. Add the lesson and native tables for branch targets, commit parents, and unresolved paths.
4. Resolve independent review findings, pass pinned verification, and prepare the exact integration batches.

## Progress checklist

- [x] Verify green main and create the G008 branch.
- [x] Define supported commands and state limits.
- [x] Observe failing tests before implementation.
- [x] Pass domain and Chromium checks.
- [x] Resolve independent review and pass pinned verification.
- [x] Integrate and verify PR and post-merge CI.

## Discoveries and blockers

Direct screen-reader speech verification remains outstanding. Use keyboard, native table, and reduced-motion checks in Chromium.

## Decision log

- `git branch topic` creates a ref at HEAD without switching. `git switch main|topic` selects an existing branch and loads its snapshot. The fixture requires a clean index and working tree, including no untracked lesson files, when switching to another branch or starting a merge. Real Git can preserve some compatible local changes. Branch commands are available only in the branching lesson, independently of the G007 staging history. See [Git branch](https://git-scm.com/docs/git-branch), [Git switch](https://git-scm.com/docs/git-switch), and [Git merge](https://git-scm.com/docs/git-merge).
- The fixture models the default fast-forward behavior. An ancestor target is already up to date. A descendant target advances the current branch without a new commit. Diverged refs compare both snapshots with their most recent common ancestor, making a two-parent commit when they merge cleanly. Log shows commits reachable from HEAD in reverse fixture creation order. See [Git merge](https://git-scm.com/docs/git-merge) and [Git merge-base](https://git-scm.com/docs/git-merge-base).
- Each file holds one editable line. Identical changes or a change on only one side merge automatically. Distinct changes to the same file yield markers in the working tree and an unresolved index entry. Status shows `UU` for both modified or `AA` for both added. HEAD stays fixed. Edit replaces the marked text, then add marks the path resolved. The lesson requires replacing its generated markers before staging. Real Git allows staging marker text. A merge commit can record the same tree as its first parent after resolution. See [Git merge conflict handling](https://git-scm.com/docs/git-merge#_how_conflicts_are_presented) and [Git status](https://git-scm.com/docs/git-status).
- Bound each session at two branch refs, two fixed paths, 120 code points per edit or commit message, and 12 commit snapshots. Generated markers are limited by the two source lines. An ordinary invalid command keeps state unchanged. A merge conflict emits its partial transition so playback displays the conflict.

## Validation commands

- `pnpm --filter @devvisual/web test src/workspace/git-repository/git-repository.test.ts`
- `pnpm exec playwright test tests/e2e/git-branching-merging.spec.ts`
- `pnpm verify`

## Measurable acceptance criteria

- Test branch creation and switching, duplicate or missing refs, dirty-state rejection, fast-forward and already-up-to-date paths, and a clean three-way merge.
- Test both-modified and both-added conflicts, preserved HEAD and clean paths, explicit edit and add resolution, and a merge commit with both parents. Verify replay reproduces the result and previous snapshots stay intact.
- Chromium reaches the lesson, shows current branch and ref targets, displays and resolves a conflict, and navigates playback by keyboard at 320 CSS pixels with reduced motion. The G007 staging exercise still passes.
- Independent review and pinned verification pass. Verify required CI both before and after integration.

## Final evidence and remaining risks

- The initial focused unit run reproduced four missing branch or merge transitions. The Chromium test then failed on the missing lesson link before UI implementation. The G007 staging and G008 branching Chromium flows both passed after implementation.
- Independent review confirmed reference changes, merge parent ordering, conflict semantics and replay, and identified gaps in branch-error coverage and lesson scope. A new scope regression test reproduced the staging leak. The fix restricted branch commands to the branching lesson and tests now assert duplicate, missing, dirty and malformed error codes. The plan and the lesson also identify the simulated clean-worktree restriction. Independent follow-up confirmed the fixes.
- `pnpm verify` exited 0 on Node 22.23.5, pnpm 10.12.4, uv 0.11.8, and Python 3.14.4. The verified working-tree SHA-256 before this evidence update was `20071d60f00d68e323415684c99b58bafa24abbc5cf4b8882be462dff7d00605`. Lockfile and whitespace checks, formatting, linting, type checks and builds passed. Results were 43 simulation-core, 63 web (18 virtual Git tests), 2 API, 11 Chromium and 3 verifier tests. The existing Starlette test-client deprecation warning remains.
- Chromium verified conflict resolution and keyboard playback with reduced motion at 320 CSS pixels. Visual inspection covered the unresolved state, file markers and parent rows at 320 and 1,440 pixels. Direct screen-reader speech remains unverified.
- Proposed batches are `docs(engineering): record g007 integration evidence` with `Goal: G007` (one file) and `feat(git): teach branching and merge resolution` with `Goal: G008` (eight files). Both messages passed the local commit check. Exact paths, messages and Git blob hashes are recorded in ignored `test-results/g008-prestage.json`.
- The exact approved batches were committed as `f4fa9d0` and `6236a59` using the configured hook. [PR #7](https://github.com/TheAnh-05-UIT/devvisual/pull/7) passed [application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46218537456) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46218537462). The rebase preserved both commit trees and messages. [Application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46218672067) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46218672011) passed on `main` at `d75ffbfd39ddd06befa163c55861329ca3ccd340`.
