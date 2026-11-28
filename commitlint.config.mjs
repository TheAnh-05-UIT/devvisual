const types = [
  "feat",
  "fix",
  "refactor",
  "perf",
  "test",
  "docs",
  "style",
  "build",
  "ci",
  "chore",
  "revert",
];

const scopes = [
  "repo",
  "agents",
  "engineering",
  "architecture",
  "product",
  "web",
  "ui",
  "workspace",
  "visualization",
  "api",
  "simulation-core",
  "parser",
  "runtime",
  "events",
  "linux",
  "git",
  "docker",
  "networking",
  "kubernetes",
  "cicd",
  "infra",
  "compose",
  "security",
  "deps",
  "tooling",
  "github",
  "testing",
  "e2e",
  "release",
];

const titleOnly = process.env.DEVVISUAL_COMMIT_CHECK === "title";
const initialCommit = process.env.DEVVISUAL_COMMIT_CHECK === "initial";
const headerPattern = /^[a-z]+\([a-z0-9]+(?:-[a-z0-9]+)*\)!?: \S.*$/u;

export default {
  extends: ["@commitlint/config-conventional"],
  defaultIgnores: false,
  plugins: [
    {
      rules: {
        "devvisual-header": ({ header }) => [
          headerPattern.test(header ?? ""),
          "use type(scope): subject, with an optional ! before the colon",
        ],
        "devvisual-breaking-details": ({
          header,
          notes = [],
          body,
          footer,
        }) => {
          if (titleOnly) return [true];
          // The parser also produces a note from a header ending in `!`.
          const breakingFooter =
            /^BREAKING[ -]CHANGE:/mu.test(footer ?? "") &&
            notes.some(
              ({ title, text }) =>
                /^BREAKING[ -]CHANGE$/u.test(title) && text?.trim(),
            );
          const breaking = /\)!:/u.test(header ?? "") || notes.length > 0;
          if (breaking && (!breakingFooter || !body?.trim())) {
            return [
              false,
              "breaking changes require a body and a nonempty BREAKING CHANGE footer",
            ];
          }
          if (initialCommit && !body?.trim()) {
            return [false, "the initial baseline requires a commit body"];
          }
          return [true];
        },
      },
    },
  ],
  rules: {
    "type-enum": [2, "always", types],
    "type-case": [2, "always", "lower-case"],
    "type-empty": [2, "never"],
    "scope-empty": [2, "never"],
    "scope-case": [2, "always", "kebab-case"],
    "scope-enum": [2, "always", scopes],
    "header-max-length": [2, "always", 72],
    "subject-empty": [2, "never"],
    "subject-full-stop": [2, "never", "."],
    "subject-case": [0],
    "body-leading-blank": [2, "always"],
    "footer-leading-blank": [2, "always"],
    "breaking-change-exclamation-mark": [0],
    "devvisual-header": [2, "always"],
    "devvisual-breaking-details": [2, "always"],
  },
};
