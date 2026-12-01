# G018 — Git learning path

Status — Completed. Integrated via PR #20 and verified on main at `3b786e33a4138039500f75959de57508e9feebbe`.

## Objective

Help beginners predict which file contents Git commits, explain what a branch points to, and finish a modeled merge after reviewing a conflict.

## Scope and non-goals

Publish two readings paired with two guided lessons over the existing Git fixtures. Preserve the course catalog, standalone labs, and both existing guided courses. Keep history in memory and leave real Git execution, new simulator commands, networking, remote repositories, dependencies, and learner persistence outside this change.

## Current repository context

G017 integrated in [PR #19](https://github.com/TheAnh-05-UIT/devvisual/pull/19) with three passing checks on the exact main revision. The Git overview links two standalone labs and a planned lesson. The workspace already models revisions and file snapshots, an active branch, and a bounded pending merge. The independent guided attempt hook and shared guided layout are available.

## Relevant skills and architecture constraints

Apply DevVisual technical content review, writing-plans, test-driven development, web-design-guidelines and independent review. Follow [ADR 0005](../../adr/0005-curriculum-and-lab-boundary.md). Author static Vietnamese lessons under `apps/web/src/learning/`. Keep dispatch in the existing Git workspace and check completion only on fresh typed outcomes against relevant before and after state. Use Git's official documentation for [recording changes](https://git-scm.com/book/en/v2/Git-Basics-Recording-Changes-to-the-Repository), [status columns](https://git-scm.com/docs/git-status/2.53.0), [branching and merging](https://git-scm.com/book/en/v2/Git-Branching-Basic-Branching-and-Merging) and [merge conflicts](https://git-scm.com/docs/git-merge/2.53.0).

## Implementation milestones

1. Cover the catalog, theory-first navigation and guided Git sessions with a red Playwright test.
2. Author the two theory and practice pairs with concept checks, examples, technical sources and support limits.
3. Compose a Git guide over the existing session and attempt hook. Require a staged snapshot distinct from the latest working copy. Require diverged branch commits, a modeled pending conflict, a resolved index and a two-parent commit.
4. Cover false credit, replay, reset and narrow-screen keyboard navigation. Preserve earlier courses and both standalone routes.
5. Run pinned verification, the browser matrix and visual and technical reviews. Record the exact proposed commit. Integrate only after the required approval and successful CI.

## Progress checklist

- [x] Verify G017 on main and create the G018 branch from that revision.
- [x] Establish the red case and add focused progress tests.
- [x] Implement the Git course and verify initial guided task progression.
- [x] Complete technical review, visual review and local verification.
- [x] Obtain exact Git approval and verify integration.

## Discoveries and blockers

The existing model limits branch names to `main` and `topic`, paths to two files, and text and history to lesson bounds. Model `edit` is a DevVisual-only command. Real Git may switch with compatible working changes, while this lab requires a clean tree and index. Some Windows WebKit legacy focus checks previously failed on earlier bases. Use the digest-pinned Ubuntu runner for the full WebKit gate.

## Decision log

- Pair working tree, index and commit theory with preserving a staged snapshot. Pair branch and merge theory with recovering from a content conflict.
- Require modeled evidence for each outcome. Accept meaningfully equivalent content and commit messages if the same state invariants hold. Replay has no effect on guided completion.
- Preserve standalone state and the authored bounds for Git. G012 public rollout remains NO-GO. Direct screen-reader speech remains unverified.

## Validation commands

Build with `corepack pnpm --filter @devvisual/web build`. Run `corepack pnpm exec playwright test tests/e2e/git-course.spec.ts --project=chromium --workers=1` against the build, followed by `corepack pnpm verify` and full serial Firefox and WebKit runs. Check the same production assets across browsers. Inspect desktop, tablet and phone layouts in both themes including 320 CSS px.

## Measurable acceptance criteria

- The catalog and Git overview lead to a four-lesson sequence with concept checks and working previous and next routes. Both standalone labs retain their original URLs.
- A completed staging practice commits previously staged README content while a later edit remains in the working tree. A test covers an incorrect status or commit that must not earn credit.
- A completed merging practice preserves the two diverged tips through a conflict, stages a resolved file, and produces a commit with both parents. Playback reproduces the earlier conflict, preserves focus, and earns no new progress.
- Both themes retain usable responsive layouts and keyboard guidance. Relevant browser and technical reviews and verification results are recorded.
- The correct PR and integrated main revision pass application quality, container smoke, and commit governance. G012 and assistive-technology limitations remain visible.

## Final evidence and remaining risks

The baseline Chromium run found two old lab links instead of four published lessons and no guided merge terminal. The first production candidate passed 10 focused Chromium checks and 4 unit tests. Independent review verified the technical content against Git's reference and reproduced progress defects after a premature fast-forward and after resolving README while another file was in conflict. It also found a learner could get stuck after staging a one-line conflict marker and replacing it with valid text. New unit assertions failed on all three cases before the fixes, then the focused Git suites passed 23 checks. The adapter now verifies that each branch changed README relative to the same modeled merge base. A fresh README stage can earn credit during a pending merge once README is resolved, while the final commit still requires every conflict to be resolved. Browser coverage now tests replay while in progress and reset after completion.

An initial pinned run passed 38 Chromium tests. Follow-up review reproduced one more false credit case when a learner finished a different, later merge with a conflict only in `notes.txt`. The new regression failed before binding the remaining README checks to the pending merge's two tips and merge base. A pinned run with that fix passed 38 Chromium tests and 112 web tests. Visual inspection then found light backgrounds behind dark-theme Git merge and HEAD labels. A focused assertion failed with the old background `rgb(239, 244, 235)` instead of the dark panel's `rgb(25, 38, 32)`. Both labels now use the guided panel surface.

Pinned `corepack pnpm verify` passed on Node 22.23.5, pnpm 11.29.0, uv 0.13.10 and Python 3.14.10 after the progress and dark-label regressions were fixed. The verifier ran lockfile checks, formatting, lint, types, both builds, 4 verifier tests, 43 simulation-core tests, 112 web tests, 2 API tests and 38 Chromium tests successfully. The known API test-client deprecation warning remains. The source digest `98a6ec8b41056503f9d6525cabf509d2566d32b621186f6ed4da140fdf9b265b` precedes the final evidence-only update.

Windows Firefox and isolated Ubuntu WebKit passed all 38 tests each without skips, failures or flaky retries. The WebKit runner installed the locked browser and disconnected its network before testing. The browser fixture matches the locally verified production assets by SHA-256. The visual audit sampled 32 route, theme and viewport combinations at 320, 390, 768 and 1280 CSS px, including real staged and conflicting states. It captured 12 screenshots, measured a minimum sampled text contrast of 6.84:1, and recorded zero requests outside loopback. Evidence is in `playwright-report/g018-course-visual/`.

The owner approved the 20 exact paths, blob hashes and commit message in `test-results/g018-prestage.json`. Hooked commit `b84d612f7ad3c94d755054dff5af81d121882bc2` passed all three required jobs on [PR #20](https://github.com/TheAnh-05-UIT/devvisual/pull/20). Rebase preserved the approved tree and message on main at `3b786e33a4138039500f75959de57508e9feebbe`. Application quality, container smoke and commit governance passed again on that integrated revision. [PR application and container checks](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46657226314), [PR governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46657226110), [main application and container checks](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46657762878), [main governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46657762732).

Direct screen-reader speech remains unverified. G012 public rollout remains NO-GO.
