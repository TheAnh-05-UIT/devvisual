# G016 — Docker learning path

Status — Completed. Work started from verified main at `b08d31cfe7625d507d9b48672502d2de21cdc4f7`.

## Objective

Deliver the complete Vietnamese Docker course. Learners read four concepts, practice three scenarios in order, and explain what they observed in a two-part assessment.

## Scope and non-goals

Ship the eight lessons in the [Docker blueprint](../../product/docker-curriculum.md) through the existing course and workspace routes. Preserve both G015 guided links and all standalone labs. No simulator command, persistence, registry access, Docker daemon access, new dependency or release change is in scope.

## Current repository context

[G015](guided-workspace.md) integrated in PR #17. It provides the shared session, isolated attempts, deterministic playback and accessible guided progress. The Docker overview still contains previews and standalone simulator links. The other courses retain honest preview or simulator availability.

## Relevant skills and architecture constraints

Use writing-plans, test-driven development and Ponytail for focused changes. Follow DevVisual technical content review for command examples and Web Design Guidelines for learner interaction. [ADR 0005](../../adr/0005-curriculum-and-lab-boundary.md) keeps authored curriculum, task checks and the simulation engine separate. Learner progress is in memory until G021.

## Implementation milestones

1. Add a failing Playwright course journey and failure-before-recovery assertions for the Docker resources scenarios.
2. Author four theory lessons, three guided lab definitions and one two-scenario assessment. Add them to a single ordered course outline and preserve existing preview and simulator URLs.
3. Reuse the Docker session with independent lifecycle, bridge and named-volume attempts. Check fresh structured results, expected positive and negative outcomes, and state or event evidence.
4. Connect theory, labs and assessment using native keyboard controls and explicit previous and next destinations. Verify outcomes and explanations, reflow in both themes and absence of external course requests.
5. Run pinned verification, isolated browser matrix and independent technical and code review. Record the exact proposed Git batch for approval.

## Progress checklist

- [x] Verify G015 integration and all three required checks on main.
- [x] Establish the red course and lab cases.
- [x] Implement the eight lessons, guided scenarios and assessment.
- [x] Complete technical review, browser inspection and local quality gates.
- [x] Obtain exact Git approval and verify integration.

## Discoveries and blockers

The Docker Engine references describe Linux Engine 29. Docker Desktop on macOS and Windows uses a Linux VM for Linux containers. Existing lab fixtures use one known image, a modeled loopback mapping, one named network and one bounded note. All command examples use current simulator behavior. Direct screen-reader speech is still a G012 release gate.

## Decision log

- Preserve the G015 lessons as optional warm-ups and keep the standalone simulator links in the Docker overview. Use eight explicitly ordered lessons for the full course.
- Use native disclosures for concept checks and descriptions in theory. Use native labeled radio inputs to require a finding and a reason in the assessment.
- Each guided criterion consumes a fresh outcome and preserves progress through playback. The one intentional connectivity failure must match the specific probe, expected error code and fixture state before it advances the network practice.
- Dockerfile builds, registry access, actual TCP connections and volume file I/O are explanatory only. Learner commands continue to be browser simulation.

## Validation commands

Run `corepack pnpm --filter @devvisual/web build` before E2E. Reproduce missing flows with `corepack pnpm exec playwright test tests/e2e/docker-course.spec.ts --project=chromium --workers=1`, then run the pinned `corepack pnpm verify` and the full serial Chromium, Firefox and WebKit suites as required. Inspect production screenshots in light and dark at desktop, tablet and narrow mobile widths, and measure horizontal overflow at 320 CSS px.

## Measurable acceptance criteria

- The Docker overview links all eight reviewed lessons in the blueprint order. Each lesson has an objective, an example, a check with rationale and an appropriate previous or next destination. All legacy links still resolve.
- A learner completes lifecycle practice by observing image acquisition, creation, start, stop, restart and removal while retaining the image. Both listing commands distinguish running from stopped containers. Replaying or submitting unrelated commands does not advance completion.
- Network completion observes an expected failed name probe before connecting both running containers to the same user-defined network, then confirms both modeled routes. Volume completion reads the supplied note after replacing the writer with a reader mounted to the same volume.
- A learner can work through the course and assessment from the overview on desktop and mobile, using keyboard controls and reduced motion. Assessment feedback requires a choice and supporting reason. Retry works without affecting other scenarios.
- Technical and code review, local verification, and three required GitHub jobs all have actual evidence. G012 remains In Review and public rollout remains NO-GO.

## Final evidence and remaining risks

The first browser run found four links in the previous outline where the complete course requires eight. Initial integration passed 16 focused Chromium tests. Independent reviewers reproduced or traced false credit after an early implicit pull, premature container removal, and deletion or overwrite of the named volume. New checks exercise these cases, including a red test that received completion credit after the original note was overwritten and restored. Review also caught retry links shown before submission and loss of sibling assessment state. Retry now requires both choices, and the lesson route retains draft and submitted responses when a learner revisits a lab. Windows WebKit passed 29 of 32, with three pre-existing skip-link focus failures reproduced against the hash-verified G015 production build.
The production screenshots exposed a light backdrop behind the network label in dark theme. A focused Chromium test reproduced the old `rgb(239, 244, 235)` background. The guided network label now uses the same surface as the state panel. The regression, keyboard course journeys at 1280 and 390 CSS px, expected bridge probe failure and recovery, and volume replacement cases passed.

Pinned `corepack pnpm verify` used Node 22.23.5, pnpm 11.29.0, uv 0.13.10 and Python 3.14.10. Lockfile checks, formatting, lint, types, both production builds, 4 verifier tests, 43 simulation-core tests, 103 web tests and 2 API tests passed. The combined verifier passed with 32 Chromium tests. The existing API test-client deprecation warning remains. Windows Firefox and isolated Ubuntu WebKit each passed all 32 tests with zero failures, skips or flaky retries. Both ran against the same production files. The Ubuntu browser image was restored at its pinned digest after a local cache miss. The Windows WebKit focus diagnostics remain in the local evidence directory.

The Chromium audit captured 10 screenshots and checked 24 combinations of theory, guided networking and assessment pages in both themes across 320, 390, 768 and 1280 px. Horizontal reflow passed and these sessions recorded zero requests outside the local preview. Minimum sampled text contrast was 6.84:1. Evidence and build asset hashes are in `playwright-report/g016-course-visual/`. Source digest `c72c9b1a4ecf6ffbe11c16fe725a7e4e16cbaa11129d96360d392f1fc85a57c6` precedes the final evidence-only update.

The owner approved the exact 19-file batch in `test-results/g016-prestage.json`. Hooked commit `94b72bc` integrated in [PR #18](https://github.com/TheAnh-05-UIT/devvisual/pull/18). Rebase preserved the approved tree and complete message at `d9af6783acad46cd5a54629f1ff00708a1110c14`. All three required jobs passed on the PR and on that exact main revision. [PR application and container checks](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46585097712), [PR governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46585097668), [main application and container checks](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46585384762), [main governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46585384916).

Lesson practice is intentionally browser-only. Direct screen-reader speech remains unverified.
