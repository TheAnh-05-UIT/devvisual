# G013 — Product UX and learning architecture

Status — Completed. The planning batch was reviewed and integrated. G014 is the first application change.

## Objective

Turn DevVisual's working Vietnamese simulator exercises into a coherent beginner learning journey while preserving the standalone labs. Define the Docker reference path, common visual and interaction standards, incremental implementation and measurable acceptance criteria for G013–G022.

## Scope and non-goals

Audit the running baseline at desktop, tablet and phone widths. Review comparable educational structures, specify a design system, course routes and a content model, and reconcile the roadmap. Configure the first small G014 batches without implementing the UI during G013. No simulator extensions, storage infrastructure, new credentials, public deployment or real execution are in scope. G012 remains In Review with public rollout at NO-GO.

## Current repository context

Base `f7a6727d27a462b83c349c38c7f6c7979c101a02` includes G012 integration, whose application, container and commit checks passed. The existing `ApplicationShell` links directly to `/workspace` routes. `LessonWorkspace` owns lesson definitions, simulator state by domain and playback. The running G012 web artifact shares the same app, simulation, infrastructure and build-input scope as the audited Git tree. [G012 execution plan](g012-security-remediation.md), [main application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46352169485), [main commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46352169575).

## Relevant skills and architecture constraints

Use UI UX Pro Max and Web Design Guidelines for visual audit, Vercel React Best Practices and Vercel Composition Patterns for focused view composition and lazy-loading, and the DevVisual architecture, technical-content and Git skills. Apply Superpowers planning, test-driven development and verification to each implementation batch. Keep the simulation core framework-independent. Curriculum describes guidance and references a lab. Existing domain adapters determine results and task completion. Preserve keyboard behavior, simulation-only execution and the G012 release hold. [V2 experience](../../product/learning-experience-v2.md), [curriculum ADR](../../adr/0005-curriculum-and-lab-boundary.md).

## Implementation milestones

1. **G013 baseline and architecture.** Capture the actual running interface and compare teaching references. Record the design, Docker syllabus, architecture decision, and goal dependencies. Verify docs and the compiled evidence before seeking exact Git approval.
2. **G014 landing and catalog.** Start with failing tests in `ApplicationShell.test.tsx` and `tests/e2e/landing.spec.ts` for the primary course entry and the separate legacy practice path. Add the lightweight `learning/course-catalog.ts` resource and a catalog route through `router.tsx`. Apply the shared palette, spacing and heading scale in `styles.css`. Verify honest availability at 320, 390, 768 and 1440px. At 390×844 require the featured entry's title and action in the initial viewport. Retain `/#lo-trinh` on the standalone practice section and verify the return path in `tests/e2e/workspace.spec.ts`.
3. **G014 course layout, reader and theme.** Test opening a course, reading its scoped overview, invalid slugs and browser back/forward. Add composed course and reader surfaces under `apps/web/src/learning/`. Publish only reviewed preview content until the course goals are met. Implement system/light/dark handling and fallbacks. Review both themes and preserve direct links to the current labs. This batch has its own tests and screenshot review.
4. **G015 shared guided practice.** Write a failing keyboard-first exercise covering one objective, a supported edit or command, recovery from a mistake, a valid result and replay. Adapt `LessonWorkspace`, `CommandTerminal` and `PlaybackTimeline` through explicit guidance and layout composition. Keep existing deep links and standalone session semantics. Test that two guided lessons sharing a lab start from separate fixture instances, and that neither changes standalone history. Verify the active task, terminal and state at wide widths and a mobile outline that starts collapsed.
5. **G016 Docker reference course.** Author the [Docker curriculum](../../product/docker-curriculum.md) against official sources. Split theory and runnable tasks into separate review batches and promote course availability only when every section and route passes. Check task completion against state, events or structured command outcomes from fresh submissions. Keep lab behavior inside existing fixtures.
6. **G017–G022 expansion.** Use the verified Docker structure for the Linux, Git and networking courses in that order. Add richer visualizations, then local progress and assessment. Close with a full cross-course UX and security review and a separate release decision. The [goal register](../../../GOALS.md) contains the per-milestone criteria and dependency order.

## Progress checklist

- [x] Inventory current routes, runtime boundaries and reusable surfaces.
- [x] Inspect the running baseline at four widths and capture desktop, tablet and mobile screenshots.
- [x] Reproduce a supported Docker scenario, its unsupported neighboring variant, and keyboard replay without external requests.
- [x] Compare educational references, propose a design system, and specify the Docker syllabus and route boundary.
- [x] Reconcile milestones and validation criteria without changing the G012 status.
- [x] Resolve independent proposal findings on read-only checks, attempt isolation, landing discovery and audit reproducibility.
- [x] Obtain exact review-batch approval, integrate the planning docs and record CI results.

## Discoveries and blockers

The baseline course navigation problem is both structural and visual. A beginner landed in a flat terminal workspace, and the 390px lesson list took 471px before the heading. The baseline has strong deterministic behavior and useful accessibility primitives. It lacked a dark-theme surface and a theory-first route. Direct screen-reader speech remains an unresolved G012 condition.

## Decision log

- Use an incremental course-first experience with a separate practice entry and preserved standalone URLs. It gives newcomers context and lets experienced learners reach existing exercises directly.
- Keep lesson resources static while content authorship, simulator mapping and local layout evolve independently. G021 owns browser-only progress. Deferred server persistence remains DV-2A and is outside the V2 sequence.
- Preserve the off-network system font and accessible controls. Choose compact typography, shared warm-neutral and forest tokens, and role-based availability. Run contrast and reflow checks with real Vietnamese examples.
- Deliver Docker as the first complete structured path because the maintained lifecycle and resources labs already cover the outcome sequence. Keep unchanged fixture semantics and show each local simplification next to the action it affects.
- Evaluate read-only tasks using fresh command outcomes and state. Docker probes and note reads can succeed or fail without emitting an event. This preserves the fixture and avoids matching localized console feedback to award progress.

## Validation commands

- Ran the Playwright baseline audit on loopback using local web build index `sha256:eb20b59694b13812c9ccf28c3744c0b3b818dadd241d838b6331e9426fa43bb3` and Chromium `159.0.8154.6`. Reproduce in fresh browser contexts at 1440×900, 768×1024, 390×844 and 320×700 CSS px. From `/`, use Tab to reach the skip link, then follow “Bắt đầu học Docker” into `/workspace/docker-lifecycle`. Submit `docker pull busybox:1.37.0`, then `docker run -d --name web busybox:1.37.0 httpd -f -p 80` and confirm the fixture diagnostic. Submit `docker run -d --name demo busybox:1.37.0 sleep 600` and verify `c01` and `demo`. Focus “Bước trước” and press Enter. Verify focus remains and playback announces creation. Compare document widths with the viewports. At 390×844 emulate a dark system preference and check the computed root color. [Image evidence](g012-security-remediation.md#exact-candidate-images), [audit results](../../product/learning-experience-v2.md#baseline-audit).
- The local audit script is `playwright-report/g013-audit.mjs`. Measurements and screenshots are in ignored storage at `playwright-report/g013-baseline/`. The reproducible recipe and reported measurements are recorded in the tracked plan and specification.
- Pinned Node 22.23.5 with Prettier 3.6.2 passed the six-file formatting check. `git diff --check` and `git diff --no-index --check -- NUL <new-file>` passed for tracked and new Markdown, respectively. A local verification checked all six paths, repository links, G013–G022 dependency order, eight Docker lessons, all four viewport results and the six screenshot files. Existing green CI belongs to the audited baseline. Run required remote checks on the exact G013 integration candidate after approval.
- Each implementation batch runs focused Vitest or Playwright checks during development and `pnpm verify` before review. Run the browser matrix using `DEVVISUAL_PLAYWRIGHT_MATRIX=1` with the pinned browsers. Record visual, technical-content and accessibility review separately from automated test results. Require the existing remote CI checks when an exact Git batch is approved.

## Measurable acceptance criteria

- A reproducible baseline records the source and artifact, 1440/768/390px screenshots, 320px reflow measurements, and observed focus, language, theme and simulator behavior.
- The proposed design identifies actual flaws, specifies route and visual contracts, and preserves supported standalone work and execution boundaries.
- The Docker blueprint covers history, architecture, Dockerfiles, lifecycle, networking, storage, limits, practice and assessment. It names an observable outcome for every lesson and sources each technical claim and supported scenario.
- G013–G022 have unique entries, explicit dependencies and concrete acceptance criteria. G012 stays independent and marked In Review. The proposed planning batch passes exact inventory and repository formatting checks.

## Final evidence and remaining risks

The running audit captured 6 screenshots, verified a named input and keyboard focus, and measured no horizontal document overflow on 4 viewports. It also returned `c01` for the supported lifecycle scenario and replayed the creation event using the keyboard. The proposal records measurable layout and discovery improvements for G014/G015. V2 product UX and its dark theme need their own rendered review after implementation. Useful future failure cases are invalid slugs, unknown lab IDs, stale or unavailable local storage, wrapped Vietnamese command hints and focus placement on browser history navigation.

Proposed atomic commit — `docs(product): define v2 learning architecture`, with `Goal: G013`. Publication, release readiness and the G012 operational decision remain separate.

Owner approved the exact six-document batch. Hooked commit `4923933` passed application quality, container smoke and commit governance before rebase merge in [PR #14](https://github.com/TheAnh-05-UIT/devvisual/pull/14). The merged revision `22876e34928cd3b61baf75d23d47b11be60d2410` has the same tree. All three checks passed on main. [Main application and container CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46401238012), [main commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46401238144).
