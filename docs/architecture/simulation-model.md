# Simulation model

Simulation-core defines the command boundary, explicit state return, and ordered event envelope. A simulator reads an explicit command and input state and returns a succeeded or failed result with the state to use for the next command. The contract contains no clock, random identifier generator, UI framework, browser API, API client, database or execution process.

## State ownership

The caller owns the input snapshot. Each simulator defines its deeply readonly state model and does not mutate the input or an earlier published snapshot. A result may reuse the input snapshot for a command with no state change. For a failed command, it returns the state after any effects the modeled tool permits before failure. Otherwise, it preserves the original tool state.

## Event envelope

`SimulationEvent` has a stable identifier, dot-separated lowercase type, sequence number, ISO 8601 event time, and readonly JSON payload. Producers derive metadata from explicit inputs and simulation state. They emit strictly increasing sequence numbers within a run and retain valid preceding events on failure. The consumer uses event order, not a sort by timestamp.

Payloads accept nested objects, arrays, strings, finite numbers, booleans, and null. The type excludes values such as functions and bigint. Producers still own runtime constraints that TypeScript cannot enforce, including finite numbers, acyclic payloads, legal timestamps, and sequence ordering. The result's tool state remains separately typed. Event serialization does not require all tool states to use the same wire format.

## Command runtime

The command runtime extends these standalone contracts with bounded parsing, typed registration, explicit execution context, and validated events. Each execution numbers its events from one. Consumers preserve command order across executions. See [simulation engine architecture](simulation-engine.md) for the runtime API, limits, and replay rules. The first bounded Git scenario will define its own command semantics and state model.
