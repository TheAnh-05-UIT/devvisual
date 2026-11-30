# G012 security remediation

Status: In Review. Public release remains NO-GO.

## Objective

Remove known build-tool and dependency findings in scope and collect verifiable evidence for the exact Linux amd64 image pair proposed for release.

## Scope and non-goals

Update the reviewed pins, lockfiles, bootstrap paths, and CI settings. Verify dependencies and candidate image archives locally, produce SBOMs, and document rollout and recovery. Public release, tag creation, artifact publication, external provisioning, host learner execution, and new credentials are outside this scope.

## Current repository context

The G012 readiness assessment and reflow fix integrated at `54d5c5da97ace84e7175354c9c605289329a50a1`. The security follow-up integrated at `e8d8e87495f27def9ca3dad67c956b45d1747cbb`, with the same Git tree as the reviewed candidate. The release-gate work starts from that exact green revision. [Readiness PR #11](https://github.com/TheAnh-05-UIT/devvisual/pull/11), [security PR #12](https://github.com/TheAnh-05-UIT/devvisual/pull/12), [main application and container CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46348176649), [main commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46348176657).

## Relevant skills and architecture constraints

Use DevVisual Git, defensive security, infrastructure, production readiness, and container guidance. Keep learner commands inside the browser model. Test only disposable local services on loopback and keep downloaded tools, exact image archives, and unredacted evidence out of source control.

## Implementation milestones

1. Verify patch ranges and official release integrity data for the selected artifacts.
2. Align pins, lockfiles, CI, and bootstrap paths, keeping application behavior unchanged.
3. Run pinned verification and dependency audits. Build the exact candidate and check its health, isolation, SBOM, and image vulnerability inventory.
4. Obtain independent security review and present the reviewed commit batches with findings, evidence and public release gates.
5. Record the 13 Debian dispositions and compare maintained runtime options. Verify the browser matrix and local rollback against the exact artifacts. Keep actual speech verification separate from browser semantics.

## Progress checklist

- [x] Confirm existing advisory results and upstream patch ranges.
- [x] Verify the toolchain and refresh reviewed dependency locks.
- [x] Pass pinned verification and applicable dependency audits.
- [x] Build, run and scan the exact candidate images and record SBOMs.
- [x] Complete independent review of the source and exact archives.
- [x] Obtain owner approval for the exact security batches and verify their integration in CI.
- [x] Complete independent review of the per-CVE dispositions.
- [x] Verify the browser matrix and isolated rollback.
- [ ] Integrate the release-gate documentation and test changes after exact-batch approval.
- [ ] Obtain target-specific approval for any residual risk and record actual screen-reader speech before release.

## Discoveries and blockers

The readiness PR exposed a lesson reflow issue in Ubuntu Chromium. The approved follow-up reproduced it with enlarged text and passed the focused checks. A candidate image scan showed that the upstream web runtime included npm and the API runtime included unused pip. Current Alpine and Debian package metadata identified supported fixes for some OS findings. No public target or deployment approval exists. Direct screen-reader speech remains unverified.

## Decision log

- Protect the pnpm bootstrap using a Corepack SHA-512 pin and retain reviewed install restrictions. Keep the current supported Node security release unless candidate evidence identifies an applicable update.
- Preserve the current React and Vite major versions. Select patched package ranges using maintainer advisories and compare the resulting full lock audit.
- Copy uv from its upstream digest-pinned image. Use the patched CPython version in both API image stages and the exact managed development and CI pin.
- Bind scan and SBOM results to immutable local archive digests and the platform-specific OCI configuration, and audit the browser lock separately because bundled JavaScript can omit installed package metadata.
- Keep npm, Corepack and Yarn outside the final web stage. Remove unused pip and ensurepip from the API's runtime filesystem. Debian package findings and the presence of package files in lower upstream layers are separate concerns from runtime reachability.

## Validation commands

- `pnpm verify`, `pnpm audit --prod`, `pnpm audit`, and locked `uv audit` with and without development packages.
- `docker compose --env-file .env.example config --quiet`, fresh isolated builds and runtime smoke, and `docker image save --platform linux/amd64` for each exact image.
- Trivy vulnerability JSON and CycloneDX generation against each saved image, with recorded database information and artifact checksums.
- `pnpm exec playwright install firefox webkit`, then the complete browser suite in matrix mode. Use the candidate images with the generated loopback-only Compose configurations and verify the exact image identity before each stage.

## Measurable acceptance criteria

- Patched supported pins and their bootstrap paths agree across local, CI, and image builds. Provenance and integrity claims distinguish checked signatures from published metadata.
- Pinned verification passes. Dependency and exact-image findings are fixed or recorded with reachability, owner and remediation path.
- Both image targets pass localhost runtime checks and have identity-matched SBOMs and scan results. The documented rollout decision reflects any remaining blockers.
- Independent review verifies the candidate and remediation boundaries. Git history and remote actions follow exact batch approval.

## Final evidence and remaining risks

The initial registry audit returned 13 runtime and 21 full JavaScript findings. The Python runtime audit passed and the full Python audit flagged two identifiers for the same pytest CVE. On the patched locks, both JavaScript audits reported zero vulnerabilities. Locked Linux amd64 Python audits found no advisories across 20 production or 30 full packages.

`pnpm verify` passed using Node 22.23.5, pnpm 11.29.0, uv 0.13.10 and CPython 3.14.10. Verification fingerprint `249718634537aa98216e0856092b5add5660cfae30870ec30f013e2c99802316` recorded 43 simulation-core, 103 web, 2 API, 16 Chromium and 4 verifier tests. Formatting, lint, types, lock and whitespace checks, and both production builds passed. It predates the runtime-only Node license addition and final documentation. Those changes were checked through the affected image and documentation checks. An earlier run reached the end of the same checks and reported FAIL because the worktree changed during it. The Starlette test-client deprecation warning remains.

The Windows Node executable matched the release SHA-256, and its checksum manifest passed OpenPGP verification against the official Node.js release keyring. Fresh Corepack verified the published SHA-512 pnpm pin. pnpm and eight targeted npm releases matched their lockfile integrities and passed npm registry ECDSA signature verification. The Windows uv archive matched the upstream SHA-256. Cosign verified the uv OCI provenance signature and its subject digest against the expected Astral release workflow identity. uv installed CPython 3.14.10 with its bundled release checksum. The CI uv action checks the supplied SHA-256 on download and trusts a matching tool-cache hit. An already installed and separately invoked pnpm reports its version to the verifier. Release verification uses the reviewed Corepack path.

The first exact image pair included 10 high web records for npm's vendored packages and 59 high API records from Debian and pip's vendored packages. The final local pair uses a minimal Alpine runtime with the exact Node binary, patched Alpine packages, and a Debian runtime with the supported Zstandard and shadow fixes. pip and ensurepip are absent from the API runtime filesystem. Files from upstream layers remain in its image archive. A transient Docker I/O error interrupted the first revised build. Both targets then built successfully in sequence using the same inputs.

### Exact candidate images

The OCI manifest and configuration digests below identify the exact local `linux/amd64` images exported, scanned and recorded in the CycloneDX SBOMs. No candidate was pushed to a registry or deployed.

| Evidence                  | Web                                                                | API                                                                |
| ------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------ |
| OCI manifest SHA-256      | `2cb9feaa81cf8f634094ed9bc22b7300c12cc7c22315fdd2f83504b2410f4a91` | `c00ba2c086f49dfb6a1705e7984571f57cd1380fb76a4943d4d8fb5a323245b7` |
| OCI configuration SHA-256 | `1a185bd5919a53df9032cd785fe90b77b14d90a7363d280b826fa85ab5d52165` | `9a3b397ede2418c4665e3e075b1b382997179ca1078a2e2a9d7e1d968bf747db` |
| Archive SHA-256           | `6a29c5124ac00d4983e8123e4ae41b1fb4824b0dc88b28dc2027ba7cb9ff63ed` | `7058d13175210b2af61f75abdcd6cbc5c45f689c51d3fc3ca887892a1b32d822` |
| CycloneDX SHA-256         | `639be44417e13c6f3ccdda00eeb29553afbf8f6ce9ac336f45428996a0063ce6` | `988a0cb86c616996850a368c3eb73cfff76d8bd365a51d500aaa7d98fd245337` |
| Scan JSON SHA-256         | `f22b55b7c03ed91a9221df60c84596dfae3465a3f565c1f1692705494b245be7` | `36deed9e5e04f9feed53dc82ada9c66b7dd2490f65ffc30e803e86131748e7ba` |
| Trivy records             | 0                                                                  | 0 critical, 53 high, 79 medium, 81 low, 13 unknown                 |

Offline Trivy 0.76.2 used the database updated at `2026-11-30T01:09:37Z`, SHA-256 `851f563b61bc395e49b9a478ce02f919acdb193f8d9c4397f77b764ccb7c545d`. The downloaded scanner matched the published checksum and signature. The local archives, raw reports and SBOMs are kept in ignored verification storage. The web SBOM lists 19 components and the API SBOM lists 109. The web scan covers managed Alpine packages. Separately, the Node binary is pinned by source image digest and was observed at `v22.23.5`, SHA-256 `2c1b08c4132e2bbba6ea77b14eb8c6c0298f64cf7e78b6fddd1b84fc5dc8f270`. The browser JavaScript was checked through the locked dependency audit.

Independent review verified each Linux platform manifest, OCI configuration, archived layer and identity in its scan and SBOM. Review found that the first minimal web image omitted the Node license. The web image was rebuilt with the complete upstream license, independently verified byte-for-byte, and rescanned. API archive evidence remained valid for the same image identity. The commit-governance suite passed all four tests locally. The exact security tree passed the required application, container and commit checks before and after rebase merge.

The exact final pair passed isolated Compose startup, `healthy` checks and loopback HTTP probes. The web root and lesson deep link served the same application, the notices were unchanged in transit, and the reserved API namespace and missing asset returned 404. The API returned `{"status":"ok"}`. Both containers ran as UID/GID `10001:10001` with read-only root filesystems, all capabilities dropped, no host or persistent mounts, and the configured memory, CPU and PID limits. The web runtime shipped the Node license and excluded package-manager commands, and the API runtime excluded pip and ensurepip. Verification removed the disposable runtime project. The local build index identities were web `eb20b59694b13812c9ccf28c3744c0b3b818dadd241d838b6331e9426fa43bb3` and API `355f8e55b66ee63c621059a6ae7a6dfe529fbd75da8b092716f81d6894f28aca`. Archive export rewrites the indexes and preserves the exact platform manifests above.

### Remaining release gates

- The [API disposition report](../../engineering/g012-api-vulnerability-disposition.md) maps all 53 high records to 13 CVEs. It records authoritative fix status, exact runtime inventory, applicability, alternatives and residual risk. The recommended baseline remains digest-pinned Debian stable. Findings remain visible and release still requires supported fixes or an explicit target-specific disposition approved by the owner.
- Direct screen-reader speech remains outstanding. The local Windows environment has Narrator and no running Narrator or NVDA instance. The test process shares session 1 with Explorer and no disposable desktop tool was available. Narrator's supported live Speech Recap uses that active desktop, so the environment could not isolate transcripts to the test session. Computed accessibility evidence is recorded separately.
- The deployment target, artifact promotion, ingress and operational monitoring require explicit release approval. The [release runbook](../../engineering/release-runbook.md) specifies those checks and rollback criteria. Public rollout remains NO-GO.

### Browser and accessibility verification

- The locked browser matrix covers representative learning paths, keyboard operation, deterministic replay, reduced motion, and responsive reflow. The initial Windows matrix against the exact candidate returned 16/16 Chromium, 16/16 Firefox and 12/16 WebKit. Three WebKit failures traced to Windows WebKit skipping anchors during sequential Tab navigation. A diagnostic tested Tab and Alt+Tab after the app rendered and observed the same behavior for both keys. The fourth failure traced to entering a command before a client-side navigation's existing heading-focus update settled. The Git E2E now waits for that heading, and the input-length and route assertions remain in place.
- Chromium and Firefox passed 16/16 on Windows. WebKit passed 16/16 with one worker on Ubuntu 24.04, including the original Tab assertions. The Firefox rerun used the final matrix configuration against the candidate's web image. The Linux WebKit fixture served the exact static files and server copied from the same web image in an offline test container. It used Playwright 1.65.1 and its locked WebKit 27.2 binary in the disposable browser cache. A two-worker Linux run recorded 15 passes and one browser-process crash. The serial run completed with no skips or retries. The production image contents and existing required CI jobs are unchanged by these test-only changes.
- Chromium 159.0.8154.6, Firefox 159.0, and Windows WebKit 27.2 each passed a separate accessibility-tree check on the exact staged candidate. It checked the labelled command input, timeline status text in the accessibility snapshot, keyboard playback, no horizontal overflow at 320 CSS pixels, reduced motion, and no external requests during the exercise. This establishes browser semantics and interaction, without speech evidence or a claim about branded Safari on macOS or iOS.
- Local structured evidence is in `playwright-report/g012-tools/g012-gates-firefox.json`, `playwright-report/g012-tools/webkit-noble-1796011399427/browser-matrix.json`, and `playwright-report/g012-tools/devvisual-g012-rehearsal-1796010620764/browser-matrix.json`.

### Isolated recovery rehearsal

The exact candidate pair above and the previous reviewed local fixture ran sequentially under one disposable Compose project with fixed loopback bindings. The previous fixture's Linux platform manifests were web `sha256:4d706aa0a8dff646c64d72de3aa718037cd9b0aa4c0ecd0ec5aa76c5c0c548c4` and API `sha256:49203060d367006d4932baddcb4dc5c971e71eb7468375885e74775a24b16da3`. The fixture was built during the readiness assessment and has no production approval.

The run verified both running image identities, healthy containers, loopback-only listeners, UID/GID, read-only roots, dropped capabilities, privilege flags, CPU, memory and PID limits, tmpfs and absent persistent mounts. It also verified HTTP 200 at the web root and lesson deep link, HTTP 404 on the reserved API path and missing asset, static notices, the API health response, and interactive keyboard playback. Candidate startup to a verified lesson took 7.978 seconds. From initiating rollback to the previous pair through verified health and lesson interaction took 7.859 seconds. First-release withdrawal took 1.267 seconds and both listeners refused connections afterward. The exercise used a scripted operator rollback on local infrastructure. There was no production traffic or recovery target to measure. The local log is `playwright-report/g012-tools/devvisual-g012-rehearsal-1796010620764/rehearsal.json`.
