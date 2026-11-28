---
name: devvisual-architecture-review
description: Review DevVisual module boundaries, dependency direction, domain contracts, and significant design decisions.
---

# DevVisual architecture review

1. Trace the affected entry points, data ownership, dependency edges, and domain events. Use import graphs or code references to identify cycles and boundary violations.
2. Test the design against deterministic simulation, versioned public behavior, and isolation between simulation and real execution. Compare concrete alternatives against known requirements and failure modes.
3. Review capacity assumptions, consistency, retries, backpressure, and maintenance costs where they affect the decision. Prefer the simplest design meeting current requirements.
4. For a significant change, require an ADR with context, alternatives, decision, consequences, rollout or migration effects, and review owner. Record evidence, open risks, and verification for each material finding.
