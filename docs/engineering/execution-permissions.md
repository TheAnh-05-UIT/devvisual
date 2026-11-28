# Codex execution permissions

The managed session sets the actual filesystem, network, and approval boundaries. `AGENTS.md` defines agent conduct. Codex CLI `prefix_rule()` adds command policy for recognized argument prefixes, subject to the runtime and trust configuration.

OpenAI documents `<repo>/.codex/rules/*.rules` for a trusted project config layer. `allow` can permit matched commands outside the sandbox without prompting. `prompt` asks for approval and `forbidden` blocks a match. When several rules match, the strongest decision wins. Built-in shell handling may split compound commands. Argument order, wrapper programs, aliases and path resolution affect what a prefix matches. Rules do not serve as a complete shell parser, file ACL, network policy, or SQL control. [OpenAI rules documentation](https://learn.chatgpt.com/docs/agent-configuration/rules)

The [project rule file](../../.codex/rules/devvisual.rules) has prompt and forbidden entries. Routine local reads, non-destructive edits, and existing project checks rely on the existing sandbox and its normal approvals. Keep broader sandbox and approval settings managed by the user or administrator.

| Operation                                                                        | Boundary                                                                                                                                                                                                                 |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Destructive filesystem or Git, pushes, remote repository changes                 | Obtain explicit human authorization. Representative destructive and remote CLI prefixes additionally prompt.                                                                                                             |
| Global package installation, privileged tools, deployment and cloud provisioning | Obtain explicit approval for the operation and target. Changes to production use the approved release process. Representative CLI prefixes additionally prompt.                                                          |
| Database destruction                                                             | Prohibited by root policy. The proposal also forbids direct `dropdb`. SQL and indirect resets rely on repository policy, isolated test databases, and least-privilege DB credentials.                                    |
| Sensitive files and unreviewed external scripts                                  | Require explicit approval before access or execution. Keep sensitive paths outside the permitted sandbox where possible. Use approved artifact sources and deny unauthorized access or transfer at the runtime boundary. |
| GitHub and other connector actions                                               | Tool or platform permissions and user authorization apply independently of CLI rules.                                                                                                                                    |

The owner installed the independently reviewed files under `.codex/rules/`. The Phase 0A rule still matches its [historical copy](agent-bootstrap/devvisual.rules) byte for byte. Confirm project trust in the Codex client before relying on automatic loading. Managed approvals remain authoritative. Use parser-only checks for prohibited commands.

## Git governance additions

The [installed Git rules](../../.codex/rules/git-governance.rules) match the [reviewed source](git-governance-bootstrap/git-governance.rules) byte for byte. These rules prompt for common Git mutations and deny representative hard resets, destructive cleaning, forced branch deletion, force pushes, and hook bypass. Read-only status, diff, log, branch listing, tag inspection, and remote inspection have no new matched restriction. The pre-existing rule still prompts on `git clean -n`.

Prefix rules cannot safely distinguish every positional branch or lightweight tag name from read-only forms, or classify every alias, wrapper, arbitrary global option, and flag ordering. Apply the [Git workflow](git-workflow.md) and root approval requirements to all forms. A parser result for a file passed explicitly does not establish trusted-project loading or actual enforcement.

Use parser-only checks from the repository root. Tokens after `--` are input to Codex's parser. They are not Git commands to run.

```powershell
$gitRules = '.codex/rules/git-governance.rules'
codex.cmd execpolicy check --rules .codex/rules/devvisual.rules --rules $gitRules -- git status --short
codex.cmd execpolicy check --rules .codex/rules/devvisual.rules --rules $gitRules -- git commit -F message.txt
codex.cmd execpolicy check --rules .codex/rules/devvisual.rules --rules $gitRules -- git push --force-with-lease origin topic
```

The combined parser checks passed for 19 argv samples. Codex emitted a home-directory resolution warning. Automatic runtime loading and effective enforcement remain unverified. See the [Git governance verification record](git-workflow.md#verification-evidence).
