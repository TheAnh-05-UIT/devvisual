# Contributing

DevVisual is a production-oriented learning platform. Follow the root `AGENTS.md`, any applicable scoped `AGENTS.md`, and the relevant project skill from `.agents/skills`.

## Development setup

Follow the prerequisites and setup commands in [README.md](README.md). Use locked installs after dependency changes and preserve both pnpm and uv lockfiles.

## Engineering workflow

Use the [engineering workflow](docs/engineering/agent-workflow.md) for planning, implementation, verification, and reporting.

Use the [Git workflow](docs/engineering/git-workflow.md) for branches, staging, Conventional Commits, hook setup, and owner authorization. Keep approvals for commits and pushes separate.

## Architecture

Keep simulation-core framework independent. Simulators contain tool behavior. Presentation renders structured results and events. The API owns future platform services, not UI state. Real execution remains outside simulation and requires an approved security architecture.

## Pull requests

Use the repository PR template and [merge guidance](docs/engineering/git-workflow.md#pull-requests-and-releases). Record checks actually run and preserve the distinction between local results and remote CI.
