# ADR 0006 — Draw every tool from one scene contract

Status: accepted. Extends [ADR 0003](0003-simulation-first.md) and [ADR 0005](0005-curriculum-and-lab-boundary.md).

## Context

The workspace showed state as text and tables. One file of more than 1,000 lines held the flow of every tool, so each new tool had to change it. Learners also try inputs that nobody scripted, so a prepared animation would soon show something false.

## Decision

- Each folder in `apps/web/src/tools` exports a tool module from `index.ts`. `tool-registry.ts` collects the modules at build time. The frame never names a tool.
- A lab turns one step (state, previous state, event, command result) into a `Scene`: nodes, edges, flows and a sentence that explains the step. The function is pure.
- `SceneDiagram` draws any scene. Nodes are HTML buttons over one SVG layer. Three layouts cover the current tools: `lanes`, `tree` and `bus`. `scene-layout.ts` computes positions without React.
- A packet follows the edges between the nodes of its flow. If an edge is missing, the packet stops halfway. The drawing cannot show a connection that the state does not have.
- The same scene produces the text equivalent of the diagram.
- With reduced motion, playback jumps to the newest step and packets appear at their destination.

## Alternatives

- React Flow or Cytoscape: panning, zooming and editing are not needed. We would still write the layouts and the accessible names, and add a large dependency.
- Canvas or WebGL: needs a second, hidden interface for keyboard and screen reader users.
- One animation per lesson: breaks as soon as a learner leaves the script.

## Consequences

Adding a tool means adding a folder. A tool with a new shape of diagram needs a new layout in `scene-layout.ts`. Diagrams of up to about 40 nodes stay readable. Larger ones need grouping, which does not exist yet.
