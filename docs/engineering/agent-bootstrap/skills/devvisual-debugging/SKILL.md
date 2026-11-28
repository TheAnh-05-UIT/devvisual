---
name: devvisual-debugging
description: Reproduce and diagnose DevVisual regressions across simulator, playback, browser, API, and persistence boundaries.
---

# DevVisual debugging

1. Capture a minimal failing case with the tool version, initial state, inputs, and expected result. Preserve user changes and use synthetic, redacted fixtures.
2. Trace the first divergence through parser, transition, events, view model, or transport and persistence. Record the smallest relevant observation at each boundary. Use the public entry point where the failure first becomes observable.
3. Change one causal variable at a time. For timing failures, control clocks or wait for an observable condition. Compare expected and actual payloads without recording credentials or private data.
4. Add a regression assertion that fails for the demonstrated cause. Run the focused check, then the affected quality gates. Report the exact evidence and competing explanations that remain open.
