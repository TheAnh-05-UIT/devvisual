import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import config from "../commitlint.config.mjs";
import { selectHistory } from "./check-commit-messages.mjs";

const base = "a".repeat(40);
const head = "b".repeat(40);
const initialPush = {
  ref: "refs/heads/main",
  before: "0".repeat(40),
  after: head,
};

test("history selection uses event commits and covers the initial push", () => {
  assert.deepEqual(selectHistory("push", initialPush), {
    base: null,
    head,
    initial: true,
    range: [head],
  });
  assert.deepEqual(
    selectHistory("push", { ...initialPush, before: base }).range,
    [`${base}..${head}`],
  );
  assert.deepEqual(
    selectHistory("pull_request", {
      pull_request: {
        title: "feat(simulation-core): add command registry",
        base: { sha: base },
        head: { sha: head },
      },
    }),
    {
      base,
      head,
      title: "feat(simulation-core): add command registry",
      initial: false,
      range: [`${base}..${head}`],
    },
  );
});

test("history selection rejects missing revisions, deletion, and multiline PR titles", () => {
  assert.throws(
    () => selectHistory("push", { ...initialPush, before: undefined }),
    /full Git commit ID/u,
  );
  assert.throws(
    () => selectHistory("push", { ...initialPush, after: "--all" }),
    /full Git commit ID/u,
  );
  assert.throws(
    () => selectHistory("push", { ...initialPush, deleted: true }),
    /non-deletion/u,
  );
  assert.throws(
    () =>
      selectHistory("pull_request", {
        pull_request: {
          title: "feat(api): change\nbody",
          base: { sha: base },
          head: { sha: head },
        },
      }),
    /single-line/u,
  );
});

test("policy config keeps strict local registries and checks breaking details", () => {
  assert.equal(config.defaultIgnores, false);
  assert.deepEqual(config.rules["header-max-length"], [2, "always", 72]);
  const scopes = config.rules["scope-enum"][2];
  assert.equal(new Set(scopes).size, scopes.length);
  assert.ok(scopes.includes("simulation-core"));
  assert.ok(!scopes.includes("unknown-scope"));
  const { rules } = config.plugins[0];
  assert.equal(
    rules["devvisual-header"]({
      header: "feat(simulation-core): add registry",
    })[0],
    true,
  );
  assert.equal(
    rules["devvisual-header"]({ header: "feat: add registry" })[0],
    false,
  );
  assert.equal(
    rules["devvisual-breaking-details"]({
      header: "feat(api)!: change response",
    })[0],
    false,
  );
  assert.equal(
    rules["devvisual-breaking-details"]({
      header: "feat(api)!: change response",
      body: "Explain the migration.",
      footer: "BREAKING CHANGE: Update the parser.",
      notes: [{ title: "BREAKING CHANGE", text: "Update the parser." }],
    })[0],
    true,
  );
});

const cli = fileURLToPath(
  new URL("./check-commit-messages.mjs", import.meta.url),
);
const cases = [
  ["feat(simulation-core): add command registry", true],
  ["fix(api): correct package discovery", true],
  ["docs(architecture): explain event ordering", true],
  ["chore(repo): configure commit governance", true],
  [
    "feat(api)!: change response\n\nExplain why the response changed.\n\nBREAKING CHANGE: update the client parser.",
    true,
  ],
  [
    "feat(api): change response\n\nExplain why the response changed.\n\nBREAKING CHANGE: update the client parser.",
    true,
  ],
  [
    "fix(api): correct response\n\nExplain why the response changed.\n\nGoal: G003\nValidation: pnpm check",
    true,
  ],
  [
    "revert(api): reverse response conversion\n\nRestore the existing response after a regression.",
    true,
  ],
  ["update code", false],
  ["fix bug", false],
  ["feat: add command registry", false],
  ["invalid(core): update runtime", false],
  ["feat(unknown-scope): add feature", false],
  ["feat(Simulation-core): add feature", false],
  ["fix(api): correct response.", false],
  ["Merge pull request #42 from topic", false],
  ['Revert "chore(repo): configure commit governance"', false],
  ["feat(api)!: change response", false],
  [
    "feat(api)!: change response\n\nExplain why the response changed.\n\nGoal: G003",
    false,
  ],
  ["fix(api): correct response\nExplain why the response changed.", false],
  [
    "feat(api): change response\n\nExplain why the response changed.\nBREAKING CHANGE: update the client parser.",
    false,
  ],
  [`feat(api): ${"x".repeat(65)}`, false],
];

test("commitlint accepts and rejects the agreed message examples", () => {
  const installed = spawnSync(process.execPath, [cli, "--stdin"], {
    encoding: "utf8",
    input: "chore(repo): verify local tooling\n",
  });
  assert.equal(installed.status, 0, installed.stderr || installed.stdout);
  for (const [message, expected] of cases) {
    const result = spawnSync(process.execPath, [cli, "--stdin"], {
      encoding: "utf8",
      input: message + "\n",
    });
    assert.equal(
      result.status,
      expected ? 0 : 1,
      result.stderr || result.stdout || message,
    );
  }
});
