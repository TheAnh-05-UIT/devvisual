---
name: devvisual-infrastructure-review
description: Review DevVisual Linux, networking, container, and release-pipeline changes against the target environment.
---

# DevVisual infrastructure review

1. Identify target runtime versions, process identity, filesystems and mounts, service lifecycle, and network protocols. Check maintainer docs or standards for behavior that depends on those versions.
2. Trace expected traffic from DNS resolution through TLS termination and the HTTP or WebSocket service. Review proxy timeouts, trusted forwarding headers, resource budgets, readiness, graceful termination, and exposure across Compose or orchestration networks.
3. Check GitHub Actions job permissions, untrusted input handling, pinned action revisions, event and environment boundaries, locked inputs, and artifact provenance. Review Terraform plans and Kubernetes permission changes when those components exist.
4. Verify what can be checked through read-only inspection or isolated fixtures. Record scoped logging, metrics, backup, rollback and incident procedures relevant to the change. Report which checks need an authorized environment.
