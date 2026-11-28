# Future skill specification for `devvisual-sandbox-engineering`

**P2.** This specification belongs to the future real-execution subsystem. Activation requires an approved architecture decision and a reviewed threat model for the subsystem.

- **Threat model.** Map browser, control plane, worker, storage, telemetry, and network boundaries. Identify tenant data, credentials, trusted images, and control-plane privileges. State security invariants and assign ownership for residual risks.
- **Runtime isolation.** Document the isolation primitive and why it fits the attacker model. Define workload identity, filesystem access, tenant separation, network deny-by-default policy, and removal of host sockets and credentials. Keep simulation and real execution independently addressable.
- **Session lifecycle.** Define authenticated creation and attachment, expiring session handles, reconnect, terminal state, and expiry. Set per-session and per-tenant limits for runtime, CPU, memory, processes, storage, concurrent sessions, and output. Cap traffic and handle backpressure.
- **Events and cleanup.** Treat command output as untrusted. Redact collection, meter work, and enforce retention. Validate cleanup on disconnect, timeout, crash, partial provisioning, and restart. Reconcile orphaned allocations and ensure disposal can be retried safely.
- **Abuse and assurance.** Require admission control, tenant-bound authorization, audit trails and reviewable incident response. Test isolation, quotas, egress, cleanup and authorization with defensive configuration checks and repository-owned fixtures before any public exposure.
