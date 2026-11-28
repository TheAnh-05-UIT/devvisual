# G002 independent foundation review and remediation

Status: Completed

The audit, remediation, and acceptance review are complete. The [review and findings](../../engineering/g002-foundation-review.md) record all eight dispositions. The milestone is [DV-0C](../../../GOALS.md).

## Objective

Establish that the DevVisual foundation can support the first bounded simulator and later learning work without changing its modular architecture. Close verified P0 and P1 issues, resolve or explicitly accept P2 debt, and record evidence that supports G003 readiness.

## Scope and non-goals

The initial stage reviews the foundation, checks the working tree, reproduces meaningful failures through independent probes, and records findings. Remediation uses the authorized subset of the tasks below against the same repository. Preserve the approved loopback mappings and Docker controls. Keep the G001 plan as historical evidence.

G003 simulation code, learning modules, real execution, authentication, persistence, microservices, Git commits and remote writes, production deployment, agent skill installation and global changes are outside this plan.

## Current repository context

- G001 is complete. Its [acceptance evidence](foundation-recovery.md#acceptance-audit) separates owner Docker results from managed checks.
- Git is on unborn `main` with no staged paths or remotes. There is no committed revision for this review. The candidate inventory and lock checks apply to the working tree.
- Compose publishes `127.0.0.1:4173` to web port 4173 and `127.0.0.1:19000` to API port 8000. The owner verified both services in G001. The current audit parsed Compose without using the daemon.
- The initial audit found 0 P0, 2 P1, 4 P2, and 2 P3. The active next milestone is gated by G002.

## Skills and architecture constraints

Use the [review's local skill inventory](../../engineering/g002-foundation-review.md#reviewed-scope-and-skills) and the root and scoped instructions. Apply debugging, security, and production readiness to the matching changes. Use simulation and visualization guidance to define the contract. Keep browser APIs, React, platform services, and execution outside simulation-core. Preserve its public workspace entry point and deterministic behavior. Review meaningful contract decisions under ADR 0003. Read dependency and CI security rules before changing build inputs.

## Implementation milestones and remediation priorities

| Order                   | Findings                     | Work and finish condition                                                                                                                                                                                                                                                                                      |
| ----------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Safety baseline      | P1 G002-001                  | Choose compatible patched Vite and Node 22 versions against current maintainer advisories. Change only relevant pins and locked entries. Keep Vite loopback. Record clean locked install, JavaScript gates, local proxy and browser smoke, and owner Docker rebuild and health when the runtime image changes. |
| 2. Core contract        | P1 G002-002                  | Record a minimal state and replay contract. Demonstrate explicit next state, serializable event parameters, stable metadata, order, and retained events on failure through a small public-package fixture. Leave actual Git behavior to G003.                                                                  |
| 3. Debt and baseline    | P2 G002-003 through G002-006 | Tighten package checks, correct measurable landing accessibility issues, pin CI actions and reduce credential exposure, and cover candidate ignore gaps. For each deferred item, record the maintainer approval, rationale, revisit condition, and any impact on G003 or baseline staging.                     |
| 4. Documentation review | P3 G002-007 and G002-008     | Record the schema-route decision and the applicable guidance. Prefer documentation alignment and consolidation where useful. Record disposition for both findings.                                                                                                                                             |
| 5. Acceptance           | All                          | Review the final diff and prospective Git baseline, execute affected gates, attach actual evidence, and update the report and goal. Capture runtime evidence from the changed configuration.                                                                                                                   |

## Progress checklist

- [x] Read applicable repository instructions, architecture decisions, roadmap, and reviewed local skills.
- [x] Inspect Git, manifests, public contracts, tests, CI, and Docker configuration.
- [x] Rerun the applicable existing baseline gates and validate the findings with independent probes or authoritative version ranges.
- [x] Record the severity inventory, evidence, proposed corrections, and verification limits.
- [x] Continue with the G002 remediation scope after the initial audit.
- [x] Resolve all four P2 findings and record both P3 dispositions.
- [x] Resolve the simulation contract P1 and verify the public package fixture.
- [x] Close G002-001 after validating the updated dependencies and runtime.
- [x] Verify the baseline candidate set and record the owner's passing gates after corrections.
- [x] Review the final API image identity comparison and assess G003 readiness.

## Discoveries, risks, and stop conditions

Loopback exposure limits the known Vite advisory path. The repository pins the reviewed patched release. The workspace owner reports that the clean install, checks on the pinned toolchain, browser tests, and rebuilt container health checks passed. The managed shell sees Vite 7.3.8 and still uses its separate Node 22.13.0 executable.

The initial core and package gate gaps were reproduced and corrected. Simulator semantics remain outside G002.

Stop before unsafe exposure, permission changes, opening actual credentials, destructive operations, external provisioning, commits, pushes, or deploys. Report any unverified evidence. The absent remote workflow is an explicit limitation and requires no remote operation within this review.

## Decision log

- Keep the modular monorepo. No new services, state library, or generalized simulator framework.
- Treat maintainer advisory ranges and exact lockfile versions as evidence. Reproduce application behavior and contracts using benign fixtures. No advisory reproduction is required.
- Keep G001 owner results as prior evidence. Revalidate the Docker runtime only when runtime inputs change and use the existing project scope and ports.
- Separate required remediation from lower-priority debt. Do not mark P2 accepted before the rationale and owner are recorded.
- Keep the existing execution-policy enforcement limits explicit.

## Validation commands

For Windows, use the existing cached Corepack 0.31.0 launcher and temporary uv cache as documented in [G001](foundation-recovery.md#environment). The commands below are the repository forms. Run the affected subset during authorized remediation and capture exit status.

```powershell
pnpm install --frozen-lockfile --lockfile-only --offline
uv lock --check --offline --project apps/api
uv sync --locked --project apps/api
pnpm check
pnpm test:e2e
docker compose -p devvisual --env-file .env.example config --quiet
git ls-files --others --exclude-standard
git status --short --branch
```

Use a clean install environment for the updated lockfile and a small public export or declaration fixture for the new contract. Check Vite proxy origin, current production browser smoke, 320 CSS px layout and contrast, and changed workflow syntax as applicable. The first audit used installed Chrome and a temporary preview, and did not use a Docker daemon. If an authorized correction changes runtime inputs, ask the owner to build and start only the existing DevVisual project, then record both container health statuses and the web and API HTTP checks from G001. A static Compose parse cannot substitute for that runtime check.

## Measurable acceptance criteria

- No open P0 or P1 findings. Current advisory ranges, exact approved inputs, and the reviewed core contract have evidence.
- Each P2 is either verified resolved or listed as approved technical debt with an owner, rationale, and revisit condition. Useful P3 dispositions are recorded.
- Contract checks verify deterministic metadata, ordering, explicit state ownership, serialization, and framework independence. Existing module boundaries are preserved.
- Affected formatting, lint, type, test, build, package, and browser checks pass after changes. Relevant clean install and consumer checks pass.
- Compose retains both loopback mappings and isolation settings. Runtime-affecting changes have corresponding owner evidence.
- Prospective Git baseline includes reviewed source, docs, configs, lockfiles, and local agent artifacts. Generated and credential paths are excluded and candidate review is recorded.
- Report accurately distinguishes published advisories, observed behavior, conditional risks, owner Docker evidence, managed checks, and remote CI limits.
- G003 readiness is supported by the report, checklist, and results. The goal closes only when the above is satisfied.

## Final evidence and remaining risks

Initial evidence remains in the [review verification table](../../engineering/g002-foundation-review.md#verification-and-readiness). The [remediation table](../../engineering/g002-foundation-review.md#remediation-status) records all eight dispositions.

- The public core fixture first reported TS2724, TS2339, and TS2315 when checked against the old declaration. Core rebuild, declaration typecheck, and all three tests then passed. A separate compiler probe confirmed that production core rejects DOM and Node ambient names.
- `pnpm check` passed with three simulation tests, two React tests, and two API tests. Both Playwright tests passed in 30.4 seconds against a temporary loopback preview. These results use installed Node 22.13.0 and Vite 7.1.10. The new Node engine check issued warnings as expected.
- `docker compose -p devvisual --env-file .env.example config --quiet` and inspection of the resolved JSON passed. The verified host and container port mappings and isolation settings are unchanged. CI YAML checks and synthetic `git check-ignore --no-index` checks passed.
- `npm.cmd view vite@7.3.8 version dist.integrity` returned `EACCES` for the registry. The npm offline query returned `ENOTCACHED`. An isolated pnpm resolution produced the reviewed Vite 7.3.8 lock, but a clean offline install stopped with `ERR_PNPM_NO_OFFLINE_TARBALL` for the locked `lucide-react` tarball. The workspace manifest and generated lock passed `pnpm install --offline --frozen-lockfile --lockfile-only`. No package was downloaded into the project.
- A HEAD request to the official Node 22.23.5 Windows archive was denied by the socket policy. The available Node executable remains 22.13.0. No remote CI or new Docker daemon check ran.
- At closure, the managed Vite 7.3.8 proxy smoke passed on Node 22.13.0. Vite resolved the default API origin on port 19000 and forwarded a health request to a temporary loopback upstream when overridden. The owner supplied the acceptance gates on Node 22.23.5 separately.

### Final external acceptance evidence

The workspace owner reported the following results from the network-enabled shell and Docker Desktop. These are owner-reported results. The managed session did not repeat the installs, builds, or container changes.

| Check                                             | Owner-reported result                                                                                                                                                                                                            |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Runtime and package versions                      | Node 22.23.5 with SHA-256 verification, pnpm 10.12.4, and Vite 7.3.8.                                                                                                                                                            |
| Frozen pnpm install and locked uv synchronization | Both passed.                                                                                                                                                                                                                     |
| `pnpm check` and production build                 | Formatting, linting, type checking, three core tests, two React tests, two API tests, and the build passed.                                                                                                                      |
| Playwright                                        | Two of two browser tests passed.                                                                                                                                                                                                 |
| Docker images and web runtime                     | Both images built. The web container ran Node 22.23.5.                                                                                                                                                                           |
| Container health and host responses               | Both containers healthy. Web returned HTTP 200 on 4173 and the API returned `{"status":"ok"}` on 19000.                                                                                                                          |
| API recreation                                    | The owner reported correcting the prior image mismatch using `docker compose -p devvisual up -d --no-build --force-recreate --wait --wait-timeout 120 api`. The recreated container was healthy and answered the health request. |

### Baseline review and final image comparison

- Reviewed the current 276 nonignored candidates. The repository has no staged files, commits, or remotes. None of the candidates matched the generated or credential filename patterns checked. The largest file was `apps/api/uv.lock` at 165,089 bytes. Synthetic ignore checks passed and `.env.example` stays eligible for the baseline.
- No P2 finding was deferred as accepted debt. Remote CI, a comprehensive dependency and image advisory scan, and native Codex enforcement remain unverified. The Starlette TestClient deprecation remains a maintenance follow-up.
- The terminal attachment was unavailable, and a read-only managed query was denied at the Docker daemon pipe. The owner supplied the full image IDs separately. The exact values below confirm that the healthy recreated API container uses the fresh build.

| API image identity                     | Owner-provided ID                                                         |
| -------------------------------------- | ------------------------------------------------------------------------- |
| Built image, `devvisual-api:latest`    | `sha256:30f5c4ef79afe20a113045381a3ca11976580b20662eecfe91b03cec3797f1ec` |
| Previous container, `devvisual-api-1`  | `sha256:3e442e685695e91a1f2e9e8a65363190d81193f6f662347b5dbcc7f420cda7a5` |
| Recreated container, `devvisual-api-1` | `sha256:30f5c4ef79afe20a113045381a3ca11976580b20662eecfe91b03cec3797f1ec` |

### Acceptance decision

All eight findings are resolved. There are no open P0 or P1 findings and no deferred P2 findings. The package contract, quality gates, container settings, owner runtime evidence, and prospective Git baseline satisfy the G002 acceptance criteria. G003 is ready for its separately scoped work.
