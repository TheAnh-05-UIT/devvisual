# ADR 0001: Modular monorepo

- Status: Accepted for initial foundation
- Date: 2026-11-28

## Context

DevVisual needs separate web, API, simulation, and infrastructure ownership while enabling coordinated contract and build changes. Product scope is small and no service scaling or independent team deployment needs are established.

## Decision

Use one repository. pnpm manages web and TypeScript simulation-core workspace packages. uv owns the Python API project and lockfile. Keep web, API, framework-independent simulation contracts, future tool simulators, and real execution at explicit dependency boundaries.

## Alternatives considered

- Separate repositories add release and contract coordination before it provides independent release value.
- One application without packages makes the core difficult to reuse and test independently.
- Independent deployable services create operational cost without established runtime or team requirements.

## Consequences

Root commands coordinate checks, and each package retains its own configuration. A change affecting public contracts should update affected consumers in the same change. The API has no persistent storage or independent service abstraction yet. Revisit when ownership and deployment evidence supports a different boundary.

## Review

Review owner: DevVisual maintainers. Reassess before introducing service separation or persistence.
