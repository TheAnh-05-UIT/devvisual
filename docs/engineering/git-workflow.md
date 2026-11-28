# DevVisual Git workflow

Use GitHub Flow. Treat `main` as the stable integration branch. Open a short-lived branch from its reviewed state, make coherent changes, run relevant checks, open a PR, and merge after review and authorization. Branch prefixes are `feat/`, `fix/`, `refactor/`, `docs/`, `chore/`, and `hotfix/`. Use a concise kebab-case description, for example `feat/g003-simulation-engine` or `fix/parser-quoted-arguments`. A permanent `develop` branch requires an approved need.

## Commit messages

Use [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) with the repository's required scope and a header of at most 72 characters.

```text
type(scope): imperative subject
```

Supported types are `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `style`, `build`, `ci`, `chore`, and `revert`. Use one lowercase kebab-case scope. The scope list in `commitlint.config.mjs` and this table must change together. Choose the smallest established owner of the change.

| Area                                | Scopes                                                                                   |
| ----------------------------------- | ---------------------------------------------------------------------------------------- |
| Repository and documentation        | `repo`, `agents`, `engineering`, `architecture`, `product`                               |
| Application and presentation        | `web`, `ui`, `workspace`, `visualization`, `api`                                         |
| Simulation contracts and components | `simulation-core`, `parser`, `runtime`, `events`                                         |
| Learning domains                    | `linux`, `git`, `docker`, `networking`, `kubernetes`, `cicd`                             |
| Platforms and quality               | `infra`, `compose`, `security`, `deps`, `tooling`, `github`, `testing`, `e2e`, `release` |

`git` names the Git learning domain. Use `tooling` or `repo` for repository Git changes. `docker` names the container learning domain, `compose` names local orchestration, and `infra` covers runtime or deployment infrastructure. `cicd` names the learning domain and `github` covers repository workflows.

Write English subjects in the imperative, without a trailing period or emoji. Describe what the staged change does. Use `fix` with the owning scope for security defects, `build` for dependencies or building, and `chore` for maintenance. Use `style` for formatting with no behavior change. Reject subjects such as “update code,” “fix bug,” or “done” in review.

Separate the header, body, and trailers with blank lines. Include a body for nontrivial features, meaningful bug fixes, architecture, security, public contract, compatibility-sensitive dependency, infrastructure, and breaking changes, and the initial baseline. Explain what changed, why, and the compatibility impact. Prefer body lines within 72 characters. Use `Goal: G003` when that is the actual goal and `Validation: pnpm check` only after that check passed. Reference real issues and use closing keywords only when closure is intended. For a breaking change, include an explanatory body and a nonempty `BREAKING CHANGE:` footer describing impact and migration. The header may also include `!` before the colon. Keep secrets, credentials, personal information, local paths, and sensitive environment values out of all messages.

Git-generated `Revert "…"`, `Merge …`, fixup, and version-only messages have no blanket exemption. Use `revert(scope): reverse …` with the reason and original commit ID in the body. The ordinary integration flow uses squash or rebase. A separately approved exceptional merge commit still needs a conventional header and reviewed body. Tooling checks syntax. Reviewers are responsible for semantic accuracy, language, scope, validation claims, and atomicity.

## Stage and authorize

Read `git status --short`, `git diff`, `git diff --cached`, `git diff --cached --stat`, and `git diff --cached --check`. Review relevant untracked files and preserve unrelated staged and unstaged work. Stage only authorized paths or hunks after inspecting their content. Group each logical change with the tests and documentation it needs. For a batch, propose the order, exact messages, purposes, paths or hunks, dependencies, checks and review risks. Use independent buildable commits where possible. Split by behavior and dependency, irrespective of directory or file count.

Before committing, present the exact staged set, proposed count and messages, observed validation results, security findings, exclusions, and any remaining unrelated work. Obtain owner authorization for that batch. Recheck the index and stop on material changes. Keep Git's configured identity, respect hooks, and verify history and status after approved commits. Staging, committing, pushing, merging, tagging, and deployment have separate authority boundaries.

Exclude credentials, private keys, access tokens, real environment files, dependencies, virtual environments, builds, browser binaries and reports, logs, caches, local tool installations, machine-specific settings, and unrelated changes. Preserve required lockfiles, source, tests, docs, licenses, reviewed skills, and rules. Treat ignore rules as a convenience and review staged content with an approved secret scan before the baseline.

The reviewed Vercel React skill and its staged provenance copy contain intentional Markdown hard-break spaces at line ends. Preserve these upstream bytes and their Phase 0A hashes. `.gitattributes` narrowly sets `whitespace=-blank-at-eol` for the two copies' `AGENTS.md` and `rules/*.md` files. This exception affects only blank-at-end-of-line checking for those paths. Keep conflict-marker checks and whitespace checks for all other paths enabled. Review any future upstream update before extending the patterns.

The application quality workflow pins its Playwright browser-installation job to `ubuntu-24.04` while the locked Playwright version remains 1.55.0. This avoids the unsupported Ubuntu 26.04 runner reported after `ubuntu-latest` migrated. Preserve `pnpm exec playwright install --with-deps chromium` and the E2E gate. The commit-governance workflow does not install Playwright and remains on `ubuntu-latest`. Validate workflow syntax locally, then verify the runner and browser installation in a real GitHub Actions run before claiming remote CI compatibility.

For security-sensitive operations, review the target and flags before authorization. Prohibit destructive clean and hard resets, forced branch deletion, force pushes including force-with-lease, hook bypass, and published history rewrites. Review branch creation and switching, pulls, amendments, remote configuration, merge and rebase, tags, and reverts explicitly. Prefer an approved revert commit through a PR for deployed or shared changes. Review merge reverts' parent selection and effect when applicable.

## Pull requests and releases

Use a conventional PR title and the PR template. Explain the goal, motivation, scope, meaningful architecture or security impact, test results, limitations, and any breaking changes. Include screenshots for visible changes. Review the actual diff, locked dependencies, and required checks before approving.

Prefer squash for noisy history. Use rebase merge to preserve independently meaningful commits when reviewed. For squash, use the conventional PR title as the proposed header, then validate the exact edited squash message, body and trailers before merging. Title CI does not validate edits made in GitHub's merge dialog. The default-branch push check sees the actual stored commits and is detection after merge, so require human review or server-side commit metadata rules before merging when available. [GitHub squash settings](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/configuring-commit-squashing-for-pull-requests).

Recommend a GitHub ruleset for `main` with reviewed PRs, required application and commit checks, linear history, restrictions on direct updates, and force push and deletion protection. Enable required workflow or commit metadata rules where supported. Set squash defaults to PR title and description, and review the final value. Establish the authorized initial baseline before requiring PR-only integration. Remote settings remain an owner action.

Review changes to the commit workflow, scripts, and policy configuration explicitly. A PR job evaluates the proposed repository code, so a passing check alone does not establish that the policy was preserved.

Use SemVer for deliberately accepted public releases. Use an annotated `vMAJOR.MINOR.PATCH` tag on the reviewed release commit, with notes, artifact identity, checks, and rollback evidence. Goal completion alone does not create a release. Tagging, pushing a tag, publishing, and deploying each require explicit approval.

## Hook, CI and activation

The hook runs Node and the installed root commitlint executable directly. It never fetches a package. It accepts one message file and enforces a body on the unborn branch. Git for Windows supplies `sh`; the stored file uses LF and must be staged with mode `100755` on the approved baseline. On Linux use `chmod +x .githooks/commit-msg` in an authorized checkout if the executable mode is missing. On Windows or a filesystem that does not retain it, after staging this explicit path as part of an authorized baseline, use `git update-index --chmod=+x -- .githooks/commit-msg` and verify `git ls-files --stage -- .githooks/commit-msg` shows `100755`. The setup task leaves the index untouched.

Use Node 22.23.5 and the workspace's pnpm 10.12.4. The root manifest and lockfile pin `@commitlint/cli` and `@commitlint/config-conventional` to 21.2.3. For a fresh checkout:

```powershell
node --version
pnpm --version
pnpm install --frozen-lockfile
node --test scripts/commit-governance.test.mjs
```

Activate the hook only with owner approval. Read any existing settings and preserve a pre-existing custom hook chain. Optional template activation uses Git's default `#` comment character.

```powershell
git config --local --get core.hooksPath
git config --local --get commit.template
git config --local core.hooksPath .githooks
git config --local commit.template .gitmessage
```

Validate a proposed message without committing using `node scripts/check-commit-messages.mjs --edit <message-file>`, or `--stdin` for a single message sent on standard input. The hook is a local safeguard. CI uses the fixed event file and passes commit and PR text as data. The commit job gets full history, validates `base..head` and the PR title for pull requests, validates `before..after` for main pushes, and walks all reachable commits for the all-zero initial-push sentinel. Missing event commits and non-fast-forward main updates fail clearly. Disabled checkout credentials and read-only contents permissions keep the job scoped. The existing application quality workflow stays independent.

## Installed governance assets

The owner installed the [Git engineering skill](../../.agents/skills/devvisual-git-engineering/SKILL.md) and the [separate Git rule file](../../.codex/rules/git-governance.rules). Keep the [reviewed bootstrap sources](git-governance-bootstrap/) for provenance and recovery. The original Phase 0A rule remains a separate file. See [execution permissions](execution-permissions.md#git-governance-additions) for safe combined parser checks and the limits of runtime verification.

## First baseline

Propose one coherent baseline. The current tree cannot faithfully reproduce intermediate milestone states. A baseline can be larger than a regular feature commit. Suggested exact draft:

```text
chore(repo): establish DevVisual production foundation

Record reviewed agent governance, the modular monorepo, the web and
API foundation, and the public simulation-core contracts.

Include locked dependencies, automated quality gates, the local
Docker stack, and the architecture and security review evidence.
Establish the Git workflow and commit governance for future changes.
```

The [first baseline inventory](git-baseline-inventory.md) lists the current paths proposed for staging. Compare it to `git ls-files --others --exclude-standard` immediately before staging. If the owner authorizes the reviewed baseline, stage only that approved set. Inspect the full staged diff, stat, whitespace, file names, and hook mode. Verify the proposed commit message and relevant checks. Present the staged result for separate authorization to create the one baseline commit.

## Verification evidence

### Workspace checks

- `git status --short --branch`, `git ls-files --stage`, and a credential-safe check of local `origin` confirmed unborn `main`, an empty index, and the configured HTTPS GitHub remote.
- `git config --local --get core.hooksPath` returned `.githooks`. `git config --local --get commit.template` returned `.gitmessage`. Git for Windows `sh -n`, `stat`, and `git check-attr eol` verified script syntax, filesystem mode 755, and the LF attribute. Indexed mode `100755` is pending authorized staging. Linux execution was not exercised in this review.
- `node --test scripts/commit-governance.test.mjs` passed all four subtests, including 22 message examples. The tests cover event ranges, malformed push and PR metadata, type and scope, header length, body and footer spacing, reverts, merge defaults, and both breaking-change forms. A regression test initially failed because the parser synthesized a breaking note from `!`. The corrected rule requires an actual footer as well as a nonempty parsed note and body. A separate `--stdin` test rejected a `Goal` trailer without the separator, and a synthetic `--event push` test rejected a missing history commit.
- `git hook run commit-msg -- <synthetic-message-file>` passed six expected outcomes. The exact baseline message and both valid breaking forms returned 0. A missing baseline body, malformed header, and missing breaking footer returned 1.
- `pnpm install --offline --frozen-lockfile --lockfile-only` passed through the cached pnpm 10.12.4 launcher. The two manifest pins, lockfile importer and installed commitlint package versions match at 21.2.3. No dependency reinstall was needed.
- `pnpm check` passed via the same launcher. It ran formatting, linting, type checking, seven tests (three simulation-core, two web, two API), and the simulation-core and web production builds. Pytest emitted the existing Starlette TestClient deprecation warning.
- The skill validator passed for the installed Git skill. Both installed skill files and both installed rule files match their reviewed sources. All 204 original Phase 0A hash comparisons passed. The session skill catalog listed the installed Git skill, which was read directly.
- `codex.cmd execpolicy check` with both installed rule files returned the expected decisions for 19 argument lists. Four read-only commands were unmatched, nine mutations prompted, and six prohibited forms were forbidden. The Codex home warning remains. These checks validate the explicitly supplied files. Automatic loading and effective enforcement remain unverified.
- The governance workflow YAML passed static checks for event selection, pinning, checkout history, credential handling, permissions, locked install and event-file input. Remote GitHub Actions execution and remote ruleset activation remain unverified.

### Owner evidence

The owner verified Node 22.23.5, pnpm 10.12.4, a frozen dependency install, and one accepted and one rejected commit message. The managed session used Node 22.13.0, which emitted a project engine warning. The owner received exit 0 and no advertised branches or tags from `git ls-remote --symref origin HEAD` and `git ls-remote --heads --tags origin`. This review verified local origin configuration and used the owner's result for remote state.

### Baseline review

The [292-path proposal](git-baseline-inventory.md) matches the nonignored worktree inventory. It preserves the original G002 evidence and includes the current governance additions. The candidate review screened for generated and credential-like paths, binary content, symbolic links and common secret signatures. Synthetic ignore checks and whitespace checks passed. The largest candidate was `apps/api/uv.lock` at 165,089 bytes. Run the exact staged-set review and approved secret scan after staging is authorized.
