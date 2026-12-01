# G019 — Networking learning path

Status — In Review. Work started from verified main at `3b786e33a4138039500f75959de57508e9feebbe`.

## Objective

Teach beginners to distinguish a hostname, an IP address, a TCP port and an HTTP path. Let learners trace a successful request and recover from a name that does not resolve and a resource that the server does not find.

## Scope and non-goals

Publish two Vietnamese readings and two guided practices using G011's DNS-to-HTTP lab. Preserve the three available courses and the original networking lab URL. Keep requests in the simulator. This milestone adds no protocol implementation, real I/O, dependencies, persisted progress, TLS, IPv6 or packet-level detail. G020 handles advanced visualizations and G021 handles persistence.

## Current repository context

G018 integrated in [PR #20](https://github.com/TheAnh-05-UIT/devvisual/pull/20). All three required checks passed on the exact main revision. The networking overview still shows a planned reading and the standalone network-request lab. The existing model supports a successful HTTP response, HTTP 404 and DNS NXDOMAIN. Read-only simulation playback and guided in-memory attempts already exist.

## Relevant skills and architecture constraints

Use writing-plans, test-driven development, DevVisual technical content review, Web Design Guidelines and independent review. Follow [ADR 0005](../../adr/0005-curriculum-and-lab-boundary.md). Keep authored content separate from command dispatch. Reuse the typed network state, published events and existing network workspace. Check [DNS reply codes](https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1.1), [TCP establishment](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.5), [HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html#section-15), and [port number concepts](https://www.rfc-editor.org/rfc/rfc6335.html#section-6).

## Implementation milestones

1. Observe the missing theory-first networking sequence and guided diagnostics in a red Playwright run.
2. Author lessons about name resolution, endpoints, TCP and HTTP, then contrast a DNS name error with an HTTP response.
3. Connect both guided practices to the existing typed simulation and shared layout. Credit only fresh outcomes showing the requested protocol and result.
4. Cover playback, focus, reset, correct feedback and isolation in a narrow browser viewport. Review both themes and the displayed example endpoints.
5. Run pinned verification and the browser matrix, record the exact commit for approval, and verify all three GitHub jobs on the PR and rebased main.

## Progress checklist

- [x] Verify G018 on main and create the G019 branch from that revision.
- [x] Establish the red browser and guided progress cases.
- [x] Implement the networking course and guided practice.
- [x] Complete technical review, visual review and local verification.
- [ ] Obtain exact Git approval and verify integration.

## Discoveries and blockers

The lab uses a simulated resolver and server, two .test names, one documentation IPv4 address and three accepted URLs. A valid HTTP 404 completes the modeled connection and exchange. An unsupported URL is input validation, distinct from a supported name that returns NXDOMAIN. An egress check must capture both same-origin and external requests after the exercise has loaded. Windows WebKit previously reproduced unrelated legacy skip-link focus failures, so use the digest-pinned Ubuntu runner for the full WebKit check.

## Decision log

- Pair endpoint and request-order theory with tracing a successful HTTP request. Pair failure-layer theory with a fresh three-step experiment: NXDOMAIN, HTTP 404, then HTTP 200.
- Use the same idle fixture for each guide. Replay inspects previous states and only new supported commands can earn credit.
- Keep the standalone lesson and original navigation available. G012 public rollout remains NO-GO. Direct screen-reader speech is still unverified.

## Validation commands

Build with `corepack pnpm --filter @devvisual/web build`. Run `corepack pnpm exec playwright test tests/e2e/networking-course.spec.ts tests/e2e/network-simulator.spec.ts --project=chromium --workers=1`. Run pinned `corepack pnpm verify` and the additional browser projects using the same production assets. Inspect both themes at 320, 390, 768 and 1280 CSS px.

## Measurable acceptance criteria

- The catalog opens a four-lesson networking path, with theory before practice, usable concept feedback, keyboard navigation, and the original standalone route.
- The success guide shows a DNS reply for the example host, connection to TCP port 80, and HTTP 200. Learners can replay the DNS and TCP stages and see which later stages are still idle.
- The diagnostic guide requires a fresh NXDOMAIN without TCP or HTTP, an HTTP 404 after a completed connection to the known host, and a subsequent HTTP 200. Unsupported or out-of-order inputs, and playback, earn no credit.
- Learner actions issue no network requests during the checked exercise. The narrow layout reflows, focus stays visible, and reduced-motion replay and reset work. Check layouts in both themes and record independent review evidence.
- Verify all three required jobs before and after integration. Carry forward the release and assistive-technology limits.

## Final evidence and remaining risks

The baseline run found one standalone link instead of four published lessons and no guided diagnostic terminal. The focused guide suite first failed on the missing progress adapter, then passed 14 checks including the 12 original simulator tests. The initial build exposed a Docker route narrowing error that was corrected with the existing explicit predicate. The first production build then passed 9 focused Chromium checks.

Independent review confirmed the technical explanations and found that completing a task hid the instructions learners needed for replay. New assertions failed in both guided scenarios until the authored observation instructions remained visible on completion. The overview now promises the DNS and HTTP distinctions the lab teaches. Six focused Chromium checks passed with both updated guides and the existing Docker and networking paths. The browser tests inspect every TCP handshake frame, a connected HTTP 404, keyboard feedback, reset and zero learner-triggered requests.

The first final candidate passed pinned verification, all 40 Chromium tests and all 40 WebKit tests. Windows Firefox passed 38 of 40, with a radio click failure after an intentional empty Docker assessment submission and a separate 30-second timeout in the other viewport of that scenario. The two tests passed when retested in isolation on SHA-256-verified G018 and G019 builds. A full Firefox run on Ubuntu reproduced the radio click failure at both widths. The keyboard journey now focuses the relevant radio, presses Space and asserts that it is checked before submitting the incorrect answer. The empty-submission, wrong-answer, correct-answer and retry checks are still present. The product's assessment code did not change.

Pinned `corepack pnpm verify` passed on Node 22.23.5, pnpm 11.29.0, uv 0.13.10 and Python 3.14.10. Lockfile checks, formatting, lint, types, both builds, 4 verifier tests, 43 simulation-core tests, 114 web tests, 2 API tests and 40 Chromium tests passed. The existing API test-client deprecation warning remains. The source digest `866e8da28ffc57477ee1989a3b5eb68d01ad6c67b932b638e590c5cae747486f` precedes this evidence-only update.

After the keyboard test correction, the full pinned Ubuntu Firefox and WebKit suites each passed all 40 tests without failures, skips or flaky retries. The browser runner disconnected its network before testing. SHA-256 matched the browser fixture to the verified production build. The original Windows and Ubuntu Firefox failures and the targeted cross-version retest evidence remain in the audit directory. The visual check sampled 32 route, viewport and theme combinations at 320, 390, 768 and 1280 CSS px, including the actual 200 and NXDOMAIN states. It captured 12 screenshots and recorded a minimum sampled text contrast of 6.84:1. Browser diagnostics and the visual audit are in `playwright-report/g019-course-visual/`. In the focused diagnosis test learner actions and reset yielded zero same-origin or external HTTP requests.

Integration awaits approval for the exact 20-file batch in `test-results/g019-prestage.json`, then application quality, container smoke and commit governance on the PR and integrated main. Direct screen-reader speech remains unverified. G012 public rollout remains NO-GO.
