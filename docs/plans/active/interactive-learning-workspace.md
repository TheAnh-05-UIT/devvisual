# G004 — Interactive learning workspace

Status: Completed. G004 is integrated into green `main` at `59681a5`.

## Objective

Let learners enter a simulated command, inspect its effect, and review why it happened through the same responsive, accessible workspace.

## Scope and non-goals

Provide Vietnamese lesson navigation, a simulated terminal, output and errors, a state view, ordered events, lesson explanations, and playback. Two exercises use one small in-memory counter. Tool-specific simulators, account progress, persistence, external UI packages, and a real terminal or shell are outside this milestone.

## Current repository context

The React app has a landing route and a fallback. The workspace already depends on the public `@devvisual/simulation-core` package. G003 records immutable results and ordered event envelopes. The [engine boundary](../../architecture/simulation-engine.md#reference-domain-and-g004-boundary) governs this consumer.

## Relevant skills and architecture constraints

Apply the DevVisual visualization, simulator, architecture, security, and Git workflows. Use native accessible controls, Vercel React composition and performance guidance, and the pinned UI guidelines. React owns the session and playback cursor. A plain TypeScript demo module owns the pure command handlers and event-to-state projection. Rendering consumes public results and treats user input as text.

## Implementation milestones

1. Write Playwright checks for landing entry, multi-step commands, playback, failure recovery, narrow layout, focus and lesson navigation. Watch the missing workflow fail. Add focused domain tests for atomic argument validation and intermediate state.
2. Add the workspace route and lesson catalog. Register `add` (one to five integers from 1 to 9, cumulative maximum 99) and `show` (read-only). Emit one event per increment. Execute with sequence-based IDs and a fixed explicit timestamp.
3. Compose independent terminal, state, timeline, and lesson panels. Store the latest 20 command results, derive playback frames from each result and its starting state, and preserve the live state when inspecting history. Cancel the timer after a seek, pause, new command, or lesson change.
4. Check desktop and mobile rendering, keyboard and reduced-motion behavior, full verification, and independent review. Prepare an atomic commit after the staged-set authorization boundary.

## Progress checklist

- [x] Verify the green base, inspect the frontend, and choose the workspace design.
- [x] Observe focused red tests before production edits.
- [x] Implement workspace and demo behavior and pass focused browser checks.
- [x] Inspect the rendered workspace and address independent review findings.
- [x] Run pinned verification and record the accepted snapshot.
- [x] Follow the authorized integration and rebase-merge workflow.

## Discoveries and blockers

The current landing tests cover roadmap statuses and narrow rendering. Before production edits, Chromium failed on the missing workspace entry and lesson route, and Vitest failed on the missing demo module. With the demo in place, its seven tests and the existing two app tests passed. The Windows launcher selected pnpm 12.21.0 despite the project requiring 10.12.4. The bundled Corepack entry point in the portable Node 22.23.5 installation selected the correct cached pnpm. The focused test run used that toolchain.

The independent reviewer reproduced loss of lesson state on Back, a roadmap fragment without scrolling, the active timeline step outside its scroll area, and missing announcements for output and playback. Targeted browser tests failed before correction. The workspace now keeps submitted lesson history in memory across lesson navigation, uses native fragment navigation to the roadmap, scrolls only the timeline viewport to reveal the current step, and announces completed output and manual playback state. The three focused Chromium tests passed after these fixes.

## Decision log

Use a dedicated lazy-loaded route and plain in-memory state. Adding a terminal emulator would imply shell behavior and accessibility work outside the lesson's scope. Use the existing DM Sans, Manrope, and DM Mono roles, sage and ink surfaces, Lucide icons, a responsive panel grid, and native controls. Explicitly label the counter as a simulation exercise. Keep fullscreen overlays and automated progression out of the interaction.

## Validation commands

- `pnpm --filter @devvisual/web test` for focused domain and component regressions.
- `pnpm --filter @devvisual/web build` followed by `pnpm exec playwright test tests/e2e/workspace.spec.ts` for browser checks.
- `pnpm verify` for all pinned gates. On managed Windows use `node scripts/verify.mjs` to resolve the same pin when required.

## Measurable acceptance criteria

- Opening the workspace from the landing page and selecting a lesson updates the address and active lesson. Back navigation and direct links resolve the correct lesson.
- `add 2 3` from 0 shows 5, preserves the two ordered steps, and replays through 2 then 5. Inspecting an earlier frame never changes subsequent command input state.
- A rejected or unknown command shows understandable feedback and preserves state. `show` displays the current value without emitting an increment.
- Keyboard navigation, clearly named controls, visible focus, mobile reflow at 320/375 px, and reduced-motion operation pass browser checks. Review renders at a desktop viewport and at least one mobile viewport.
- Unit and browser tests and pinned `pnpm verify` pass. The final diff receives focused independent review before integration.

## Final evidence and remaining risks

Pinned `pnpm verify` exited 0 on Node 22.23.5, pnpm 10.12.4, uv 0.11.8, and Python 3.14.4. The JSON report at `test-results/verification.json` identifies base `02ed5b0` and snapshot `9ad9c9bb875251527bc99a9a37e8efa7107f1922b1469dec2ea88d83c0094dfb` before these final documentation updates. Formatting, lint, type checking, both lockfile checks, whitespace, and the production build passed. The run passed 43 simulation-core, nine web, two FastAPI, five Chromium, and three verifier tests. FastAPI retained the existing Starlette deprecation warning.

Reviewed rendered Chromium views at 1440 px and 375 px, including the active event in the mobile scroll area. The contrast samples ranged from 5.26:1 to 8.71:1. The sampled workspace buttons were at least 44 CSS px high. Browser tests covered 320 and 375 px widths and an 812 px landscape viewport. The independent reviewer rechecked all four findings and found no remaining material issue in those paths.

Keyboard interaction, accessibility roles, and live-region content were verified in Chromium. Screen-reader speech remains an outstanding accessibility check. Other browser engines were outside this verification. Submitted runs are held in memory and retained across lesson navigation. Draft text and playback position reset on changing lessons.

### Remote integration

The staged review confirmed 11 approved paths and exact blob IDs, a passing whitespace check, and a valid `Goal: G004` commit message. The credential-pattern scan had no matches. Commit `a041323` passed its configured hook. [PR #3](https://github.com/TheAnh-05-UIT/devvisual/pull/3) passed [application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46203442000) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46203441897) before GitHub reported it had been merged.

The resulting `main` commit `59681a5e588b4f0123fe0cfdcd804926a599c475` has one parent (`02ed5b0`) and the same tree and message as the reviewed feature commit. [Post-merge application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46203553461) reported `DEVVISUAL_VERIFY` PASS on that clean revision, including 43 simulation-core, nine web, two FastAPI, five Chromium, and three verifier tests. [Post-merge commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46203553481) passed under the existing rules.
