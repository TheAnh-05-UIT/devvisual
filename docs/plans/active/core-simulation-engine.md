# G003 — Core simulation engine

Status: Completed. Local and PR acceptance passed, and G003 is integrated into `main`. The post-merge commit-governance failure is recorded below.

## Objective

Implement a deterministic, framework-independent command execution engine in packages/simulation-core that provides bounded command parsing, typed registration and dispatch, immutable state transitions, ordered serializable events, explicit failures, structured results, and replay verification through a minimal test-only reference domain.

## Scope and non-goals

In scope:

- Preserve existing SimulationValue, SimulationPayload, SimulationEvent, ExecutionResult<TState>, and Simulator<TCommand, TState> compatibility.
- Add parsing, handler registration, execution context, structured command results, event validation, and resource enforcement.
- Enforce the approved command, token, event, output, payload, diagnostic, and execution-ID limits.
- Validate a test-only counter domain through the public engine API.
- Document parser semantics, failure behavior, replay meaning, security boundaries, and G004 integration.

Non-goals:

- Full Linux, Git, Docker, networking, Kubernetes, or infrastructure simulators.
- React components, terminal UI, visualization, lesson content, or playback.
- POSIX shell behavior, shell execution, eval, subprocesses, filesystem or network access.
- Persistence, event sourcing, authentication, API integration, workers, plugins, async handlers, or new dependencies.

## Current repository context

- The active branch is feat/g003-simulation-engine; the owner reported a clean working tree before documentation recovery.
- packages/simulation-core/src/index.ts exports the existing JSON-like values, event envelope, ExecutionResult<TState>, and Simulator<TCommand, TState>.
- Existing contract tests verify deterministic ordered metadata, input-state preservation, JSON serialization, and failure with partial state and preceding events.
- The package emits ESM and declarations from dist and tests through @devvisual/simulation-core.
- docs/architecture/simulation-model.md defines caller-owned state, explicit next state, ordered events, JSON payloads, and no implicit clocks or random IDs.
- docs/architecture/simulation-engine.md records the owner-approved G003 design. Implementation begins only after checking current Git status and this plan.

## Relevant skills and architecture constraints

Consult installed devvisual-simulator-development, devvisual-architecture-review, devvisual-security-review, devvisual-technical-content-review, devvisual-visualization-development, devvisual-production-readiness, devvisual-debugging, and devvisual-git-engineering guidance.

Keep simulation-core framework-independent and browser-compatible. Use existing TypeScript and Vitest tooling. Treat command text as data. Domain handlers own option meanings and tool semantics. The runtime owns event metadata. Events represent domain facts, never presentation instructions. Follow repository naming, typing, security, testing, and Git rules.

## Implementation milestones

1. Recheck baseline and compatibility. Confirm branch and expected documentation-only changes (not a clean worktree), public exports, and package entry point. Add compile-time tests showing existing consumers can still construct SimulationEvent, both ExecutionResult<TState> variants, and Simulator<TCommand, TState> without new required properties.
2. Implement tokenizer. Add command-parser.ts. Implement exact approved quoting, escaping, whitespace, command-name, control-character, Unicode length and token-count behavior. Add boundary and grammar tests.
3. Implement registry. Add command-registry.ts. Use Map, reject invalid, duplicate, and prototype-like names, expose immutable stable sorted discovery and safe resolution. Add focused tests.
4. Implement runtime and bounded validation. Add execution.ts with explicit context validation, parse/resolve/handler pipeline, structured extended result, metadata construction, handler-result validation, bounded JSON payload traversal, event byte accounting, output/diagnostic limits, and sanitized errors. Test modeled failure, partial effects, invalid result, thrown handler, read-only behavior, and every exact/one-over boundary.
5. Add reference domain and replay proof. Add a test-only counter fixture and verify repeat execution from equivalent initial state and explicit contexts yields equivalent per-command results and final state.
6. Export and document. Preserve existing public exports and add only approved API exports. Align the architecture document with implemented signatures and behavior.
7. Verify and review. Run focused tests, package checks, root checks, inspect public declarations and imports, review the diff and security boundary, and record exact results here. Do not stage or commit.

## Progress checklist

- [x] Confirm current branch and expected documentation-only changes before implementation.
- [x] Add public compatibility compile-time tests.
- [x] Implement parser and its accepted, rejected, and boundary cases.
- [x] Implement immutable typed registry and prototype-safe lookup.
- [x] Implement deterministic context and event metadata validation.
- [x] Implement bounded JSON payload validation before serialization.
- [x] Implement execution results, error normalization, modeled partial failure, and output limits.
- [x] Add reference fixture and deterministic replay equivalence tests.
- [x] Export API while preserving existing contracts.
- [x] Verify architecture documentation matches implementation.
- [x] Run mandatory checks and record actual evidence.
- [x] Review final diff and worktree; do not stage or commit.

## Discoveries and blockers

The initial Git check found `feat/g003-simulation-engine` with exactly the two owner-provided, untracked planning documents. The first focused test run confirmed missing parser and registry exports before implementation and kept all three existing contract tests green. The first typecheck found an inferred union of fixture payloads with optional `undefined` members. The fixture now explicitly returns the public handler outcome type.

A synchronous runtime cannot interrupt trusted handler computation. The engine can validate inputs and returned data, but handler loops must remain bounded by handler design.

## Decision log

| Decision           | Approved choice                                                                                                                                                                           | Reason                                                                                                              |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Parser             | Single-line tokenizer with quotes and constrained backslash escapes; raw option arguments                                                                                                 | Keeps generic syntax separate from tool-specific argument meaning and excludes shell execution.                     |
| Command names      | [a-z][a-z0-9-]\*; reject constructor, prototype, and **proto** as registrations                                                                                                           | Provides predictable names and safe lookup.                                                                         |
| Registry           | Immutable explicit definitions resolved through Map                                                                                                                                       | Meets current static command needs without dynamic loading.                                                         |
| Existing contracts | Preserve all existing required fields and discriminants; add separate command-runtime result                                                                                              | Keeps existing callers source-compatible.                                                                           |
| State              | Caller-owned readonly snapshots; handlers return next state                                                                                                                               | Supports pure transitions and explicitly modeled partial effects.                                                   |
| Context            | Caller supplies execution ID and canonical UTC millisecond timestamp                                                                                                                      | Makes clock and identity inputs explicit and deterministic.                                                         |
| Event metadata     | Runtime derives ${executionId}:${sequence}, sequence starts at 1, timestamp comes from context                                                                                            | Centralizes ordering and metadata without clocks or randomness.                                                     |
| Failure            | Modeled failure preserves its validated next state, events, and output; invalid result or thrown handler discards handler output/events and returns original state with sanitized failure | Separates modeled tool outcomes from implementation failures without claiming rollback of mutation or side effects. |
| Replay             | Re-execute ordered commands from the same initial state, registry, and contexts                                                                                                           | Verifies deterministic behavior without event sourcing or a public replay subsystem.                                |
| Resource limits    | Inclusive limits in architecture document; bounded structural event validation before serialization                                                                                       | Constrains untrusted data without a resource-management framework.                                                  |
| Execution scope    | No host execution, filesystem, network, persistence, visualization, or real sandbox                                                                                                       | Maintains simulation boundary and G003 scope.                                                                       |

## Validation commands

Executed locally through the cached pnpm 10.12.4 launcher where applicable:

- pnpm --filter @devvisual/simulation-core test
- pnpm --filter @devvisual/simulation-core typecheck
- pnpm --filter @devvisual/simulation-core build
- pnpm check
- pnpm test:e2e if the browser is already available
- git diff --check
- git diff --cached --check to confirm no staged changes

For the package API, tests import through @devvisual/simulation-core. Do not install browser dependencies or other tools during this task without authorization.

## Measurable acceptance criteria

| Criterion                                                                                                                       | Verification                                                                                                                                                                                          |
| ------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Existing contracts remain compatible                                                                                            | Compile-time consumer fixtures construct the original event/result/simulator contracts without extra properties; existing tests pass.                                                                 |
| Parser handles names, arguments, whitespace, quoting, escaping, empty quotes, adjacent segments, malformed syntax, and controls | Parser tests assert exact tokens, error codes, and code-point offsets.                                                                                                                                |
| Parser limits are enforced                                                                                                      | Tests accept 4,096 code points and 128 tokens; reject one over each; test supplementary Unicode characters, escaped controls, trailing whitespace at the token limit, and offset units.               |
| Shell syntax is not executed or expanded                                                                                        | Tests show metacharacters remain literal token data; source/import review finds no shell, eval, subprocess, or dynamic execution usage.                                                               |
| Registry is typed, immutable, deterministic, and prototype-safe                                                                 | Tests cover sorted frozen names, duplicate/invalid/prototype-like names, unknown lookup, and safe Map resolution.                                                                                     |
| Context validation and event metadata are deterministic                                                                         | Tests cover invalid IDs/timestamps, invalid_context with null execution ID, and exact ID, sequence, timestamp, and emission ordering.                                                                 |
| Event payload validation is bounded and structural                                                                              | Tests cover JSON round trips, cycles, unsupported values/prototypes, non-finite numbers, depth 32 and 33, 262,144 bytes and one byte over, and ensure invalid payload rejection before serialization. |
| Event/output/diagnostic limits are enforced                                                                                     | Tests cover 128 and 129 events, 16,384 and one-over combined output code points, and 1,024 and one-over diagnostic code points.                                                                       |
| Success, read-only, modeled failure, partial transitions, invalid outcomes, and thrown handlers have explicit semantics         | Public API tests verify result shape, state identity/value, event/output preservation or discard, stable errors, and sanitized messages. Frozen fixtures detect attempted input mutation.             |
| Replay is deterministic                                                                                                         | Re-run an ordered counter command history from equivalent initial states and explicit contexts; deep-compare each result and final state.                                                             |
| Package remains framework-independent and browser-compatible                                                                    | Review imports and build output for absence of Node built-ins, React, DOM, filesystem, network, database, and infrastructure dependencies.                                                            |
| Public exports and architecture documentation match implementation                                                              | Package-root consumer tests and source-to-document review.                                                                                                                                            |
| Required quality checks pass                                                                                                    | Capture actual outputs for focused tests, package typecheck/build, root pnpm check, and E2E when its browser is available.                                                                            |

## Proposed atomic commit boundaries

1. feat(simulation-core): add deterministic command runtime
   - Parser, registry, execution types/runtime, reference fixture, tests, public exports, architecture document, execution plan, and relevant goal status evidence.
   - Include Goal: G003.
   - Keep contract implementation, tests, and its architecture description together so the API is reviewable as one coherent change.
   - Validate focused package tests, typecheck/build, and root pnpm check before requesting staging authorization.

Do not create artificial history or stage files without owner authorization. Commit, push, merge, and deployment remain separately authorized operations.

## Final evidence and remaining risks

- Simulation-core passed all 36 tests in four files. Package typecheck and build passed. Public package imports cover both legacy fixture contracts and the additive runtime API.
- The first root check reached lint and flagged the control-character regex and an unused loop variable. Replaced the regex with explicit character-code bounds and kept code-point counting incremental. The rerun of `pnpm check` exited 0. Prettier, Ruff formatting, ESLint, Ruff lint, both TypeScript gates, both builds, 36 simulation tests, two React tests, and two API tests passed.
- `pnpm test:e2e --workers=1 --global-timeout=60000` exited 0 with two Chromium smoke tests in 14.9 seconds. The production preview used Vite at `127.0.0.1:4177` with a strict port and `DEVVISUAL_PLAYWRIGHT_PREVIEW_PORT=4177`. The installed Playwright Chromium was used.
- `git diff --check`, `git diff --cached --check`, and whitespace checks for new files passed. The index has no staged changes.
- Review confirmed the built runtime exports `parseCommand`, `createCommandRegistry`, and `executeCommand`. The source and emitted imports are relative, and the production TypeScript configuration uses ES2022 library types without DOM or Node types. The runtime reads no ambient time and has no paths to host execution, filesystem, or network APIs. It snapshots event payloads and accounts for their serialized size before publication.
- The managed package and repository checks used Node 22.13.0 and emitted the repository engine warning. The API suite passed with the existing Starlette TestClient deprecation warning. The warning remains a non-blocking maintenance observation.
- The workspace owner supplied external local verification on pinned Node 22.23.5, npm 10.9.9, and pnpm 10.12.4. Simulation-core passed 36 tests across four suites, React passed two tests, FastAPI passed two tests, and Playwright Chromium passed two tests. Formatting, lint, typechecks, production builds, and tracked-file whitespace checks passed in that run.
- The pre-commit review confirmed the 18-file inventory on `feat/g003-simulation-engine`, with six tracked modifications and 12 untracked files. Tracked and untracked whitespace checks passed, and the Git index was empty. Remote CI for G003 remains unverified.
- Targeted pre-commit probes on managed Node 22.13.0 confirmed escaped LF rejection. The independent reviewer ran 12 event byte-limit probes using actual UTF-8 serialization as the reference. An open double-quoted argument ending in a backslash reported `trailing_escape` at the backslash. A throwing context accessor or custom registry lookup escaped `executeCommand`. A rejected promise from an unsupported async handler returned `invalid_handler_result` and emitted an unhandled rejection. An early failure returned a mutable empty event list. A probe with 40,001 payload keys returned `resource_limit_exceeded` after fetching the entire key list. These edge cases are separate from the owner's passing verification run.
- Trusted synchronous handlers must bound their own computation and preserve previous state. Replay uses the original state and command contexts. Events are published for observation, and state reconstruction remains a domain concern.

The proposed commit includes the runtime, compatibility and behavior tests, the counter fixture, the architecture documents and ADR 0004, the security boundary update, and this plan and goal record.

### Targeted pre-commit remediation

| Finding  | Root cause and fix                                                                                                                                                                                                                                                                   | Regression evidence                                                                                                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F01 (P2) | The entry point read the context accessor twice, and context validation and command lookup could throw before their errors were contained. Read and validate one frozen snapshot. Map context exceptions to `invalid_context` and lookup exceptions to a sanitized `internal_error`. | Tests cover throwing top-level and nested accessors, inconsistent getter values, and a throwing resolver. They assert snapshot metadata, state preservation, empty output and events, and sanitized errors. |
| F02 (P2) | Rejecting a promise as an invalid result left its rejection unobserved. Return `invalid_handler_result` synchronously and use the native Promise method to observe accidental native rejections without reading the handler result's `then` property.                                | Fulfilled promise and malformed thenable cases verify that their getters stay unread. A subprocess using `--unhandled-rejections=strict` exited successfully after an async handler rejected.               |
| F03 (P3) | The lexer reported a trailing escape before applying the double-quote grammar. A final backslash inside an open double quote now leaves the quote unmatched.                                                                                                                         | Parser cases assert `unmatched_quote` at code-point offset 6 and preserve `trailing_escape` at offset 5 outside quotes with the same supplementary character.                                               |
| F04 (P3) | The early failure constructor allocated a mutable empty event array. It now reuses a frozen empty list.                                                                                                                                                                              | A regression test checks the shared, empty, frozen event list across context, parse, lookup, exception, and invalid-result failures.                                                                        |
| F05 (P3) | Key enumeration can allocate a property list before the byte quota applies. Architecture and security guidance now distinguish the validation and publication quota from handler construction and upstream allocations.                                                              | The 40,001-key probe explains the distinction. Traversal review found no error in the serialized-byte count. Exact-limit, one-over, cyclic-data, and other payload tests remain in the suite.               |

The pre-fix run reproduced seven failures and passed the prior 36 tests. The independent reviewer reproduced one further F02 path, a rejected native promise without its usual prototype. The expanded strict subprocess test failed on that case before the observer moved into the invalid-outcome path. The final expanded test passed, and the independent reviewer confirmed the containment result. A throwing custom Promise constructor or species can still prevent the native observer from attaching. The runtime remains a boundary for trusted synchronous handlers.

| Post-remediation command or check                                                                  | Actual result on managed Node 22.13.0 and cached pnpm 10.12.4                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm --filter @devvisual/simulation-core build`                                                   | Exit 0.                                                                                                                                                                                                                                        |
| `pnpm --filter @devvisual/simulation-core test test/execution.test.ts test/command-parser.test.ts` | Exit 0. All 30 focused tests passed.                                                                                                                                                                                                           |
| `pnpm --filter @devvisual/simulation-core typecheck`                                               | Exit 0. Public compatibility assertions compiled. The legacy declarations match the pre-G003 versions.                                                                                                                                         |
| `pnpm check`                                                                                       | Exit 0. Formatting, lint, typechecks, production builds, 43 simulation-core tests, two React tests, and two FastAPI tests passed. Node emitted the engine warning. The existing Starlette TestClient deprecation warning remains non-blocking. |
| `pnpm test:e2e --workers=1 --global-timeout=60000`                                                 | Exit 0. Both Chromium tests passed in 10.8 seconds against the production preview on loopback port 4177.                                                                                                                                       |
| Tracked and untracked whitespace, index, and commit message                                        | Exit 0 for Git and untracked whitespace checks. All 18 expected paths are present and the index is empty. Commitlint accepted the proposed atomic message and `Goal: G003` trailer.                                                            |

A fresh managed rerun confirmed the results above on the same implementation. Chromium passed both smoke tests in 11.8 seconds. Git checks confirmed all 18 expected paths and an empty index.

The workspace owner reported passing `pnpm check` and `pnpm test:e2e` on the post-remediation tree using pinned Node 22.23.5 and pnpm 10.12.4. All 43 simulation-core, two React, two FastAPI, and two Playwright Chromium tests passed. Formatting, lint, typechecks, and production builds passed. The local acceptance check confirmed the exact 18 reviewed paths on `feat/g003-simulation-engine` and found no unrelated changes. F01–F05 remain resolved within the documented trusted-handler limits. Remote CI for G003 remains unverified.

The managed session located the owner-installed portable Node and independently reproduced G003 acceptance through the verification entrypoint. The run used Node 22.23.5, pnpm 10.12.4, uv 0.11.8 and Python 3.14.4. Both lockfile checks passed. `pnpm check` exited 0 with 43 simulation-core, two React and two FastAPI tests. `pnpm test:e2e` exited 0 with two Chromium tests against the verifier-owned preview. The run used base commit `f839c19` and recorded worktree fingerprint `4e621c3e267b7acbf62b81e4020c9053b3aefef0f85a01f648861995a561aa49`, which includes the separately reviewable verification infrastructure.

After independent review of the verification workflow, the final pinned run exited 0 on worktree fingerprint `431689c910963df1e7930db43e109393720f782941b7f2f01f327b797c8f5e30` before this evidence update. It passed the three verifier regressions, locked Python environment check, initial-push whitespace comparison, and the same G003 test and build gates. The JSON evidence is in `test-results/verification.json`. The workflow changes are planned as a separate `ci(tooling): unify pinned verification` commit. Local acceptance is complete. Integration remains subject to Git authorization and remote CI results.

The managed attempt to stage the approved 18 G003 paths exited 128 because Git could not create `.git/index.lock`. The index stayed empty. Integration requires repository-scoped Git metadata access before staged review.

### Remote integration and post-merge governance

[PR #1](https://github.com/TheAnh-05-UIT/devvisual/pull/1) integrated the reviewed G003 runtime (`7aedb54`) and verification automation (`8dbb899`). The authorized push used the exact reviewed head. The PR's [application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46199368802) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46199368774) passed before merge.

GitHub reports the PR was merged externally as `90235bbd6207ded4bbc00f170c96ca46d18092de`. GitHub's comparison returned zero file changes between the approved feature head and the merged tree. The [post-merge application run](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46199516319) reported `DEVVISUAL_VERIFY` PASS on that exact clean revision. Node 22.23.5, pnpm 10.12.4, uv 0.11.8, and Python 3.14.4 ran 43 simulation-core, two React, two FastAPI, two Chromium, and three verifier tests. The lockfile, formatting, lint, typecheck, and production build checks passed.

The [post-merge commit-governance run](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46199516452) failed on the new `Merge pull request #1 ...` header. Passing the actual merge message to `node scripts/check-commit-messages.mjs --stdin` reproduced exit 1 with commitlint exit 3 and the `devvisual-header`, `type-empty`, `scope-empty`, and `subject-empty` findings. The valid feature commits and PR title passed their own check. The default-branch job applies the existing policy to new commits in the push range, including merge commits.

Keep the failed run as the historical result for this immutable revision. Rebase merging is enabled and avoids adding a merge commit for future reviewed atomic batches. Any exceptional merge commit needs a validated Conventional Commit message before merge. A new authorized PR with a valid commit and merge method can verify the next `main` revision under the existing checks.
