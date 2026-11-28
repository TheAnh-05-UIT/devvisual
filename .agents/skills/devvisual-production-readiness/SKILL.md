---
name: devvisual-production-readiness
description: Review DevVisual release evidence, deployment reproducibility, observability, rollback, and recovery.
---

# DevVisual production readiness

1. Identify the exact revision and artifact, dependency inputs, target environment, and configuration requirements. Read useful build, check, and security results for that revision.
2. Verify immutable artifact promotion, health checks, secret handling, access and network boundaries, and migration compatibility. Confirm monitoring signals, alerts, and responsible owners for expected failure modes.
3. Check rollout, rollback and restore evidence, including data compatibility, migration ordering, recovery objectives, and a known-good revision. Mark evidence gaps explicitly.
4. Summarize the release decision, blockers, assumptions, and residual risk. A passing build, static review, or local check supports only the portion it verified. Obtain explicit authorization for production actions.
