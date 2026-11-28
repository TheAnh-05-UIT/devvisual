---
name: devvisual-visualization-development
description: Design or review DevVisual graphs, diagrams, and replay controls driven by simulation events.
---

# DevVisual visualization development

1. Map event types and payload fields to visual changes. Derive a render view model from a known initial state and ordered events. Leave domain decisions in the simulator.
2. Derive pause, step, seek, replay, and speed from the playback cursor. Keep animation time local to the renderer. Verify that replay and seeking produce the same visible state at the same cursor.
3. Expose controls and essential state through keyboard-accessible UI and text equivalents for graph or terminal output. Preserve focus across updates. Provide a reduced-motion mode with equivalent meaning and controls.
4. Test event sequences, interaction states, keyboard navigation, reduced motion, responsive layout, and cleanup after rapid seeks or unmounts. Profile dense visualizations using representative event streams.
