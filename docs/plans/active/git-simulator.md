# G007 — Git Simulator

Status: Completed. G007 is integrated into green `main` at `f536431`.

## Objective

Teach how the working tree, index, and last commit can contain different versions of the same file. Give learners a Vietnamese exercise that makes each copy and every transition visible.

## Scope and non-goals

Use a repository fixture with a single line of history, one initial commit, and two fixed file names. Teach editing, `git status --short`, `git add FILE`, `git commit -m MESSAGE`, and `git log --oneline`. Defer branch management and merges to G008. Ignore rules, wildcards, deletion, renames, hooks, configuration, remotes, and object storage are outside G007.

## Current repository context

G003 provides the bounded command engine. G004 provides the terminal and event playback, and G005 and G006 exercise the same workspace using separate in-memory domains. G006 is integrated with green application and governance checks on the base revision.

## Relevant skills and architecture constraints

Use the DevVisual simulation, technical content, security, architecture, visualization, and Git skills. Use TDD, the existing React guidance, and independent review. Put the Git behavior in a pure TypeScript module. The UI projects state and events and presents output. All learner input remains in memory. The simulator cannot access Git, the host filesystem, or the network.

## Implementation milestones

1. Record the subset against Git 2.50 command documentation and define domain and browser acceptance tests.
2. Implement and verify snapshots, short status, staged commits, ordered events, and bounded replay.
3. Link the exercise from the Git learning card. Add an accessible snapshot comparison to the existing workspace.
4. Resolve review findings, pass pinned verification, and prepare atomic integration.

## Progress checklist

- [x] Verify main and create the G007 branch.
- [x] Record supported behavior and bounded state.
- [x] Observe failing tests before implementation.
- [x] Pass domain and browser checks.
- [x] Resolve independent review and pass pinned verification.
- [x] Integrate and verify PR and post-merge CI.

## Discoveries and blockers

Screen-reader speech verification remains outstanding. Treat browser accessibility assertions and visual inspection as separate evidence.

## Decision log

- The initial snapshot tracks `README.md`. The optional `notes.txt` starts absent. `edit FILE TEXT` is a teaching-only action that sets a single line in the working tree. Quoted strings are supported by the command engine. A file's text and each nonempty commit message have a 120 Unicode code-point limit. A session retains at most 12 commits, including the seed. Reset starts the fixture again. Each file snapshot is immutable.
- `git status --short` reports `X` as index versus HEAD and `Y` as working tree versus index. The supported codes are space, `M`, `A`, and `??` for untracked files. A clean state produces no output. Output uses a fixed order. See [Git status](https://git-scm.com/docs/git-status).
- `git add FILE` copies the working version of one fixture file into the index. Later edits leave that index entry unchanged until that file is added again. Passing an absent file fails. See [Git add](https://git-scm.com/docs/git-add).
- `git commit -m MESSAGE` records the current index as a whole and leaves the working tree unchanged. No staged change means no new commit. Each commit gets a teaching ID such as `c02`, not a Git object hash. `git log --oneline` prints these teaching IDs and messages newest first. See [Git commit](https://git-scm.com/docs/git-commit/2.50.0) and [Git log](https://git-scm.com/docs/git-log/2.50.0).
- The runtime emits one ordered event for each effective edit, index update, or commit. Read-only commands, invalid input, and unchanged edits or adds leave the snapshot and event history unchanged.

## Validation commands

- `pnpm --filter @devvisual/web test src/workspace/git-repository/git-repository.test.ts`
- `pnpm exec playwright test tests/e2e/git-simulator.spec.ts tests/e2e/landing.spec.ts`
- `pnpm verify`

## Measurable acceptance criteria

- Domain tests show one path with staged and unstaged changes at the same time and a commit recording only the staged version. Test untracked, staged-new, modified, and clean short statuses.
- Domain tests verify a read-only log, rejected host-like paths and unsupported subcommands, bounded text and history, deterministic results, and replay from ordered event payloads.
- Chromium reaches the Git lesson from the landing page, changes the three snapshots, and replays them without changing the current repository. A 320 px keyboard and reduced-motion exercise verifies the narrow layout.
- Independent correctness, architecture, security, content, and accessibility review is complete and pinned local verification passes. Both required GitHub Actions runs pass before and after integration.

## Final evidence and remaining risks

- Tests initially failed on the missing Git domain module and the missing Git link. Focused Vitest passed all 12 domain tests after implementation. Playwright passed all three focused Git and landing-page checks.
- Independent review confirmed snapshot semantics, status codes, bounds, event projection, and host isolation. It identified a misleading Vietnamese takeaway about re-staging. The wording now makes clear that add updates the index while leaving working-tree contents intact. Follow-up review confirmed the correction.
- `pnpm verify` exited 0 on Node 22.23.5, pnpm 10.12.4, uv 0.11.8, and Python 3.14.4. The worktree SHA-256 before this documentation update was `518c7bebd915f97088d629a83bef933be7d27cb019144499f797e232a7074dcc`. Formatting, lint, types, lockfile checks, whitespace, and production builds passed. The run passed 43 simulation-core tests, 57 web tests (12 G007 domain tests), 2 API tests, 10 Chromium tests, and 3 verifier tests. The existing Starlette test-client deprecation warning remains.
- Chromium keyboard and reduced-motion coverage passed at 320 CSS pixels. Visual inspection covered the three snapshots at 1,440 and 320 pixels and the active timeline item on mobile. Screen-reader speech remains unverified.
- Proposed commits are `docs(engineering): record g006 integration evidence` with `Goal: G006` (one file) and `feat(git): teach staging and commit snapshots` with `Goal: G007` (12 files). Both messages passed the repository's local commit governance check. The exact paths, messages, and Git blob hashes are recorded in ignored `test-results/g007-prestage.json` for the staged review.
- The exact approved batches were committed as `19f7912` and `2e37317` using the configured hook. [PR #6](https://github.com/TheAnh-05-UIT/devvisual/pull/6) passed [application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46215462631) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46215462622). The rebase preserved both commit trees and messages. [Application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46215675744) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46215675780) passed on `main` at `f5364316d4536cac62298ec0f394b8824e0b1848`.
