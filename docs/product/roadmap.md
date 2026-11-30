# Product roadmap

This roadmap distinguishes an implemented engineering foundation from product work that remains planned.

## Foundation implemented in Phase 0B

- A responsive Vietnamese application shell and landing page.
- Explicit in-development and planned status on learning-area cards.
- A same-origin browser path for the versioned API health endpoint.
- Minimal TypeScript simulation contracts independent of React and browser APIs.
- Local format, lint, type, unit, API and end-to-end checks.

## Integrated learning foundation

- G003 provides a deterministic command runtime with typed state transitions and ordered events.
- G004 provides a Vietnamese lesson workspace with command input, explanations, state visualization, and playback. Direct screen-reader speech verification is still outstanding.
- G005–G011 delivered bounded Linux, Git, Docker and networking lessons in that workspace.

## Approved sequence

1. **G005 — Linux Filesystem Simulator.** Deliver the first technically reviewed learning path for virtual files, directories, and paths.
2. **G006 — Linux Permissions and Processes.** Extend the Linux learning path with permission and process models.
3. **G007 — Git Simulator.** Teach the working tree, index, and commits using a bounded command set.
4. **G008 — Git Branching and Merging.** Visualize branches, merge outcomes, and conflicts.
5. **G009 — Docker Simulator.** Teach images and the container lifecycle using simulated state.
6. **G010 — Container Networking and Storage.** Extend the container model with networking and storage.
7. **G011 — Networking Simulator.** Visualize protocol behavior in bounded scenarios.
8. **G012 — Production Release Readiness.** Verify the candidate and document the conditions for a separately approved public rollout.

Evaluate persistence, authentication, and progress after requirements and a data and privacy review establish a need. Any real-execution environment requires a separate threat model and approval.
