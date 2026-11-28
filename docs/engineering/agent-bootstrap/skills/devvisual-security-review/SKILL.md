---
name: devvisual-security-review
description: Review DevVisual application, pipeline, and isolation controls for defensive security and threat modeling.
---

# DevVisual security review

1. Map entry points, trust boundaries, identities, data owners, external services, and privileged operations. State what must hold across each boundary, including tenant authorization and separation from the host.
2. Review schema limits, authentication and authorization order, parameterization, secret handling, dependency and CI provenance, telemetry redaction, effective runtime privileges, egress, and cleanup. Use OWASP and maintainer guidance relevant to the affected control.
3. For each issue, cite the affected configuration or code, the reachable path, conditions, impact, and remediation. Distinguish observed evidence from hypotheses and use defensive tests to confirm controls.
4. Report severity, affected surface, and remaining evidence gaps. Use read-only review or authorized isolated fixtures and keep credentials and private data out of outputs.
