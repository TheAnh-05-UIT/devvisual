# ADR 0004: Bounded simulation command runtime

- Status: Accepted for G003 by the workspace owner
- Review owner: DevVisual maintainers

## Context

[ADR 0003](0003-simulation-first.md) established explicit state and ordered event contracts. Planned tool domains share a command syntax boundary and a need for consistent dispatch, resource limits, and repeatable execution. Tool-specific options and tool behavior belong to each domain.

## Decision

Add a framework-independent tokenizer, an immutable registry of explicitly registered handlers, and an execution function with caller-supplied context. Return an additive command result and have the runtime validate and publish ordered event facts. Replay from the same initial snapshot, command history, registry and contexts. See the [approved engine architecture](../architecture/simulation-engine.md) for the grammar and limits.

## Alternatives

Per-domain tokenizers keep syntax ownership local but duplicate checks for input limits and malformed text. Shell emulation would expand the grammar and the trust boundary beyond the learning scenarios. Event sourcing would require every domain to supply reconstructive events and a replay store. The selected design centralizes syntax and dispatch while each domain retains its state and behavior.

## Consequences

Existing standalone simulators continue to use `ExecutionResult` and `Simulator`. Adopters opt into the command runtime through the package root and supply stable execution identity, time, and immutable snapshots. No data conversion or migration is needed. Domain authors must bound synchronous computation and represent any partial effects explicitly. Published payloads are copied and validated within the event byte budget. The test-only counter exercises the rollout boundary through public imports.
