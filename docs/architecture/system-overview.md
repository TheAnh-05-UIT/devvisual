# System overview

## Current foundation

The repository is a pnpm workspace with a React/TypeScript Vite application, a framework-independent TypeScript simulation core, and an independently managed FastAPI project.

```text
Browser
  └── apps/web
       ├── presentation, routing, accessible page interactions
       ├── Vite /api proxy ──> apps/api
       └── @devvisual/simulation-core (published result contracts)

apps/api
  └── health route only

packages/simulation-core
  └── TypeScript; no React, browser, API, database, infrastructure or execution imports
```

Vite proxies `/api` to `http://127.0.0.1:19000` during development. The shell variable `DEVVISUAL_API_ORIGIN` overrides this origin. The landing page and lesson workspace work without the API. FastAPI has one application route, `GET /api/v1/health`, and serves its generated schema at `GET /openapi.json`. The current platform has no accounts, persistence or simulation workers.

## Dependency rules

- `apps/web` may depend on public simulation-core contracts and platform UI packages. UI adapts rendering and interaction to results.
- `packages/simulation-core` owns execution-result and event contracts and the bounded command runtime. Its inputs are caller-owned state, command text, registered handlers, and explicit context. See the [simulation engine architecture](simulation-engine.md).
- Current tool-specific simulators live under `apps/web/src/workspace/` with pure domain transitions. The web views consume their state and events. Future consumers can share modules through `packages/simulators` when needed.
- `apps/api` serves platform operations and must not control UI behavior or import browser-specific code.
- Infrastructure config builds and runs deployable apps. It does not own product domain behavior.
- Real-execution infrastructure remains outside the simulation core and API surface until an independently reviewed design authorizes it.
- No package may introduce an import cycle. Shared types belong in the narrowest owner that consumers can depend on.

The root package builds simulation-core before web. The workspace link resolves the core's public entry point through its built `dist` files. Core type checking rebuilds those declarations before checking the public consumer fixture.

## Runtime boundaries

The development server binds to loopback by default. Compose serves static assets separately from the versioned API on the project's default network. The web host endpoint is `127.0.0.1:4173`, mapped to container port 4173. The API host endpoint is `127.0.0.1:19000`, mapped to container port 8000. Host port overrides retain the loopback binding and container ports. The two containers use distinct non-root Node and Python runtime users and check health on their internal listening ports.

## Deferred decisions

A production reverse proxy, API deployment topology, TLS termination, persistence, migrations, observability, secrets provider and simulation-worker boundaries require deployment targets and user or operational needs. No public-production readiness claim follows from this local foundation.
