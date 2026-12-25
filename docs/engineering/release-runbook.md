# DevVisual release runbook

Public rollout is **NO-GO**. Use this runbook to prepare a release and collect evidence in an authorized isolated environment. The owner must approve the exact artifact pair, deployment target, and rollout before any publication or production change.

## Prerequisites

- Assign a release operator and incident responder. Record the approved environment, maintenance window, alert destination, access path, and rollback decision owner in the release record.
- Approve the TLS endpoint, routing rules, certificate ownership, and registry access. Keep the API private unless its exposure is explicitly reviewed. Preserve non-root execution, read-only root filesystems, dropped capabilities, and resource and network limits. Keep learner commands in the simulator.
- Record the reviewed source revision, required CI runs, build inputs, and immutable `linux/amd64` web and API manifest digests as one release unit. Attach the matching configuration digests, SBOMs, archive hashes, scanner database information, and disposition of findings. Revalidate the exact manifest if copying to a registry changes its identity. A rebuild is a new candidate and requires its own evidence.
- Check the pinned verification result, application CI, container smoke, and commit governance for the integrated revision. Require review of unresolved vulnerability findings and the intended target's threat model. Test the supported browser matrix and direct screen-reader speech in the approved release process.
- Retain the previous approved image pair and configuration by digest. Confirm the previous pair can start and pass smoke checks. For a first deployment with no prior release, keep traffic disabled until checks pass, and withdraw the candidate if release acceptance fails.

### Browser and speech evidence

The release browser suite uses the locked Playwright Chromium, Firefox and WebKit builds. Install the three browsers with `pnpm exec playwright install chromium firefox webkit`. On the supported Linux runner, include `--with-deps` when browser system libraries need installation. Build with `pnpm build`, then run `DEVVISUAL_PLAYWRIGHT_MATRIX=1 pnpm exec playwright test` on Linux, or set `$env:DEVVISUAL_PLAYWRIGHT_MATRIX = '1'` before the same test command in PowerShell. Run `--project=webkit` on a supported environment for link tab navigation if the local WebKit port skips links. The standard verifier continues to use Chromium unless matrix mode is selected explicitly.

For actual speech evidence, use an isolated interactive desktop running a supported screen reader and real browser. Verify announcements for skip navigation, the lesson heading, the labelled input, an invalid command, and timeline step changes. Record the reader, browser, language, artifact digest and observed utterances from the test session only. Windows Narrator Speech Recap records live utterances. Playwright accessibility snapshots cover computed roles, names and content, and speech needs separate evidence. [Playwright browser coverage](https://playwright.dev/docs/browsers), [Narrator Speech Recap](https://support.microsoft.com/en-us/accessibility/windows/narrator/chapter-2-narrator-basics).

## Staging and promotion

1. Run the candidate pair by digest with the reviewed configuration in an isolated staging environment. Verify the image identities and runtime restrictions from the running containers. Record actual digest and configuration evidence before changing traffic.
2. Require healthy containers, HTTP 200 for `/` and `/workspace/network-request` on the web service, and a JSON `status` of `ok` at the API `/api/v1/health` from the approved internal network. Load and interact with a representative lesson. Require HTTP 200 at `/api/v1/health/ready`, then create a shared link and open it. Confirm the static notices are served and the web service returns 404 for a missing asset.
3. Record baselines for web and API availability, 5xx responses and request latency, container health and restarts, resource pressure, and TLS validity. Agree on alert thresholds, sampling window, permitted errors, and rollback triggers with the operator before enabling traffic. The current repository provides health checks. It does not provision monitoring or alert delivery.
4. After separate owner approval, promote the same pair in the approved target. Add traffic according to the approved progression, check staging probes from the relevant network boundary, and observe the agreed window after each increase. Stop promotion if a probe fails, a health check fails, or a monitored signal crosses its rollback threshold.

## Rollback

1. Stop further rollout. Route traffic to the previous approved pair, or withdraw the candidate for the first release. Restore the prior reviewed configuration and verify the running manifest and configuration identities. Shared scenarios live in PostgreSQL. Migration 0001 only adds tables, so the previous web and API versions keep working with it. Never undo a migration to roll back.
2. Recheck both services, the lesson deep link and a simulated interaction. Confirm errors, latency and health return to the previous baseline before reopening traffic. Escalate if the approved recovery window cannot be met.
3. Preserve the failing and restored digests, probe results, times and decision in the release record. Rehearse this recovery in staging before public launch. Record the elapsed recovery time and results when the rehearsal occurs.
