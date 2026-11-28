# ADR 0003: Simulation-first learning architecture

- Status: Accepted for initial foundation
- Date: 2026-11-28

## Context

DevVisual teaches internal tool behavior while planned real execution has a substantially different privilege and isolation boundary. Learners need reproducible interactions and verifiable explanations.

## Decision

Model learning behavior through deterministic simulators and structured, ordered domain events. Keep core contracts independent of presentation, infrastructure, backend and host execution. UI consumes results and exposes event timelines without owning tool semantics.

## Alternatives considered

- Direct host command execution would expose learners and the host to behavior beyond the bounded educational scenario.
- Embedding simulator state changes in React couples domain semantics to rendering and impedes deterministic tests and replay.
- A generalized engine before a selected tool and scenario adds speculative surface.

## Consequences

The present package contains types only. It does not execute simulated or host commands. Tool behavior must be researched and tested in a dedicated simulator phase. Any real-execution environment requires a separate threat model, architecture decision, approval, and isolated runtime design.

## G002 contract clarification

Return explicit next state on success and failure. A simulator owns the tool-specific rules and treats the input snapshot as immutable. Keep event payloads within JSON values so a consumer can record and replay them without depending on tool state or runtime objects. Explicit next state avoids implicit mutation. A narrow JSON payload avoids downstream serializers without introducing a generalized engine or transport.

## Review

Review owner: DevVisual maintainers. Revisit only with evidence from the first bounded simulator.
