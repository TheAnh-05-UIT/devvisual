# G001 - Production Foundation Recovery

Status: Completed

All Phase 0B acceptance criteria have evidence. The workspace owner ran the
Docker image builds, container health checks, and HTTP checks. The managed
session verified the checked-out Compose model and reran the affected local
quality gates.

## Objective

Complete Phase 0B of DevVisual by recovering the
existing application foundation and verifying its
engineering quality gates.

Do not reinitialize the repository.

## Current Context

Phase 0A:

- 14 reviewed skills installed.
- Skill integrity verification passed.
- AGENTS.md and execution rules exist.
- Runtime skill discovery and rule loading remain unverified.
- Git repository initialized on main.

Phase 0B at the start of recovery:

- Web application source exists.
- FastAPI application source exists.
- Simulation-core source exists.
- JavaScript dependencies installed.
- pnpm-lock.yaml generated.
- Python dependencies installed.
- uv.lock generated.
- Frontend production build passed.
- Simulation-core TypeScript build passed.
- Backend pytest failed during import collection.
- Docker Engine is running.
- Dockerfile contains unfinished configuration.

Previously observed build results are historical evidence.
Revalidate after relevant source changes.

## Environment

Development: Windows PowerShell.
Production target: Linux.

Verified runtime information:

- Node.js 22.13.0
- npm 10.9.2
- Project pnpm 10.12.4
- Temporary Corepack 0.31.0
- Python environment 3.14.4
- uv 0.11.8
- Docker Engine 29.9.3
- Docker Compose 5.7.0

Verify current runtime versions before relying on them.

The global pnpm version conflicts with the project pin.
System Corepack 0.30.0 fails signature verification.

Verified PowerShell workaround, from user home:

    $project = "$HOME\Projects\DevVisual"
    npm.cmd exec --yes --package=corepack@0.31.0 -- corepack pnpm@10.12.4 --dir "$project" build

Replace build with the applicable project command.

Do not invoke npm directly inside the repository if
devEngines rejects npm.

In the managed session npm could not fetch Corepack from the registry
(`EACCES`). The owner already cached the same Corepack 0.31.0 and pnpm
10.12.4 used by the documented workaround. Invoke that cached entry point
if the npm wrapper is unavailable. The following cache path is specific to
the current workstation:

```powershell
$project = 'C:\Users\ADMIN\Projects\DevVisual'
$cachedCorepack = Join-Path $env:LOCALAPPDATA 'npm-cache\_npx\a7d3c6bbabb3a20c\node_modules\corepack\dist\corepack.js'
$env:UV_CACHE_DIR = Join-Path $env:TEMP 'devvisual-uv-cache'
$env:UV_OFFLINE = '1'
node $cachedCorepack pnpm@10.12.4 --dir "$project" --version
node $cachedCorepack pnpm@10.12.4 --dir "$project" check
```

## Relevant Skills

- devvisual-debugging
- devvisual-architecture-review
- devvisual-production-readiness
- devvisual-infrastructure-review
- devvisual-container-engineering
- devvisual-security-review
- vercel-react-best-practices
- fastapi
- uv

Read repository-local SKILL.md files directly when
runtime skill invocation is unavailable.

## Scope

- Fix backend packaging.
- Verify application imports.
- Complete existing Docker configuration.
- Run frontend, backend and core quality gates.
- Validate CI configuration.
- Update documentation.

## Non-goals

- New product features.
- Full learning modules.
- Authentication.
- Database integration.
- Kubernetes deployment.
- Real-execution sandbox.
- Additional skill installation.
- External production deployment.

## Milestone 1 - Backend Packaging

Known failure:

    ModuleNotFoundError: No module named 'devvisual_api'

Failing import:

    from devvisual_api.main import app

Inspect pyproject.toml and the actual source layout.

If the application uses a src layout, ensure that the
application package is correctly installed by uv.

Do not use sys.path mutations or machine-specific
PYTHONPATH workarounds.

Validate package discovery, build configuration and
installation across development, CI and Docker.

Review the Starlette TestClient dependency warning.
Change test dependencies only after verifying compatibility.

Required checks from apps/api:

    uv sync --locked
    uv run python -c "import devvisual_api; print(devvisual_api.__file__)"
    uv run pytest

If packaging changes require a lockfile update, regenerate
it with uv before validating locked synchronization.

## Milestone 2 - Application Quality Gates

Inspect actual package scripts before running them.

Run and verify applicable:

- Formatting checks.
- ESLint.
- TypeScript type checking.
- Frontend unit and component tests.
- Simulation-core unit tests.
- Ruff lint and formatting checks.
- Backend API tests.
- Production frontend build.
- Playwright smoke tests.

Do not suppress failures or weaken test assertions.

The esbuild installation script was ignored during pnpm
installation, but the frontend build succeeded.

Do not approve build scripts unnecessarily.

## Milestone 3 - Docker Foundation

Inspect all existing Dockerfiles and Compose configuration.

Remove unresolved placeholders.

Requirements:

- Reproducible dependency installation.
- Genuine lockfiles.
- Consistent runtime versions.
- Correct workspace build contexts.
- Non-root runtime users where practical.
- Health checks.
- Appropriate .dockerignore files.
- No embedded credentials.
- No unnecessary privileged capabilities.
- Correct frontend-to-backend communication.

Docker operations must be scoped to DevVisual.

Previously observed Docker Engine state included five
running containers. Inspect current resources before
starting DevVisual services.

Never stop, remove, prune or modify unrelated resources.

Inspect port availability.

Use an explicit DevVisual Compose project name.

Validate configuration before building or starting services.

    docker compose -p devvisual config --quiet

After successful validation, build and start only
DevVisual services if permitted.

If Docker access is blocked, report the exact command
required from the workspace owner.

## Milestone 4 - CI and Documentation

Verify GitHub Actions configuration.

Use consistent runtime versions and locked dependencies.

Ensure mandatory checks cannot silently fail.

Update README.md with verified development commands.

Document meaningful architecture changes using ADRs.

Distinguish local validation from remote CI execution.

## Progress

- [x] Reviewed skills installed.
- [x] JavaScript dependencies installed.
- [x] pnpm-lock.yaml generated.
- [x] Python dependencies installed.
- [x] uv.lock generated.
- [x] Initial frontend build passed.
- [x] Initial simulation-core build passed.
- [x] Docker Engine access and DevVisual health verified externally by the workspace owner.
- [x] Backend packaging corrected.
- [x] Backend imports verified.
- [x] Backend tests passed.
- [x] Frontend tests passed.
- [x] Simulation-core tests passed.
- [x] Formatting checks passed.
- [x] Lint checks passed.
- [x] Type checks passed.
- [x] Production build revalidated.
- [x] Dockerfile placeholders resolved.
- [x] Compose configuration validated.
- [x] Docker image builds and container health checks verified by the workspace owner.
- [x] Playwright smoke tests passed.
- [x] CI configuration reviewed locally.
- [x] Documentation updated for the verified startup commands and Compose scope.
- [x] Static security and architecture review. The workspace owner's runtime evidence covers both container health checks and host endpoints.

## Discoveries and Blockers

- The API originally lacked a build system. uv treated it as a virtual project, so `import devvisual_api` and pytest collection failed. The package now installs from its existing `src` layout.
- The default uv cache was denied. A temporary session cache and uv's bundled backend allowed locked offline sync and artifact builds.
- The pinned root script initially tried to resolve nested `pnpm` from the shell and picked up 12.21.0. Nested workspace commands now use the launcher provided by the calling package manager.
- An inaccessible generated pytest cache broke Prettier's directory traversal. The formatter uses files Git tracks or would add and excludes reviewed skill payloads and the generated pnpm lockfile.
- The Playwright 1.55.0 Chromium executable was absent. An installed local Chrome is usable through `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. CI retains the Playwright-managed browser.
- Playwright passed its assertion when it started Vite directly, then timed out stopping the process tree in the managed Windows session. Starting a separate loopback preview and setting `DEVVISUAL_PLAYWRIGHT_PREVIEW_PORT` let the same smoke test exit 0. Both previews were stopped afterward.
- Earlier managed sessions were denied access to `npipe:////./pipe/docker_engine`. The workspace owner completed image builds and runtime checks from their Docker Desktop terminal.
- Host ports 8000 and 18000 belong to unrelated projects. The owner verified DevVisual's API at host port 19000. Vite had still defaulted to port 8000 and now uses 19000.
- Starlette warns that its TestClient will move from httpx to httpx2. The API test passes with locked dependencies. Defer that dependency change.

## Decision Log

- Preserve the existing modular monorepo.
- Preserve simulation-first architecture.
- Preserve the pnpm pin unless a change is justified.
- Fix Python packaging rather than bypassing imports.
- Defer databases and real-execution infrastructure.
- Preserve unrelated Docker resources.
- Use uv's bundled build backend for the existing pure Python package. The uv lockfile changes only the root source from virtual to editable. Docker uses a noneditable install and copies the virtual environment into its matching Python runtime image.
- Use separate loopback ports for Compose's web and API services. The current landing page has no API calls. Vite's development proxy stays in the Vite configuration.
- Preserve the owner's proven Compose mappings. Web uses `127.0.0.1:4173` to container port 4173 and API uses `127.0.0.1:19000` to container port 8000.
- Playwright normally launches its own preview on port 4175. A developer can explicitly supply a separately started loopback preview on an available port.

## Acceptance Criteria

The goal is complete when:

1. Both dependency lockfiles are valid.
2. Backend package imports succeed.
3. Mandatory lint and formatting checks pass.
4. Type checking passes.
5. Unit, component and API tests pass.
6. Production build succeeds.
7. Frontend and backend start successfully.
8. API health endpoint responds.
9. Dockerfiles contain no placeholders.
10. Compose configuration validates.
11. DevVisual container health checks pass.
12. Playwright smoke tests pass.
13. CI configuration matches actual commands.
14. Documentation accurately describes implementation.
15. Security and architecture boundaries are preserved.

A mandatory check blocked by external permissions
must remain explicitly blocked, not marked as passed.

## Stop Conditions

Stop and report if completion requires:

- Global configuration changes.
- Elevated privileges.
- Destructive commands.
- Unapproved installation scripts.
- External deployment.
- Access to secrets.
- Repeated retries without new evidence.

Do not proceed to Phase 0C or Phase 1.

## Final Evidence

### Verification on Windows

| Command                                                                                                                                                             | Observed result                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cached Corepack command above with `--version`                                                                                                                      | pnpm 10.12.4.                                                                                                                                                                                                |
| Cached Corepack command with `install --frozen-lockfile --lockfile-only --offline`                                                                                  | Passed for all three workspace projects. This checks the lockfile against the manifests.                                                                                                                     |
| `uv lock --check --offline` and `uv sync --locked --offline`, from `apps/api` with the session cache                                                                | Passed. uv resolved 31 packages and installed the API project.                                                                                                                                               |
| `uv run --locked --offline python -c "import devvisual_api; print(devvisual_api.__file__)"`                                                                         | Imported from `apps/api/src/devvisual_api/__init__.py`.                                                                                                                                                      |
| `uv run --locked --offline pytest -p no:cacheprovider`, from `apps/api`                                                                                             | 1 passed. Starlette reported its httpx deprecation warning.                                                                                                                                                  |
| `uv build --offline --out-dir (Join-Path $env:TEMP 'devvisual-uv-artifacts')`, from `apps/api`                                                                      | Built the source distribution and wheel.                                                                                                                                                                     |
| `.venv/Scripts/uvicorn.exe devvisual_api.main:app --host 127.0.0.1 --port 8000`, from `apps/api`, then `Invoke-RestMethod -Uri http://127.0.0.1:8000/api/v1/health` | Server started, HTTP 200, body `{"status":"ok"}`. The test server was stopped.                                                                                                                               |
| `docker compose -p devvisual config --quiet`                                                                                                                        | Exit 0. The CLI warned that the user Docker config is inaccessible.                                                                                                                                          |
| `docker info --format '{{.ServerVersion}}'`                                                                                                                         | Exit 1. Access to the Docker API named pipe was denied.                                                                                                                                                      |
| `node --check infrastructure/docker/static-server.mjs` and a local HTTP smoke with built assets copied to a temp directory                                          | Static entry page and assets returned 200. Missing assets returned 404, client routes fell back to the page, HEAD succeeded, and POST returned 405. This exercised the same Node entry point outside Docker. |
| Local PyYAML parse and workflow review                                                                                                                              | Parsed. CI references repository scripts and uses read-only repository permissions. No remote workflow has run.                                                                                              |

- The cached Corepack command with `check` exited 0. Prettier, Ruff format and lint, ESLint, TypeScript checks, three simulation tests, two React tests, the API test, and both TypeScript builds passed.
- `Get-FileHash -Algorithm SHA256` matched all 102 files in each reviewed skill copy, for 204 matching hashes.
- `docker compose -p devvisual config --format json` confirms both services bind to loopback, have read-only filesystems, drop all capabilities, and have no host mounts.
- Cached Corepack with `--filter @devvisual/web preview --port 4177 --strictPort` started the production preview. With `DEVVISUAL_PLAYWRIGHT_PREVIEW_PORT=4177` and `PLAYWRIGHT_CHROMIUM_EXECUTABLE` set to installed Chrome, cached Corepack with `test:e2e --workers=1 --global-timeout=60000 --output "$artifacts"` exited 0. The smoke test passed in 17.6 seconds.
- The web and API remain separate runtime entry points. The simulation package remains independent of both frameworks. The container configuration adds no privileged services, Docker socket mounts, secrets, or external deployment steps.

### External Docker verification by the workspace owner

The workspace owner supplied these successful command results from their local Docker Desktop terminal. The two image builds were reported separately. The reported startup command used the images that had already been built.

| Command or check                                                              | Owner-reported result     |
| ----------------------------------------------------------------------------- | ------------------------- |
| Web and API image builds                                                      | Both passed.              |
| `docker compose -p devvisual config --quiet`                                  | Passed.                   |
| `docker compose -p devvisual up -d --no-build --wait --wait-timeout 120`      | Passed.                   |
| `docker compose -p devvisual ps`                                              | Web and API both healthy. |
| `(Invoke-WebRequest -Uri http://127.0.0.1:4173/ -UseBasicParsing).StatusCode` | 200.                      |
| `Invoke-RestMethod -Uri http://127.0.0.1:19000/api/v1/health`                 | `{"status":"ok"}`.        |

The owner verified the loopback mappings `4173:4173` for web and `19000:8000` for API. The managed session used only daemon-free Compose parsing during final acceptance.

### Final checks in the managed session

| Check                                                                                                                                                      | Observed result                                                                                                                                                        |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cached Corepack with `install --frozen-lockfile --lockfile-only --offline`                                                                                 | Passed for all three workspace projects with pnpm 10.12.4.                                                                                                             |
| `uv lock --check --offline --project apps/api` and `uv run --no-sync --project apps/api python -c "from devvisual_api.main import app; print(app.title)"`  | Lock check passed for 31 resolved packages. The application imported and reported `DevVisual API`.                                                                     |
| Cached Corepack with `check`                                                                                                                               | Exit 0. Prettier, Ruff formatting, ESLint, Ruff lint, both TypeScript checks, three core tests, two React tests, one API test, and both TypeScript builds passed.      |
| Vite `resolveConfig({}, "serve")` and a local HTTP smoke using an override                                                                                 | Reproduced the old target on port 8000. The fix resolved `127.0.0.1:19000` by default and forwarded `/api/v1/health` to a temporary loopback upstream when overridden. |
| `docker compose -p devvisual --env-file .env.example config --quiet` and `config --format json`                                                            | Both passed. Verified the loopback mappings, read-only roots, dropped capabilities, no privilege escalation, resource limits, and absence of host mounts.              |
| Before and after comparison of resolved Compose JSON                                                                                                       | Identical. Prettier removed one extra blank line.                                                                                                                      |
| `Get-FileHash -Algorithm SHA256` for each Vite production output before and after Vite proxy alignment                                                     | Identical file list and hashes for `index.html`, `assets/index-CkzOp5iA.css`, and `assets/index-7rKJ-u25.js`.                                                          |
| Cached Corepack with `test:e2e --workers=1 --global-timeout=60000 --output "$artifacts"` against a fresh loopback production preview with installed Chrome | Exit 0. One smoke test passed in 19.1 seconds. The temporary preview was closed.                                                                                       |

The Dockerfile, web runtime entry point, API source, and internal health checks were unchanged. The Compose model was identical and the Vite change produced identical production files. A fresh owner Docker run was unnecessary for this development proxy and documentation change.

### Acceptance audit

| Criteria                                        | Evidence                                                                                                                                                          |
| ----------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1–2. Lockfiles and backend import               | Frozen pnpm lock check, locked uv sync, and successful application import.                                                                                        |
| 3–5. Formatting, lint, types, and tests         | Final `pnpm check` passed.                                                                                                                                        |
| 6. Production builds                            | TypeScript and Vite builds passed locally. Both Docker images built in the owner's terminal. The API source distribution and wheel built locally during recovery. |
| 7–8. Startup and API health                     | The owner started both services. The web request returned 200 and the API returned `{"status":"ok"}`.                                                             |
| 9–11. Dockerfile, Compose, and container health | Dockerfile review found no placeholders. Compose passed locally and externally. The owner observed both containers healthy.                                       |
| 12. Playwright                                  | Final browser smoke passed against the rebuilt web assets.                                                                                                        |
| 13. CI                                          | Workflow reviewed locally against the actual package scripts and locked installation commands. Remote CI execution remains unverified.                            |
| 14. Documentation                               | README, API setup, the environment example, and system architecture agree with the verified ports and Vite behavior.                                              |
| 15. Architecture and security                   | Existing module boundaries, non-root users, loopback exposure, and Compose restrictions remain in place.                                                          |

No Phase 0B acceptance blocker remains. Remote CI execution, production deployment decisions, and the Starlette TestClient dependency migration remain outside this acceptance.
