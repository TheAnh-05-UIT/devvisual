---
name: devvisual-simulator-development
description: Design, implement, or test deterministic DevVisual command simulators and their state and event contracts.
---

# DevVisual simulator development

1. Establish the real tool version, supported commands and options, and observable behavior from official documentation. Record the initial state, valid transitions, failures, and intentional simplifications before changing the model.
2. Reproduce the behavior with a small regression test. Model command parsing and validation separately from state transitions. Pass clocks, IDs, and ordering inputs explicitly.
3. Return the next state and an ordered list of structured domain events that consumers can replay without parsing terminal output. Distinguish invalid input, unsupported behavior, and modeled tool errors. Model partial effects only when supported by the real tool.
4. Verify successful and failed transitions, ordering, repeated commands, and replay through the public command entry point. Document the tool version, supported surface, and behavior differences.

Use repository-owned fixtures and pure transitions. Interpret simulated commands as input data and keep framework, rendering, and process execution outside the simulation core.
