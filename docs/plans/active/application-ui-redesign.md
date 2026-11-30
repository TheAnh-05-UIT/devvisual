# G014 — Application UI redesign

Status — In Progress. Landing and catalog passed verification and are ready for exact commit approval. The course overview, preview reader and explicit theme preference follow in a separate slice.

## Objective

Move the first learning action from the landing page to an honest Vietnamese course catalog. Improve discovery and reflow while preserving every standalone lab entry.

## Scope and non-goals

This slice implements a compact landing page, catalog, shared navigation and light/dark surface tokens. It retains the standalone practice return anchor. The next slice adds course overview routes, a theory preview, and an explicit theme preference. Course completion, simulator changes and deployment are outside G014.

## Current repository context

Start at `22876e34928cd3b61baf75d23d47b11be60d2410`. G013 established the [experience design](../../product/learning-experience-v2.md), [curriculum boundary](../../adr/0005-curriculum-and-lab-boundary.md), and [Docker blueprint](../../product/docker-curriculum.md). Before G014 the home card takes Docker beginners straight into practice. No course has a complete published curriculum.

## Relevant skills and architecture constraints

Use the visual audit and palette from G013, the DevVisual architecture and Git skills, Vercel composition and React guidance, and Superpowers test-driven development and verification. The catalog is typed static data and remains independent of simulator modules. Replace decorative UI with learner information and actionable links. Preserve simulation execution and release boundaries.

## Implementation milestones

1. Reconcile G013 status with exact remote CI evidence.
2. Add failing tests for course-first navigation, availability, legacy lab links, and the visible featured entry at 390×844.
3. Build the landing and catalog pages, with a shared shell and a compact layout powered by the G013 tokens. Keep the catalog separate from practice and preserve the legacy anchor.
4. Verify real desktop, tablet and mobile layout in both color schemes. Run pinned verification and independently review the first batch.
5. In the next slice, add typed course overviews, a theory preview, invalid-slug recovery and system/light/dark preference.

## Progress checklist

- [x] Verify the exact G013 integration and new base.
- [x] Record a failing course-first test and pass it with the landing/catalog change.
- [x] Capture and review browser evidence and resolve the independent review findings.
- [x] Pass the final pinned verification run.
- [x] Prepare the exact first-slice Git batches.
- [ ] Integrate the approved batches and verify remote checks.
- [ ] Implement and verify the course-reader and preference slice.

## Discoveries and blockers

The standalone lab suite uses home links and `/#lo-trinh` directly. The home practice section is part of the navigation contract for this slice. Catalog entries remain previews or plans until their milestones meet publishing criteria.

The Windows checkout materialized existing tracked text as CRLF, which Prettier rejected. Local verification used the existing LF index bytes only where normalization reproduced those bytes exactly. No new repository line-ending setting is required.

## Decision log

- Keep home short and feature Docker as the first topic. Label its working lab separately from the catalog entry.
- Move future-topic status into the catalog. Keep the home practice anchor stable and use a shared semantic shell for catalog and home.
- Use system color preference for the shared surfaces in the first slice. The explicit preference control belongs to the later theme slice.

## Validation commands

Use pinned Node 22.23.5 and pnpm 11.29.0. Run `pnpm --filter @devvisual/web test src/ui/ApplicationShell.test.tsx` before and after implementation. Run `pnpm verify` and focused Playwright viewport and theme checks on the changed tree. Reuse the baseline evidence only for unchanged runtime boundaries. Record remote CI after an approved integration.

The focused test first failed because the catalog link was absent, then passed 2/2. In the first full application run, format, lint, types, 43 simulation-core tests, 103 web tests, 2 API tests and production builds passed. The mobile discovery test matched both a feature and a practice heading, and a separate workspace test lost its browser during navigation. The focused selector now identifies the feature by heading level. The final verification runs without a parallel browser audit.

Final `corepack pnpm verify` passed on Node 22.23.5, pnpm 11.29.0 and Python 3.14.10. It verified dependency locks, formatting, lint, types, 4 verifier tests, 43 simulation-core tests, 103 web tests, 2 API tests, both production builds and 18 Chromium tests. The application passed a further 18 Firefox 159.0 tests on an isolated loopback preview with one worker after managed Firefox failed to create browser pages. The same static build passed 18 locked WebKit tests without retries or skips on the existing isolated Ubuntu 24.04 runner. The final checks used source digest `83cde6ee7bf7bd3b8ae8912db1a4fa090867aff2f8a3b902e07df7e8c90d4d65` from the verifier before this evidence-only update. The existing Starlette test-client deprecation warning is still present.

## Measurable acceptance criteria

- The Docker title and catalog action fit in the initial 390×844 viewport. The primary learning action opens `/courses`. Planned subjects have no lab or start action.
- The original standalone lab links and return anchor work. Course routes can be explored by keyboard with visible focus.
- At 320, 390, 768 and 1440 CSS px, the document fits its viewport and core text remains readable. The browser follows the system light or dark preference and keeps sufficient contrast in both.
- First-slice verification passes and independent review resolves material findings. Full G014 additionally requires linked overviews, a theory preview, missing-route recovery and explicit theme preference.

## Final evidence and remaining risks

The production preview audit used Chromium 159.0.8154.6 at 1440×900, 768×1024, 390×844 and 320×700 in both system color schemes. It confirmed no horizontal overflow or external requests, focus on the Docker catalog card from the featured action, and entry to the unchanged Docker workspace. The featured action ends at y=589 on 390×844. Sixteen screenshots and the measured results are in local `playwright-report/g014-visual/`. The independent code review found and verified correction of legacy header styling, practice link labels, list accessibility semantics, and catalog title and focus. Direct screen-reader speech is still a G012 release gate. G012 remains In Review and public rollout remains NO-GO.

The optimized build reports 93.05 kB gzip for the entry JavaScript, 0.73 kB gzip for the lazy catalog page and 24.49 kB gzip for the separate workspace chunk. The staging manifest at `test-results/g014-prestage.json` proposes a two-file G013 integration evidence commit and a fifteen-file G014 landing/catalog commit. G014 remote checks require approval of that exact set and a pull request.
