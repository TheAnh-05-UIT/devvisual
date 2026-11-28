# ADR 0002: Frontend and API stack

- Status: Accepted for initial foundation
- Date: 2026-11-28

## Context

The platform needs interactive browser visualization, strict typing, a versioned API boundary, cross-platform development, and a Linux production path. The workspace currently targets Node.js 22.13 and Python 3.14 with uv.

## Decision

Use React, TypeScript, Vite, Vitest, React Testing Library, Playwright, ESLint, and Prettier for web packages. Use FastAPI, Pydantic, uv, pytest, HTTPX and Ruff for API work. TypeScript owns package contracts and Python owns API validation. A loopback Vite proxy keeps local browser access same-origin. API CORS stays disabled until a separate-origin client is required.

## Alternatives considered

- A separate front-end development proxy can mirror same-origin production path behavior without introducing a reverse proxy service.
- Node-based ORM, UI rendering services, and an additional cross-language package tool would duplicate responsibilities before there are demonstrated consumers.
- Development and production stack versions are pinned in workspace files and lockfiles. The current Node version is recorded in `.node-version` and used by CI and the web image.

## Consequences

Node and Python lockfiles must be committed and installable with frozen/locked modes. Runtime-major updates require CI and local compatibility checks. The local env supports the selected Node and Python versions. No production deployment is defined by this ADR.

## Review

Review owner: DevVisual maintainers. Reassess after initial workload and deployment target are established.
