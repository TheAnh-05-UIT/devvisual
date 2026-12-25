# DevVisual engineering instructions

DevVisual teaches Vietnamese-speaking developers how DevOps tools work inside. A learner enters a configuration or a command and watches the system react. Build product-quality software and accurate learning content.

## Architecture

- `packages/simulation-core` parses commands and publishes ordered events. It has no React, browser, API or tool-specific code.
- `apps/web/src/tools/<tool>` holds one module per tool: a pure state model, its events, its diagram and its lessons. Modules register themselves. The shared frame in `apps/web/src/visualization` and `apps/web/src/workspace` never names a tool.
- `apps/api` stores shared scenarios. The web app works without it, except for sharing.
- Diagrams are drawn from simulator state at the selected step. Never script an animation that the state does not support.

Record an ADR in `docs/adr` for a significant architecture, data, contract or trust-boundary change.

## Working rules

- To add or extend a tool, use the `add-tool-visualization` skill. For Git work, use `devvisual-git-engineering` and the [Git workflow](docs/engineering/git-workflow.md).
- Start logic and bug fixes with a test that captures the expected behavior. Keep existing tests and security gates in place.
- Make state transitions deterministic: pass clocks, IDs and ordering in. Model behavior from official documentation, cite it, and tell the learner where the model simplifies the real tool.
- When input uses unsupported syntax, name what was ignored. Never guess.
- Write learner-facing text in natural Vietnamese and keep familiar English terms. Write code, identifiers and engineering docs in English.
- Every diagram needs keyboard access, a text equivalent and a reduced-motion mode. Check visible changes at 1440px and 390px in light and dark themes.
- Add a dependency only for a demonstrated need, with a one-line reason in the commit or ADR.
- Preserve unrelated changes. Run `pnpm check` and `pnpm test:e2e` before handing off, and report what passed, failed or was not verified.

## Naming

| Item                                    | Convention                                                  |
| --------------------------------------- | ----------------------------------------------------------- |
| Folders, TypeScript modules             | kebab-case                                                  |
| React components, types, Python classes | PascalCase                                                  |
| TypeScript functions and variables      | camelCase                                                   |
| Python modules and functions            | snake_case                                                  |
| Constants and environment variables     | UPPER_SNAKE_CASE                                            |
| REST resources                          | plural kebab-case                                           |
| Database tables                         | plural snake_case                                           |
| Domain events                           | dot-separated lowercase, such as `compose.service.started`  |
| Git branches and commits                | `type/short-description`, Conventional Commits with a scope |

Name things after their domain responsibility. Avoid generic names such as `Manager2` or `Utils`.

## Security and authority

- Treat learner commands and configuration files as data. Never run them, on a server or a host shell, and never expose a host Docker socket.
- A learner's file stays in the browser until they choose to share it. Server logs never contain its content.
- Keep credentials, personal data and sensitive logs out of Git and external tools. Use redacted fixtures.
- Obtain explicit approval for destructive filesystem or Git changes, remote writes, deployments and provisioning. Commit, push, merge or deploy only on explicit request. Destroying a database, including an indirect reset, is prohibited.
