# Execution plans

Execution plans make repository work resumable and verifiable. The active plan directory is `docs/plans/active/`. Put durable completed plans under `docs/plans/completed/` when moving them is appropriate. Keep product milestones in [GOALS.md](GOALS.md) and strategic direction in the [product roadmap](docs/product/roadmap.md). Do not copy those catalogs into execution plans.

## Plan lifecycle

1. Identify the goal ID and acceptance criteria in `GOALS.md`. Choose an executable scope that fits the requested work.
2. Before implementation, create or update a plan with every section in the required structure below. Describe actual repository context, relevant skills, architecture constraints, measurable acceptance criteria, safe validation and known dependencies.
3. Set the goal status and plan state to Ready when prerequisites are met. Set In Progress when changes begin. For external prerequisites, record Blocked with the exact user or environment action required. Set In Review only when implementation is complete and evidence is ready for review.
4. Maintain progress, discoveries, decisions, blockers and validation evidence in the plan as work proceeds. Update the file before handing work to another session or ending an interrupted turn. Do not mark a checklist complete without recorded evidence.
5. Complete a plan only when all measurable acceptance criteria have evidence. Record unresolved risks, limitations and deferred items. Update the goal status and provide a concise result that references the evidence.

A plan describes one coherent outcome, bounded files or interfaces, and the decisions needed to execute it. Keep non-goals explicit. Avoid turning roadmap items into implementation details before they are in scope.

## Required plan structure

Each executable plan must provide all of these sections. When a section has no current content, record the observed reason, not an empty heading.

1. **Objective**
2. **Scope and non-goals**
3. **Current repository context**
4. **Relevant skills and architecture constraints**
5. **Implementation milestones**
6. **Progress checklist**
7. **Discoveries and blockers**
8. **Decision log**
9. **Validation commands**
10. **Measurable acceptance criteria**
11. **Final evidence and remaining risks**

Plans use stable links and plain Markdown. Prefer explicit paths, commands, owners and measurable conditions. Distinguish planned commands from commands actually run, and attach observed results to the command. Keep potentially sensitive output redacted.

## Continuity across sessions and compaction

On a resumed task, read root and scoped `AGENTS.md`, the goal row, this policy and the active plan before acting. Treat the plan as a durable checkpoint. Verify recorded claims against current repository state, carry forward completed evidence, and update the checklist and decision log before new work. A plan should let another contributor understand what remains without relying on conversation history or native Codex session state.

Plans track work, not permission. They do not authorize destructive operations, production changes, external provisioning, or other actions requiring explicit approval. Repository security policy, user instructions and runtime permissions remain authoritative.

## Native Codex `/goal`

The native Codex `/goal` feature tracks a session-level objective in Codex. `GOALS.md` and these execution plans are repository-owned, reviewable, version-controlled records. Native goal state may not be available to another session, and repository documents do not synchronize automatically with it. If a native goal is active, keep its objective and status aligned manually with the repository goal and active plan. The repository plan remains the source of actionable scope, progress and evidence.
