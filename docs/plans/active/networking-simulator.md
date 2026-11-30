# G011 — Networking Simulator

Status: Completed. G011 is integrated into green `origin/main` at `b1ba497`.

## Objective

Teach how a client resolves a hostname, opens a TCP connection, and gets an HTTP response. Let learners replay individual protocol steps and distinguish a DNS name error from a server response with HTTP 404.

## Scope and non-goals

One Vietnamese lesson, one modeled client and resolver, one IPv4 fixture server, and three fixed request destinations. `request` is a lesson action with one exact URL argument. The model omits DNS caching and recursion, IPv6, TLS, redirects, packet bytes and loss, TCP sequence numbers and connection teardown, and HTTP connection reuse. Learner input stays inside the simulator.

## Current repository context

G010 is integrated into verified green main. The workspace already supports command history, event playback and accessible state tables. G011 adds a simulator and view under the web workspace and preserves the common runtime and existing lesson contracts.

## Relevant skills and architecture constraints

Use the DevVisual simulator, technical content, visualization, security, and Git skills alongside test-driven development, writing plans, Ponytail, and React guidance. Use the existing typed command registry and publish structured event facts. Use one pure reducer in both the domain and playback. Work is bounded by a fixed three-destination allowlist, at most seven events per command, and the workspace's existing 20-run history. The simulator has no network, process, clock, or filesystem dependencies.

## Implementation milestones

1. Add unit and browser coverage for protocol ordering, isolated destinations, and replay. Observe the missing behavior.
2. Implement the pure domain in `apps/web/src/workspace/network-request/network-request.ts`, with tests alongside it.
3. Add the view, lesson configuration, terminal diagnostics, and landing link. Extend Chromium coverage for interaction, keyboard playback and network isolation.
4. Resolve independent review findings, run pinned verification, and prepare exact Git batches. Verify both required workflows before and after the rebase.

## Progress checklist

- [x] Verify green main and create the G011 branch.
- [x] Establish the bounded scenario and standards.
- [x] Observe test-first failures.
- [x] Implement and pass the domain and browser tests.
- [x] Complete independent review and pinned verification.
- [x] Integrate and verify pull request and main CI.

## Discoveries and blockers

Direct screen-reader speech verification remains outstanding. Carry forward that limitation and verify browser accessibility independently.

## Decision log

- `request http://learn.test/` looks up an A record for `192.0.2.10`, establishes TCP to port 80, and receives HTTP 200. `request http://learn.test/missing` reaches the same server and receives HTTP 404. Both cases complete the modeled exchange. `request http://missing.test/` ends with DNS NXDOMAIN and emits no TCP or HTTP events. Other commands or destinations are out of scope. See [RFC 1035](https://www.rfc-editor.org/rfc/rfc1035.html#section-4.1.1), [RFC 2606 §2](https://www.rfc-editor.org/rfc/rfc2606.html#section-2), and [RFC 5737 §3](https://www.rfc-editor.org/rfc/rfc5737.html#section-3).
- A successful DNS reply precedes a client SYN, server SYN-ACK and client ACK. This common active-open exchange precedes the modeled HTTP GET. The lesson tracks the exchange and response, without simulating TCP's per-peer state machine, acknowledgment numbers or wire-level behavior. See [RFC 9293 §3.5](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.5), [RFC 9110 §9.3.1](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.1), and [RFC 9110 §15](https://www.rfc-editor.org/rfc/rfc9110.html#section-15).
- Each valid request starts a new virtual exchange with an empty TCP and HTTP stage. Keep only the current exchange in state. Retain earlier snapshots for deterministic playback. Excluded destinations emit no events and preserve the input state.

## Validation commands

- `pnpm --filter @devvisual/web test src/workspace/network-request/network-request.test.ts`
- `pnpm exec playwright test tests/e2e/network-simulator.spec.ts tests/e2e/landing.spec.ts`
- `pnpm verify`

## Measurable acceptance criteria

- Unit tests check exact event order, name resolution and endpoints, HTTP 200 and 404, early DNS failure, rejection of outside destinations and invalid syntax, snapshot preservation, and deterministic replay.
- Chromium opens the lesson from the landing page, exercises success and failures, confirms keyboard replay and a semantic state table at 320 CSS pixels with reduced motion, and confirms learner commands issue no browser requests.
- Independent review and the pinned verification workflow pass. Record actual application CI and commit governance results for the PR and rebased main before closing G011.

## Final evidence and remaining risks

- The test-first run failed 11 unit assertions with an empty command registry. Chromium failed while looking for the absent networking lesson link.
- After implementation, the 12 focused domain tests, web type check and three focused Chromium checks passed. Visual inspection covered the state table and keyboard timeline focus at 320 and 1,440 CSS pixels.
- Independent review confirmed protocol ordering and the no-I/O boundary. It found that a valid NXDOMAIN command incorrectly marked the field invalid and that the lesson pointed to the query step for the returned address. A browser regression reproduced the invalid marking. The terminal now preserves failure feedback while keeping the valid field, and the lesson points to the DNS reply. The follow-up review confirmed both fixes.
- The initial pinned verification stopped on the React Fast Refresh export rule. The display helpers now live in a plain TypeScript module and the view exports only the component.
- One subsequent run stopped before simulation-core assertions when Windows Node aborted during bundled certificate initialization. A local built-in TLS initialization check, the unchanged simulation-core suite and the full retry passed with the same pinned binary and security settings.
- Pinned `pnpm verify` exited 0 using Node 22.23.5, pnpm 10.12.4, uv 0.11.8, and Python 3.14.4. The worktree SHA-256 before this evidence update was `eb782ae9dd7d1d7e142a1ca697d3a425364d29cf93d6540346b9afdd110445a1`. Lockfile checks, whitespace, formatting, lint, types, and builds passed. Tests passed (43 simulation-core, 103 web including 12 networking, 2 API, 15 Chromium, and 3 verifier). Chromium distinguished NXDOMAIN from invalid entry, verified keyboard playback at 320 CSS pixels, and captured zero learner-triggered HTTP requests, including same-origin requests.
- Proposed batches are `docs(engineering): record g010 integration evidence` with `Goal: G010` (one file) and `feat(networking): teach the dns to http journey` with `Goal: G011` (twelve files). Both passed commit message validation. Exact paths, messages and reviewed Git blob hashes are recorded in ignored `test-results/g011-prestage.json`.
- The existing Starlette test-client deprecation warning and the direct screen-reader speech limitation remain tracked.
- The approved blobs and commit messages were committed through the configured hook as `589c91c` and `7c512a3`. [PR #10](https://github.com/TheAnh-05-UIT/devvisual/pull/10) passed [application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46290144107) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46290143952). Rebase preserved the reviewed trees and messages in `923a036` and `b1ba497`. [Application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46290378631) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46290378584) passed on `origin/main` at `b1ba49718094ddd37ec5b5b37b58a56672aaeb2d`.
