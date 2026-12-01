# G015 — Interactive learning experience

Status — Completed. Work started from verified main at `f380c7f6bfb231f5cc38f5eb96b25e604dfce27c`.

## Objective

Let a learner move from the Docker theory preview to a guided attempt, inspect a goal, try a command, recover from a simulator error, and replay or reset the attempt. Offer two small lessons over the same registered Docker lifecycle simulator to prove attempt isolation.

## Scope and non-goals

Add guided course lessons, a compact task panel, bounded per-attempt progress, and responsive composition of the existing workspace controls. Keep the G014 theory and standalone practice links available. Persistence, the complete Docker curriculum, new simulator operations, and public rollout are outside this goal.

## Current repository context

The course reader and legacy practice routes are integrated through [G014](application-ui-redesign.md).

## Relevant skills and architecture constraints

Follow [G013 experience design](../../product/learning-experience-v2.md), [ADR 0005](../../adr/0005-curriculum-and-lab-boundary.md) and the [Docker blueprint](../../product/docker-curriculum.md). Use the DevVisual simulator and visualization skills, UI UX Pro Max, React composition guidance, and Superpowers TDD and verification.

## Implementation milestones

1. Reproduce missing guided navigation and the missing independent attempt in `tests/e2e/guided-workspace.spec.ts`.
2. Author two Docker guides in `learning/docker-guides.ts`. Add a lazy guided view at the existing course lesson routes and links from the overview and architecture preview.
3. Connect guided attempts to the existing workspace session renderer and Docker model. Use `workspace/docker-guide-progress.ts` to update an in-memory step index from fresh structured results. Verify event-based and read-only outcomes, simulator errors, and playback isolation.
4. Present the active task, optional hint and copyable example before the terminal on mobile and beside it on desktop. Keep state and playback visible at 1280×800 and make the guide outline a native disclosure.
5. Run pinned verification, verify all three Playwright browsers against an identical static build, inspect theme and viewport screenshots and resolve material findings from independent review. Prepare an exact Git approval batch.

## Progress checklist

- [x] Verify G014 integration and main checks.
- [x] Verify the new guided tests fail on the integrated base.
- [x] Implement the guided lesson and separate attempts, then pass focused browser checks.
- [x] Review browser rendering, accessibility and all required local quality checks.
- [x] Obtain exact batch approval and verify integration.

## Discoveries and blockers

The base lacked guided routes and tasks. Full local verification and the browser matrix run serially to stay within host capacity. Exact Git batch approval is required before integration.

## Decision log

- Use the existing Docker lifecycle fixture for “Chạy container đầu tiên” and “Kiểm tra kho image”. Each authored lesson ID owns its own history and bounded progress. The lesson body may unmount when leaving the guided route, so the attempt state stays local to the guided view.
- Complete steps from successful structured results and state. The read-only inspection step uses the existing parser and a successful image-list command with the sample image in state. Apply progress only to submitted commands. Replay drives the timeline and state preview.
- The terminal, state views, command dispatch and playback remain shared with standalone labs. A reset clears only the current guided attempt.
- The Docker simulation uses a fixed `busybox:1.37.0` image. Image retrieval and process starts are modeled, with zero registry or daemon requests from learner commands. Docker Engine can pull a missing image when running a container. [Image pull](https://docs.docker.com/reference/cli/docker/image/pull/), [Image list](https://docs.docker.com/reference/cli/docker/image/ls/), [Container run](https://docs.docker.com/reference/cli/docker/container/run/).

## Validation commands

Run focused Playwright tests on the existing base to record the red case, then run `corepack pnpm verify` with the pinned Node and pnpm after implementation. Verify Firefox and WebKit in the isolated Ubuntu runner and review screenshots at desktop, tablet and narrow mobile sizes. On a host where the default Chromium workers exhaust resources, rerun the same production preview suite with `corepack pnpm exec playwright test --project=chromium --workers=1 --reporter=json`. In the isolated runner, use the locked Playwright CLI with the Firefox and WebKit projects and one worker per run.

## Measurable acceptance criteria

- A learner can enter a guided exercise from the course, inspect the goal, recover from an invalid command, advance in order, replay an earlier result and reset.
- At 1280×800 the objective, command field, state heading and playback controls fit in the viewport. At 320 and 390 CSS px the layout reflows and the outline starts collapsed. Hints, navigation, feedback, reset and playback work with keyboard and reduced motion.
- Fresh read-only success and state-changing outcomes are evaluated from structured simulator results. Failed or unrelated commands never advance a task. Two guides that reference the same simulator keep different histories and results, including after switching between them.
- Standalone URLs, deterministic simulator behavior, theme choices and G014 flows remain covered. Review, verify, integrate and record remote evidence before reporting completion.

## Final evidence and remaining risks

The initial focused browser check failed on the G014 base because the guided practice entry was absent. After implementation, both initial guided tests and all six existing course tests passed in Chromium. Independent review identified Play hover contrast, a task that assumed a specific container name, and missing lesson navigation. Follow-up review confirmed the fixes and verified that stdout inherits the terminal foreground while the stderr and standalone lab styles keep their existing behavior.

The production screenshot audit found that light-theme stdout used the page's muted color at 2.04:1 contrast. A focused Playwright assertion reproduced the result before the fix and passed after rebuilding the web app. The final visual audit inspected eight screenshots across both themes at 1280×800, 768×1024 and 390×844, and measured reflow at 320 CSS px. The objective, command input, state heading and playback fit at 1280×800, with the initial playback control ending at y=727. No tested width overflowed horizontally. The tested browser sessions made no external requests. Minimum sampled text contrast was 6.84:1, and terminal stdout measured 13.23:1. Local visual evidence is in `playwright-report/g015-guided-visual/`.

Pinned verification used Node 22.23.5, pnpm 11.29.0, uv 0.13.10 and Python 3.14.10. On the final implementation `corepack pnpm verify` passed frozen-lock checks, formatting, lint, typing, 4 verifier tests, 43 simulation-core tests, 103 web tests, 2 API tests and both production builds. The combined command exited 1 after parallel Chromium workers exhausted Windows resources. The full production preview suite then passed separately with one worker in Chromium, with 27 passes, zero failures, zero skips and zero flaky retries. Firefox and WebKit each passed the same 27 tests in the isolated Ubuntu 24.04 runner against a byte-identical copy of the production build, also with zero failures, skips or flaky retries. The API test-client deprecation warning remains. Verified source digest `ab674d64dbdac6c5f04d4a7a74b63ae647208d19d604323d716dd224e9c3bbc5` precedes this evidence-only update.

The owner approved the exact eleven-file batch in `test-results/g015-prestage.json`. Hooked commit `b3906da` integrated in [PR #17](https://github.com/TheAnh-05-UIT/devvisual/pull/17). The rebase retained the approved tree and full commit message on main at `b08d31cfe7625d507d9b48672502d2de21cdc4f7`. Application quality, container smoke and commit governance passed on the PR and on that exact main revision. [PR quality and container checks](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46471865523), [PR governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46471865410), [main quality and container checks](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46472306432), [main governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46472306229).

G012 public rollout remains NO-GO. Direct screen-reader speech remains a release gate.
