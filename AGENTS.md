# DevVisual engineering instructions

DevVisual is a production educational platform maintained for public users and continuous development. Build product-quality software and learning content for developers and systems learners.

## Engineering standards

- Use secure defaults, strong types, accessible interfaces, reproducible builds, and clear documentation. Deliver the smallest coherent change with meaningful tests. Add dependencies only with explicit authorization and a demonstrated need.
- Keep a modular monorepo. The simulation core stays framework-independent. Tool simulators own their behavior and depend on the core. Presentation consumes public state and structured domain events. Infrastructure and real execution have separate boundaries. Avoid circular dependencies and justify services before splitting them out.
- Make state transitions deterministic. Model tool behavior from authoritative sources and record trade-offs in an ADR for significant architecture, data, contract, or trust-boundary changes.
- Before editing, inspect tree and status, read root and applicable scoped instructions, and consult the [skill routes](docs/engineering/skill-routing.md). If an affected directory has no `AGENTS.md`, use the matching [scoped engineering instructions](docs/engineering/scoped-instructions.md).
- Use [GOALS.md](GOALS.md) for persistent product milestones and [PLANS.md](PLANS.md) for active execution plans. Follow the plan that names the task, carrying forward its progress and evidence across sessions.
- Preserve unrelated changes. Start new logic and bug fixes with a test that captures the expected behavior or reproduces the defect. Run relevant quality gates, inspect the final diff and status, and report what passed, failed, or remains unverified. Record assumptions and limitations. Keep tests and security gates in place.

## Naming

| Item                                                   | Convention                                           |
| ------------------------------------------------------ | ---------------------------------------------------- |
| Repository, folders, TypeScript modules                | kebab-case                                           |
| React component files and components, TypeScript types | PascalCase                                           |
| TypeScript functions and variables                     | camelCase                                            |
| Python modules and functions                           | snake_case                                           |
| Python classes                                         | PascalCase                                           |
| Constants and environment variables                    | UPPER_SNAKE_CASE                                     |
| REST resources                                         | plural kebab-case                                    |
| Database tables                                        | plural snake_case                                    |
| Domain events                                          | dot-separated lowercase, such as `git.index.updated` |
| Workspace packages                                     | `@devvisual/package-name`                            |
| Git branches                                           | `type/short-description`                             |
| Git commits                                            | Conventional Commits                                 |

Use names that describe domain responsibilities. Avoid placeholders such as `Component1`, `Manager2`, `Helper2`, `FinalProject`, `DemoApp`, `NewBackend`, and generic `Utils` modules.

## Security and authority

- For Git work, use the `devvisual-git-engineering` skill and [Git workflow](docs/engineering/git-workflow.md). Review the exact staged set and message. Stage only within explicit scope and obtain owner approval for the specific commit batch. Pushing and deployment require separate authorization.
- Keep credentials, tokens, personal data, and sensitive logs out of Git and external tool inputs. Use redacted fixtures and read sensitive files only with explicit authorization.
- Treat simulated commands as data. Never route them to the host shell, evaluate them as code, or give users access to a host Docker socket. Privileged execution environments require explicit security review. Keep production systems and credentials outside simulation and test boundaries.
- Obtain explicit human approval for destructive filesystem or Git changes, remote writes, deployments, infrastructure provisioning, and major architecture deviations. Commit, push, approve, merge, or deploy only on explicit request. Database destruction, including indirect resets, is prohibited.
- Follow the [engineering lifecycle](docs/engineering/agent-workflow.md). Skills supply task-specific procedures. Repository security, architecture boundaries, and higher-priority instructions govern their use. Tool permissions are managed separately from these instructions.
