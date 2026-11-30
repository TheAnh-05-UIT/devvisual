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

## V2 — Structured technical learning

The next product phase makes the course journey the primary path for beginners and keeps standalone labs available for practice. G012 release review stays independent. Public rollout remains NO-GO. [Release gates](../plans/active/g012-security-remediation.md).

| Milestone                                   | Direction                                                                                          |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| G013 — Product UX and Learning Architecture | Audit the existing experience and define the shared design, routes, curriculum and sequence.       |
| G014 — Application UI Redesign              | Add a compact home, catalog and course shell with honest availability and light and dark surfaces. |
| G015 — Interactive Learning Experience      | Add objectives, hints and guided tasks around the existing, responsive simulation workspace.       |
| G016 — Docker Learning Path                 | Deliver the first complete theory, practice and knowledge-check journey.                           |
| G017 — Linux Learning Path                  | Connect paths, files, permissions and processes to guided work.                                    |
| G018 — Git Learning Path                    | Explain working state, commits, branches and conflicts before using the Git model.                 |
| G019 — Networking Learning Path             | Build the learner's mental model for the DNS-to-HTTP path and failure diagnosis.                   |
| G020 — Advanced Visualizations              | Add deeper interactive explanations where they improve understanding.                              |
| G021 — Learning Progress and Assessment     | Resume and assess work in the local browser with a clear reset.                                    |
| G022 — Product Quality and Release Review   | Verify the finished experience and document the separate public release decision.                  |

The [V2 design](learning-experience-v2.md), [Docker curriculum](docker-curriculum.md) and [goal register](../../GOALS.md) hold the proposed detail, acceptance criteria and status. Kubernetes, CI/CD, Observability, Infrastructure as Code, a dedicated HTTP/TLS path and Cloud Computing remain future areas. Server persistence and authentication require separate product, privacy and data review. Real execution requires a separate threat model and approval.
