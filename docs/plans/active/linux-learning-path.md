# G017 — Linux learning path

Status — Completed. Integrated via PR #19 and verified on main at `0fd510cfbdeef0875ef1e434443b857b88c8c7e0`.

## Objective

Teach learners to locate a file, recover from removing a non-empty directory, select the applicable permission class, and follow a process through stop, pending termination, and continuation.

## Scope and non-goals

Publish four short readings and four guided practices using the existing virtual filesystem and process and permission models. Keep standalone routes and the finished Docker path available. There are no new simulation commands, dependencies, host execution, persisted transcripts, or release changes.

## Current repository context

G016 integrated in [PR #18](https://github.com/TheAnh-05-UIT/devvisual/pull/18). It ships authored lesson types, reader, navigation, native concept checks, and the separate guided Docker attempt. Linux currently links only standalone labs from its course outline.

## Relevant skills and architecture constraints

Use writing-plans, test-driven development, DevVisual technical content review, Web Design Guidelines and independent review. Follow [ADR 0005](../../adr/0005-curriculum-and-lab-boundary.md). Keep typed lesson content and guided success checks apart from simulation command handling. Confirm real-system behavior from [Linux path resolution](https://man7.org/linux/man-pages/man7/path_resolution.7.html), [GNU chmod](https://man7.org/linux/man-pages/man1/chmod.1.html), [Linux signals](https://man7.org/linux/man-pages/man7/signal.7.html) and the documented simulation bounds.

## Implementation milestones

1. Reproduce missing Linux course routes and expectations with a browser test.
2. Author four paired readings and labs with prerequisites, objectives, sources, worked examples and checks with a reason.
3. Reuse the existing guided layout, run history, terminal, state and timeline. Evaluate submitted commands and typed results without changing the simulator.
4. Verify a full keyboard journey and all four recovery paths. Verify reflow in both themes, legacy routes, bounded attempts and preservation of the Docker course.
5. Run local quality gates and the browser matrix. Review findings and record the exact Git approval request.

## Progress checklist

- [x] Verify all G016 jobs on main.
- [x] Establish the red case on the G016 base.
- [x] Implement the Linux path and guided checks.
- [x] Complete technical review, visual review and local verification.
- [x] Obtain exact Git approval and verify integration.

## Discoveries and blockers

The filesystem and permission models use separate virtual state. The latter treats the learner as one fixed account with modeled groups. The process model has three initial PIDs and omits real signal handlers and privileged execution. Windows WebKit has three known legacy skip-link focus failures observed on G015 and G016. Use the digest-pinned Ubuntu browser runner for the full WebKit gate.

## Decision log

- Each pair presents theory before practice. The course keeps standalone entry points for all four existing labs.
- Guided activity stays in memory. Fresh typed commands, expected errors, ordered events and relevant fixture state determine completion. Replay is view-only.
- The permission lab restores owner read access after an expected denial. The process lab distinguishes stopping a process from terminating it, including a permission refusal.
- G012 stays In Review and public rollout remains NO-GO.

## Validation commands

Build with `corepack pnpm --filter @devvisual/web build`, then check `corepack pnpm exec playwright test tests/e2e/linux-course.spec.ts --project=chromium --workers=1`. Run the pinned `corepack pnpm verify` and the additional browser projects on the final production files. Inspect representative screens at desktop, tablet and phone widths in both themes and check reflow at 320 CSS px.

## Measurable acceptance criteria

- The catalog opens the Linux course and links four published theory and lab pairs in order. Keyboard next and previous navigation, focus recovery, and all old standalone routes remain covered.
- Each guide requires a fresh supported error and an observable recovery in the simulator. A wrong command with a similar error and replay alone earn no credit.
- Learners distinguish path resolution from permissions, remove files and empty directories appropriately, read with the applicable permission class, and replay the ordered process events for PID 101.
- Existing Docker and Linux standalone regressions pass. The course is usable at the tested desktop and small widths in both themes. Technical details are independently reviewed.
- Verify all three mandatory GitHub jobs before and after integration. Direct screen-reader speech remains unverified.

## Final evidence and remaining risks

The first Chromium run found four legacy links where the course requires eight routed lessons. The first candidate passed 20 of 22 focused Linux and Docker checks. It exposed an ambiguous legacy test locator and the inherited light panel background in the dark guided filesystem. Both were corrected with focused checks that preserve standalone behavior. Independent review reproduced relative path and equivalent-command credit errors in three red unit tests. The revised adapter compares prior and next state, exact read-only or negative commands, and structured mutation events. Follow-up regression tests pin the absolute and parent path forms and both removed entry kinds. The Linux content now clarifies numeric modes, real PID 1 rules and supported reset paths.

Pinned `corepack pnpm verify` passed with Node 22.23.5, pnpm 11.29.0, uv 0.13.10 and Python 3.14.10. Both lockfile checks, formatting, lint, type checks, both production builds, 4 verifier tests, 43 simulation-core tests, 106 web tests, 2 API tests and all 36 Chromium tests passed. The existing API test-client deprecation warning remains. The worktree matched source digest `11a7ffc225da1d02d752c8ec36ef5c1228331ee6ff5d85c290c574534fcc9ba8` before this evidence-only update.

The combined Ubuntu browser setup reached the download timeout. The last retry was interrupted before producing results. Separate serial runs on Windows Firefox and Ubuntu WebKit each passed all 36 tests with zero failed, skipped or flaky cases using Playwright 1.65.1. The production files match the Ubuntu browser fixture by SHA-256. The Ubuntu runner used the digest-pinned Microsoft browser image and disconnected its network before serving the app locally.

Chromium checked 32 route, theme and viewport combinations at 320, 390, 768 and 1280 CSS px and captured 12 screenshots. Sampled text contrast never fell below 6.84:1. The tested sessions made zero requests outside the loopback preview. Evidence is in `playwright-report/g017-course-visual/`. Independent content and implementation review informed the regressions above.

Local verification preceded approval of the exact reviewed course batch in `test-results/g017-prestage.json`. Direct screen-reader speech remains unverified.

The approved course commit `ba60587d3fbbe44cb13f711f54dab616519e3ad7` opened [PR #19](https://github.com/TheAnh-05-UIT/devvisual/pull/19). [Application quality](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46642901048/job/142626412472) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46642901225/job/142626412802) passed. [Container smoke](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46642901048/job/142626413030) failed while resolving the Alpine OpenSSL packages. The Alpine package repository supplied `3.5.9-r2` while the runtime image required `3.5.9-r1`. The follow-up updates only `libcrypto3` and `libssl3` to the matching exact `3.5.9-r2` versions. Alpine records backports for CVE-2026-107493 and CVE-2026-124709 in this revision. [Alpine package recipe](https://github.com/alpinelinux/aports/blob/451182c954b0df3bb2cfa3072612dddd3563dbe1/main/openssl/APKBUILD).

Both images built with `docker compose build --pull` in a disposable project. After correcting the package version query in the local smoke helper, a second `docker compose up --no-build --wait` used those same images. Both services became healthy on loopback. The web root, SPA fallback, bundled notices and API health passed, and the running web image reported both OpenSSL packages at `3.5.9-r2`. Image IDs and logs are in `playwright-report/g017-openssl-runtime.log` and `playwright-report/g017-openssl-smoke.log`. Independent review found no blocker in the two pins. Integration now requires separate exact approval for the follow-up batch and all three GitHub checks on the corrected PR head and the integrated revision. This smoke check is local integration evidence. G012 remains NO-GO.

The owner approved the exact two-file follow-up in `test-results/g017-container-prestage.json`. Commit `26184536e6ab9d7313923a4a2d1677a04e7ebb6a` passed all three required jobs on [PR #19](https://github.com/TheAnh-05-UIT/devvisual/pull/19). Rebase preserved both approved trees, commit messages and their order at `3d8035c5f3ac266902ebacac75b2b3c7bd4df0d5` and `0fd510cfbdeef0875ef1e434443b857b88c8c7e0`. All three jobs passed again on the integrated main revision. [PR application and container checks](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46646738212), [PR governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46646738134), [main application and container checks](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46647167026), [main governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46647167477).
