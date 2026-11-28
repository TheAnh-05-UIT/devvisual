# Agent development workflow

| Stage              | Required outcome                                                                                                                                                                                                                            |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Understand         | Establish scope, user outcomes, acceptance criteria and unresolved decisions.                                                                                                                                                               |
| Inspect            | Read Git status, the affected code and normal entry points, relevant root and scoped instructions, and the applicable [skill routes](skill-routing.md).                                                                                     |
| Plan               | Identify the smallest coherent change and expected evidence. Review dependency directions, compatibility and security implications. Record an ADR for significant architecture decisions and obtain explicit approval for major deviations. |
| Implement and test | Start new logic or a bug fix with an expected-failure test for the behavior. Implement a scoped change and verify supported inputs, failure paths and historic data when relevant. Keep changes in authorized paths.                        |
| Verify             | Run the applicable quality gates for the change. Read their output and exit codes. Review the resulting diff, including generated files, and inspect Git status.                                                                            |
| Document           | Update contracts, sources, limitations, rollout and recovery guidance when the change affects them.                                                                                                                                         |
| Report             | State what changed, checks actually run and their results, missing evidence, assumptions, and remaining risk.                                                                                                                               |

Use the [repository quality checks](../../README.md#quality-checks). Choose gates by affected entry points and risk. Preserve unrelated changes.

Explicit human approval is required before destructive changes, remote changes, external deployment or provisioning, and major architecture deviations. A task description, a skill, or successful checks alone do not create approval. Database destruction remains prohibited. See [execution policy](execution-permissions.md) for enforcement boundaries.
