# DevVisual

**DevVisual helps systems learners understand what tools do internally.** The Vietnamese learning workspace includes interactive Linux, Git, Docker, and networking lessons. Commands operate on bounded virtual fixtures in the browser. Learners can inspect the state, step through events, and replay a scenario.

## Prerequisites

- Node.js 22.23.5 and Corepack-enabled pnpm 11.29.0
- Python 3.14.10 and uv 0.13.10 for the verified toolchain
- Docker Desktop with Compose for optional container validation
- Playwright's Chromium browser for end-to-end checks

On Windows PowerShell, use `npm.cmd` and `npx.cmd` where PowerShell script policy blocks their PowerShell shims. No execution policy change is needed. Linux developers can use equivalent package scripts and `uv` commands.

## Setup

From the repository root:

```powershell
corepack pnpm install --frozen-lockfile
uv sync --project apps/api --locked
```

## Development

Start the frontend on loopback:

```powershell
pnpm dev
```

Web: `http://127.0.0.1:5173`. In a second PowerShell window, start the API:

```powershell
uv run --project apps/api uvicorn devvisual_api.main:app --reload --host 127.0.0.1 --port 19000
```

API health is available at `http://127.0.0.1:19000/api/v1/health`. Vite forwards same-origin `/api` requests to that API origin by default. If you run the API on a different host port, set `DEVVISUAL_API_ORIGIN` in the shell before starting Vite. A running Compose API can also serve the proxy, so use either Compose or the local API command on port 19000.

## Quality checks

Run `pnpm verify` after setup and browser installation. It checks the pins in `.node-version`, `package.json`, and `apps/api/.python-version`, validates both lockfiles, checks Git whitespace, and runs `pnpm check` and the Playwright suite. The typecheck includes simulation-core public contract checks. The verifier owns its loopback preview and closes it after E2E. CI runs the same verification command after a locked install.

On a managed Windows shell, `node scripts/verify.mjs` can bootstrap from the installed Node and select a matching portable installation under `~/.devvisual-tools/node-v<version>-win-<arch>`. An alternate installation can be selected with `DEVVISUAL_NODE` set to the absolute executable path for that session. Direct execution uses bundled Corepack for the pinned pnpm. Windows verification uses a cache under the temporary directory when `UV_CACHE_DIR` is unset.

Each run prints a `DEVVISUAL_VERIFY` JSON record and saves it to `test-results/verification.json`. Use its Git revision, worktree fingerprint, toolchain versions, command results, and test summaries when updating an execution plan. Exit codes are 0 for PASS, 1 for FAIL, and 2 for BLOCKED. GitHub Actions shows the same JSON in the verification step log.

```powershell
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
uv run --project apps/api pytest
uv run --project apps/api ruff check .
uv run --project apps/api ruff format --check .
```

Use `pnpm check` for a development run of formatting, lint, type, test and build gates. On CI, Playwright installs Chromium through its locked package command.

If the pinned Playwright browser is unavailable locally but Google Chrome is installed, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its executable path for that test run. CI uses the pinned Playwright Chromium browser.

If a managed Windows session cannot stop Playwright's preview process, run `pnpm --filter @devvisual/web preview --port 4177 --strictPort` in a separate terminal after building. Set `$env:DEVVISUAL_PLAYWRIGHT_PREVIEW_PORT = '4177'` before running `pnpm test:e2e`, then stop the preview in its terminal.

## Container build

```powershell
docker compose -p devvisual config --quiet
docker compose -p devvisual build
docker compose -p devvisual up -d --no-build --wait --wait-timeout 120
docker compose -p devvisual ps
```

Compose serves the production web build at `http://127.0.0.1:4173/` and the API health endpoint at `http://127.0.0.1:19000/api/v1/health`. The containers listen on ports 4173 and 8000 respectively. `DEVVISUAL_WEB_PORT` and `DEVVISUAL_API_PORT` override the loopback host ports and are shown in `.env.example`. Confirm the selected host ports are available before starting Compose.

The landing page and lessons run independently of the API. The Vite proxy applies during frontend development. The local container configuration uses separate loopback endpoints, non-root users, read-only filesystems, dropped capabilities, and bounded memory and CPU. See the [release-readiness plan](docs/plans/active/production-release-readiness.md) for candidate evidence and public rollout gates.

See [product overview](docs/product/overview.md), [roadmap](docs/product/roadmap.md), [system architecture](docs/architecture/system-overview.md), [simulation contracts](docs/architecture/simulation-model.md), and [contributing](CONTRIBUTING.md).
