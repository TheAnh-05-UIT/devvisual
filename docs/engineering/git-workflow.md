# DevVisual Git workflow

Use GitHub Flow. `main` is the stable integration branch. Work on a short-lived `type/short-description` branch, run the relevant checks, open a pull request, and merge after review and authorization.

## Commit messages

Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) with a required scope and a header of at most 72 characters: `type(scope): imperative subject`.

`commitlint.config.mjs` holds the accepted types and scopes. Choose the smallest established owner of the change. Write subjects in English, without a trailing period, and describe what the staged change does. Use `fix` for security defects, `build` for dependencies, and `chore` for maintenance.

Separate the header, body and trailers with blank lines. Include a body for nontrivial features, fixes, architecture, security, contract and dependency changes. Explain what changed, why, and the compatibility impact. A breaking change needs a body and a nonempty `BREAKING CHANGE:` footer. Git-generated `Merge`, `Revert` and fixup messages have no exemption.

## Stage and authorize

Read `git status --short`, `git diff`, `git diff --cached --stat` and `git diff --cached --check`. Stage only the reviewed paths of one logical change, with its tests and documentation. Preserve unrelated work, including other worktrees.

Keep credentials, real environment files, dependencies, virtual environments, builds, browser reports, caches and machine-specific settings out of Git.

Obtain owner authorization before committing. Staging, committing, pushing, merging, tagging and deploying have separate authority. An instruction that grants one of them for a task applies to that task only. Never bypass hooks, force-push, hard-reset, or rewrite published history.

## Pull requests and releases

Use a conventional PR title and the PR template. State the motivation, scope, architecture or security impact, observed test results and limitations. Include screenshots for visible changes. Squash noisy history and check the final squash message before merging. Prefer a reviewed revert commit for shared changes.

Use SemVer with an annotated `vMAJOR.MINOR.PATCH` tag for an accepted public release. The [release runbook](release-runbook.md) defines the evidence a release needs.

## Hook and CI

```powershell
git config --local core.hooksPath .githooks
git config --local commit.template .gitmessage
node scripts/check-commit-messages.mjs --edit <message-file>
```

The hook is a local safeguard. CI validates every commit in a pull request and its title, and every commit pushed to `main`.
