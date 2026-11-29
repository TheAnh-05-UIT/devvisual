# G006 — Linux permissions and processes

Status: Completed. G006 is integrated into green `main` at `f6f6338`.

## Objective

Teach how Linux selects a file permission class and how signals change a process's state. Add Vietnamese exercises to the existing workspace with deterministic results, state visualization, and playback.

## Scope and non-goals

Use one fixed, unprivileged virtual learner, five regular files, and an initial table of three processes. Model numeric file modes, a read decision, process selection, and stop, continue, and termination. Defer permissions on G005 lesson sessions, ACLs, privileged identities, symlinks, multi-user administration, process creation, scheduling, asynchronous signal delivery, and all host operations.

## Current repository context

G005 added a virtual filesystem, and the workspace can render a typed domain's outcome and event projection. G006 extends the Linux learning path with a separate fixture so G005 stays reproducible. A separate documentation commit records G005 completion evidence.

## Relevant skills and architecture constraints

Use the DevVisual simulator, technical content, security, architecture, visualization, and Git skills, plus TDD and the existing frontend guidance. The pure TypeScript module owns permission checks, signal handling, and immutable transitions. React renders public outcomes and keeps playback scoped to the selected lesson. Command input never touches the host filesystem, processes, or network.

## Implementation milestones

1. Add failing domain and Chromium tests for numeric modes, class selection, process listings, signal transitions, denied operations, and replay.
2. Implement the bounded command registry with explicit context and ordered events. Reuse the G005 pathname resolver for file operands.
3. Add two lessons to the Linux workspace. Show permissions and process states in accessible tables. Ensure existing Linux and counter lessons still work.
4. Resolve independent code and content findings, run pinned verification, and prepare integration for separate Git authorization.

## Progress checklist

- [x] Verify green `main` and create the G006 branch.
- [x] Choose command subsets and source references.
- [x] Observe initial failing tests.
- [x] Pass domain and browser verification.
- [x] Complete independent review and pinned verification.
- [x] Integrate the reviewed batches with authorization and verify PR and post-merge CI.

## Discoveries and blockers

G005 constraints still apply to learner input. Actual screen-reader speech verification remains outstanding. The G006 implementation uses native HTML tables, the workspace's keyboard controls, and browser accessibility assertions.

## Decision log

- `chmod MODE FILE` supports exactly three octal digits. Change requires ownership. `cat FILE` checks the read bit in exactly one class. Choose owner first, then group, then other. No class fallback. All fixture directories are traversable. See [GNU chmod](https://man7.org/linux/man-pages/man1/chmod.1.html), [Linux inode modes](https://man7.org/linux/man-pages/man7/inode.7.html), and [Linux path resolution](https://man7.org/linux/man-pages/man7/path_resolution.7.html).
- `ps -e` lists all current lesson processes using a fixed teaching format (PID, state, command). `kill [-TERM|-STOP|-CONT] PID` accepts a single positive fixture PID. With no signal option it sends TERM. The fixture permits signals to learner-owned targets and omits Linux's credential and capability rules and same-session SIGCONT permission. STOP retains a stopped entry, CONT resumes it, and TERM deterministically removes a running or sleeping target. The fixture has no signal handlers and reaps terminated processes immediately. TERM sent to a stopped target becomes pending until CONT. When CONT delivers a pending TERM, the two playback frames show ordered model events. The fixture does not schedule user-space work between them. See [procps ps](https://man7.org/linux/man-pages/man1/ps.1.html), [kill(2)](https://man7.org/linux/man-pages/man2/kill.2.html), and [signal(7)](https://man7.org/linux/man-pages/man7/signal.7.html).
- Bound all operations by the fixed fixture. Retain no additional content or process history in domain state. Keep effects atomic and replay state changes through domain events. Format status and examples for the lesson rather than claiming complete command compatibility.

## Validation commands

- `pnpm --filter @devvisual/web test` for permission selection, file and process commands, and replay behavior.
- `pnpm exec playwright test tests/e2e/linux-permissions-processes.spec.ts` for both lessons.
- `pnpm verify` for the pinned toolchain, lint, typechecking, repository tests, and production Chromium checks.

## Measurable acceptance criteria

- Show reproducible allow and deny results for owner, group, and other read classes. Changing mode must not modify unrelated file content or grant control over another user's file.
- Show deterministic `ps -e` output and each supported signal's transition. Denied or malformed actions leave the state unchanged.
- Mutating commands produce ordered events. Playback and return to live state both match the recorded results.
- Playwright covers both reachable Vietnamese lessons, desktop and narrow interactions, and keyboard operation. Existing Linux and counter flows pass.
- Independent technical and code review and all pinned checks pass before integration.

## Final evidence and remaining risks

- Test-first development reproduced the missing domain and lessons in Vitest and Chromium. The independent reviewer identified missing group and other denial examples and requested a stronger SIGCONT simplification note. Two new unit assertions failed with `linux.not_found` before the fixtures were added. Follow-up review confirmed that both findings were resolved.
- `pnpm verify` exited 0 on Node 22.23.5, pnpm 10.12.4, uv 0.11.8, and Python 3.14.4. The verified working-tree SHA-256 before this evidence update was `0f0f58ef832f5ce032e00e9174667f87758e40043221ed0181cbce20a46ad22d`. Lockfile checks, whitespace checks, formatting, linting, typechecks, and production builds passed. The run passed 43 simulation-core tests, 45 web tests (13 G006 domain tests), 2 API tests, 9 Chromium tests (2 G006 lessons), and 3 verifier tests. The existing Starlette test-client deprecation warning remains.
- Chromium exercised keyboard playback, reduced motion, and the process layout at 320 CSS pixels. Initial desktop and narrow layouts were also visually inspected at 1,440 and 320 pixels. Actual screen-reader speech remains unverified.
- The one-file documentation commit (`66f05d7`) and the nine-file feature commit (`153841d`) matched the approved paths and blob hashes. Both commits passed the configured hook without a bypass. [PR #5](https://github.com/TheAnh-05-UIT/devvisual/pull/5) passed [application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46212540134) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46212540104). The rebase preserved both trees and messages. [Application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46212667451) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46212667420) passed on `main` at `f6f63386191802c0bc6a52bc8a5d072a92fa7884`.
