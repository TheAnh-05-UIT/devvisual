# G012 — Production release readiness

Status: In Review. The readiness assessment is integrated on main. Public rollout remains NO-GO pending the [security and release gates](g012-security-remediation.md).

## Objective

Assess the integrated Vietnamese learning platform, correct material defects, verify a release candidate, and record the decision and evidence needed for any future public rollout.

## Scope and non-goals

Review architecture, simulation security and behavior, technical copy and documentation, accessibility and responsive UI, performance, builds, web and API containers, CI/CD, and regression coverage. Test local disposable artifacts and fixtures. Public deployment, tag or package publication, production credentials, paid infrastructure, and real learner execution are outside this milestone.

## Current repository context

The candidate starts at `b1ba49718094ddd37ec5b5b37b58a56672aaeb2d`. G011 [PR #10](https://github.com/TheAnh-05-UIT/devvisual/pull/10) is merged and both required workflows passed on that revision. The learning workspace is browser-only. The API provides health and schema surfaces. The two local container targets have pinned runtime versions and separate health checks.

## Relevant skills and architecture constraints

Use the DevVisual production-readiness, architecture, container, infrastructure, technical-content, simulation, visualization, security, and Git skills, plus the focused review, accessibility and verification skills. Keep deployment concerns outside the simulator. Keep Compose validation project-scoped, with loopback host bindings, no production data or secrets, and no shell or host service access from learner input.

## Implementation milestones

1. Independently review product, security and infrastructure, and lesson accuracy. Triage findings by their effect on the release decision.
2. Add focused regression coverage where useful, fix material findings within scope, and reconcile the public documentation with the shipped product.
3. Run pinned verification, measure representative browser interactions, build both Docker targets, and smoke test a dedicated local Compose project.
4. Record exact evidence, identify any launch gates, and submit the reviewed Git batches under repository approval policy.

## Progress checklist

- [x] Verify G011 integration and start G012 from green remote main.
- [x] Complete independent reviews and scoped remediations.
- [x] Verify builds, local behavior, and isolated image runtime.
- [x] Record the release decision and its evidence.
- [x] Integrate approved changes and verify CI on the resulting main revision.

## Discoveries and blockers

Direct screen-reader speech has remained unverified since G004. No public target, artifact registry, credentials, on-call owner, or public rollout has been authorized. Assess their effect on the release decision separately from local candidate behavior.

The four approved commits were pushed as [PR #11](https://github.com/TheAnh-05-UIT/devvisual/pull/11) at `e2b75d4`. [Container smoke](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46342200723/job/141596219614) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46342200681/job/141596219306) passed. [Application quality](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46342200723/job/141596219387) failed because the Docker resources lesson scrolled horizontally at a 320px viewport on GitHub's Ubuntu Chromium runner. GitHub reported a width of 330px on both attempts.

An isolated Ubuntu Chromium run reproduced the overflow with text enlarged to 125% (350px for a 320px viewport). The oversized elements were the lesson instruction list items containing command examples. The regression test failed on pinned Windows Chromium before the fix (352px for a 320px viewport). Allowing long words to wrap in that list reduced the measured Ubuntu width to 320px. The pinned local production build and both focused Docker resource browser tests passed.

The owner-approved three-file follow-up `c105a7a` passed [application quality](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46345305310/job/141606098275), [container smoke](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46345305310/job/141606098624) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46345305196/job/141606098224). PR #11 rebase-merged to `54d5c5da97ace84e7175354c9c605289329a50a1`. The same three checks passed on [main application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46346222317) and [main commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46346222306). The resulting main tree matches the reviewed PR head.

## Decision log

- Use the integrated G011 source as the assessment baseline. Identify later evidence by candidate commit or worktree hash.
- Limit infrastructure validation to disposable local images and services or isolated GitHub Actions runners. Use health and production-path HTTP behavior to check runnable images. Preserve the local access and simulation trust boundaries.
- A readiness assessment may reach a no-go for public rollout even if all engineering and local runtime checks pass. Record the launch prerequisites and rollback procedure without initiating deployment.

## Validation commands

- `pnpm verify` with the workspace pins, including unit, API, verifier, build and Chromium regression checks.
- `docker compose --env-file .env.example config --quiet`.
- `docker compose -p <isolated-project> --env-file .env.example build --pull` and `up --no-build --wait`, then inspect both artifact IDs, health and loopback HTTP behavior before project teardown.
- Inspect the browser at mobile and desktop sizes and measure artifacts and representative interaction costs. Validate modified workflows and compare the required application and commit-governance results before and after integration.

## Measurable acceptance criteria

- Each requested readiness surface has findings and traceable evidence. Independent review findings are resolved within scope or documented as launch blockers with a verification path.
- The pinned verifier passes on the reviewed candidate and the regression suites exercise protected behavior. Browser checks distinguish automated evidence and direct assistive-technology coverage.
- Both images build from the reviewed runtime inputs. Verify startup, configured isolation and health, frontend deep links and the API health response in a dedicated disposable Compose project. Record artifact IDs, command results, and limitations.
- Publish a source-controlled readiness decision and explicit remaining gates. No public or paid-resource changes are required for assessment. Verify PR and exact resulting remote main CI when integrating the approved batches.

## Final evidence and remaining risks

Baseline application CI and commit governance are recorded in the [G011 execution plan](networking-simulator.md).

- Independent reviews covered architecture, application and build security, Docker and CI, technical content, and frontend usability and accessibility. Test-first runs reproduced the external font request, low text contrast, missing transcript focus target, invalid-state marking of a modeled merge conflict, and missing invalid-state marking of overlong input. The patched Chromium suite passed.
- Pinned `pnpm verify` exited 0 on Node 22.23.5, pnpm 10.12.4, uv 0.11.8, and Windows Python 3.14.4. The worktree SHA-256 before this evidence update was `4b301829cf0e65bbb92ea286708669a18b7ceeb5cb52a627920f64dc8d133fb4`. Lockfiles, formatting, lint, types, whitespace and production builds passed, along with 167 tests (43 simulation-core, 103 web, 2 API, 16 Chromium, and 3 verifier). An earlier run alongside the Docker and browser measurements timed out on eight Chromium tests. The sequential run at the same fingerprint passed all 16. The Starlette test-client deprecation warning remains.
- Candidate execution evidence is held locally in `test-results/verification.json` and `playwright-report/g012-docker-evidence.json`. The staged-set proposal records the exact Git blob identities and four validated commit messages in `test-results/g012-prestage.json`.

### Original readiness assessment

The table records evidence from the first readiness pass. The [security remediation plan](g012-security-remediation.md) records subsequent integration, exact-image security, browser and recovery checks.

| Surface                             | Evidence and disposition                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Architecture and simulation         | The browser owns lesson state, command dispatch and deterministic event playback. The core type and public-contract checks passed. The API remains independent and health-only. Static review found no shell, subprocess, host filesystem, or network calls in the lesson or core source paths. Browser network guards cover page loading and the networking exercise.                                                                                                                                                                                                                                                                                                                                                                                |
| Technical content and documentation | Independent review compared the lesson examples to the implementation and standards. The updated lessons explain Git fast-forward effects, DevVisual's edit helper, the PID 1 simplification, and the simulated volume precreation rule. The README, product overview and system overview describe the exercises actually shipped. [Git merge](https://git-scm.com/docs/git-merge/2.50.0#_fast_forward_merge), [Linux kill(2)](https://man7.org/linux/man-pages/man2/kill.2.html#NOTES), [Docker volumes](https://docs.docker.com/engine/storage/volumes/#start-a-container-with-a-volume).                                                                                                                                                           |
| Accessibility and responsive UI     | Added keyboard focus and scrolling for command history and separated input errors from modeled failures. Chromium covers merge conflict, valid NXDOMAIN, invalid destination, oversized Git input, reduced motion, and the targeted contrast and contact hit-area criteria. The updated muted text reaches 5.48:1 on the main background and 5.62:1 on the planned card background. Direct screen-reader speech, Safari/WebKit and Firefox remain unverified. These results do not establish WCAG conformance. [WCAG contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [keyboard](https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html), [WAI-ARIA invalid state](https://www.w3.org/TR/wai-aria-1.2/#aria-invalid). |
| Browser performance                 | Cold local Chromium samples at 320, 375, 768, 1024 and 1440 CSS pixels found no document overflow and no cross-origin requests. The landing route transferred 288,623 asset bytes and the lesson route 378,626. Local DOMContentLoaded was 62–127 ms. Two command-to-visible samples through Playwright took 56 and 98 ms. The landing and lazy lesson JavaScript were 89.90 and 24.39 kB when gzip-compressed by the build measurement. The local server did not compress transfers. Public ingress, device/network variability, sustained load and field Web Vitals remain unmeasured.                                                                                                                                                              |
| Container behavior                  | Docker Engine 29.9.3 built both Linux amd64 targets. A disposable Compose project verified that the containers ran the measured image IDs, passed health checks, bound to loopback, ran as UID/GID 10001, used read-only roots, had no host or persistent mounts, dropped all capabilities, and enforced the configured process, CPU and memory limits. The web image served the SPA deep link and browser notices, returned 404 for the API namespace and missing assets, and became healthy with `PORT=4180`. The separate API returned `{"status":"ok"}`. The verification containers and network were removed.                                                                                                                                    |
| CI/CD                               | G011 application CI and commit governance passed on the baseline remote main. The proposed action keeps contents read-only, the pinned checkout and credential persistence disabled. Its job uses an isolated Compose project, loopback ports and teardown to test both images. YAML parsing, Bash syntax, and equivalent local image checks passed. The proposed job awaits its first authorized PR run. No production release workflow or artifact promotion was exercised.                                                                                                                                                                                                                                                                         |
| Security and packaging              | The web build now includes the notices for the locked runtime dependency tree and Vite browser helpers. The installed notice text was compared with the delivered file. Removing externally hosted fonts eliminates a third-party request on initial page load. App manifests, dependency locks and simulation trust boundaries are unchanged. Outstanding advisory and promotion checks prevent a public go decision.                                                                                                                                                                                                                                                                                                                                |

### Original dependency and image evidence

The following findings describe the readiness assessment's original pins and images. Track patched pins, newer exact image scans and residual release blockers in the [security remediation plan](g012-security-remediation.md).

- `pnpm audit --prod --json` exited 1 with 13 advisories (seven high and six moderate) against the locked React Router 7.9.4. The current browser uses Data Mode, and the reviewed routes use fixed destinations without server handlers, loader/action redirects, SSR or RSC. Those facts constrain several advisory paths without resolving the package baseline. Review a compatible 7.x version outside all reported affected ranges before promoting. [React Router advisories](https://github.com/remix-run/react-router/security/advisories).
- The full JavaScript audit exited 1 with 21 advisories (three critical, eight high and ten moderate). The critical findings were in development tooling. The runtime audit had none at critical severity. Triage the advisories for Vitest, tinypool, Playwright and other locked tooling against the CI configuration, then review and verify compatible updates. `uv audit --no-dev --locked --python-version 3.14.3 --python-platform x86_64-unknown-linux-gnu --project apps/api` exited 0 for 20 packages. Its full dependency audit exited 1 for pytest 8.4.2. The two reported IDs refer to the same CVE. These audits do not cover the OS, Python interpreter, package-manager bootstraps, or all newly disclosed issues. [Vitest advisories](https://github.com/vitest-dev/vitest/security/advisories), [pytest advisory](https://github.com/advisories/GHSA-6w46-j5rx-g56g).
- CPython 3.14.3 and uv 0.11.8 are below the versions documented to address the compromised certificate chain. Docker bootstraps uv through pip before the application lock applies, and CI uses uv's default bundled CA path. Require a reviewed patched interpreter and uv/backend combination, plus verified bootstrap input integrity. Review the pinned pnpm installer separately given the maintainer's published advisories. Frozen locks constrain application dependency drift. No compromised artifact or successful application attack was observed. Toolchain and dependency changes need owner authorization. [CPython 3.14.10](https://www.python.org/downloads/release/python-31410/), [uv advisory](https://github.com/astral-sh/uv/security/advisories/GHSA-hq85-5cpj-mr62), [pnpm advisories](https://github.com/pnpm/pnpm/security/advisories).
- The local runtime reported Node `v22.23.5` and Python `3.14.3`. The verified local images were web `sha256:dfd1773270b38aec3c5e68f38198d2dbcf9cce5891340da119b794407d7754af` and API `sha256:4cb4a3b3d217970e22213a08e95da9d94d9ac1c16e629a8de119fbcba2221579`. The build resolved Node base `sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a` and Python base `sha256:5e59aae31ff0e87511226be8e2b94d78c58f05216efda3b07dbbed938ec8583b`. The API build reused cached steps. These are observed local build inputs and artifacts. Repository digest policy, exact-image OS and runtime scanning, SBOM/provenance promotion and registry verification remain open. [Docker image pinning](https://docs.docker.com/build/building/best-practices/#pin-base-image-versions).

### Public rollout decision

**No-go for public release.** The [API disposition](../../engineering/g012-api-vulnerability-disposition.md) records the remaining version and applicability findings. Resolve the findings or obtain explicit owner acceptance for the exact artifacts and target. The target, TLS and ingress policy, API exposure, artifact registry, observability signals and thresholds, responder ownership, and rollout and recovery procedure still need owner approval. Direct screen-reader speech remains unverified.

For an authorized rollout, retain the previous approved immutable web and API digests and configuration before changing traffic. Verify web root, lesson deep links and API health in staging. Compare error and latency signals to the approved thresholds during rollout. If health, routing or those thresholds fail, restore the previous pair and configuration and recheck health and lesson navigation before reopening traffic. The current app has no stored learner data or migrations. The [isolated recovery rehearsal](g012-security-remediation.md#isolated-recovery-rehearsal) verifies the local procedure. Target-specific recovery and monitoring remain open.

No tags, artifact uploads, public deployment, paid infrastructure changes, or real learner execution occurred. The [release runbook](../../engineering/release-runbook.md) describes release acceptance, rollout and recovery.
