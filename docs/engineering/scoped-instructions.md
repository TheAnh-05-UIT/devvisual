# Scoped engineering instructions

Copy the matching section into the directory's `AGENTS.md` when that directory is introduced. A task launched from the workspace root still needs to read the instructions nearest the files it changes. `content` is the proposed location for technical learning material. Use the corresponding scope at its actual location if Phase 0B chooses a different path.

## `apps/web`

- Use strict TypeScript and React feature boundaries. Keep view models and React state downstream of the simulation contracts. Prefer local state and use Zustand for coordinated state such as playback when ownership spans views. Keep rendering and side effects outside simulation transitions.
- Compose accessible primitives with the established Tailwind and shadcn/ui design system. Support keyboard and focus behavior, responsive views, readable contrast, and reduced motion. Provide accessible summaries for graph and terminal output.
- Account for loading, empty, error, and recovery states. Profile representative interactions before optimizing. Clean up timers, observers, subscriptions, and terminal instances.
- Use Vitest and React Testing Library for component behavior. Use Playwright for important keyboard, viewport, and cross-page flows.

## `apps/api`

- Keep FastAPI routers and Pydantic I/O models at the transport boundary. Use services for use cases and ownership checks. Keep SQLAlchemy persistence and external integrations behind the relevant module boundary.
- Specify request validation, response schemas, status codes, and stable error identifiers. Invite generated clients to consume OpenAPI contracts when present. Bound request work and define WebSocket authentication, disconnect, and backpressure behavior when applicable.
- Inject dependencies with explicit lifetimes. Match sync and async code to the database driver and ensure blocking I/O stays off the event loop. Own transaction boundaries at the use-case level. Parameterize queries and stage migrations for the intended rollout and recovery.
- Keep session identity, tenant checks, and authorization on the server. Log structured security and request context without credentials or sensitive payloads. Exercise contract, authorization, transaction, and concurrency behavior in integration tests using isolated fixtures.

## `packages/simulation-core`

- Use explicit typed state and event contracts and framework-independent functions. Pass time, IDs, and order-dependent inputs explicitly. Treat command strings as data, validate the structured command, and report typed failure details.
- Put tool-specific decisions in simulators. Define state and event ordering for errors and valid transitions. Preserve reproducibility across route, UI, and playback consumers.
- Unit test transitions, invariants, ordering, replay, invalid commands, and unsupported operations with deterministic fixtures. Document public contract and compatibility changes.

## `packages/simulators`

- Define a tool and version baseline, supported command and option matrix, domain state, and expected events. Link official sources and record deliberate teaching simplifications.
- Parse input into typed commands. Validate before transition and model partial effects only when the real tool has them. Expose unsupported cases explicitly. Keep host commands, filesystem, and processes outside the simulation boundary.
- Use table-driven tests through public command dispatch and cover failure state, event sequence, repeatability, and boundary values.

## `infrastructure`

- Version deployment inputs and lock build tools and images appropriately. Reuse immutable artifacts across promotion stages. Give each environment and workload least-privilege identities and separated network routes with justified inbound and outbound access.
- Set resource limits, readiness and liveness checks as applicable, timeouts, graceful shutdown, and restart behavior. Use runtime secret injection. Keep secrets out of build layers, fixture data, and diagnostic output.
- Document telemetry, alert ownership, backup schedules, tested restore procedures, rollback and migration compatibility. Verify candidate configurations locally where safe. Production changes require explicit authorization and an approved rollout.

## `tests`

- Test public behavior at the cheapest layer that can catch the regression. Use deterministic clocks and fixtures. Integration tests use isolated resources and explicit setup and teardown with no route to production.
- Cover security boundaries and error behavior. Avoid sleep-based checks, snapshot-only assertions for critical behavior, and retries that hide failures. Report skipped checks and environment gaps. Keep browser tests based on user-observable behavior.

## Technical learning content

- Establish the tool version and scenario before writing. Use maintainer docs or standards for claims, and reconcile prose, command output, diagrams, and simulator behavior.
- State assumptions, simplified behavior, and supported scope where learners need them. Explain failure states as well as success. Label examples as conceptual or version-specific.
- Use accessible text alternatives, usable keyboard interactions, and readable language. Validate citations, command fixtures, and consistency with the lesson's intended outcomes.
