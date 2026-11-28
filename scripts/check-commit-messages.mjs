import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const config = fileURLToPath(
  new URL("../commitlint.config.mjs", import.meta.url),
);
const cli = fileURLToPath(
  new URL("../node_modules/@commitlint/cli/cli.js", import.meta.url),
);
const sha = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u;

function revision(value) {
  if (typeof value !== "string" || !sha.test(value)) {
    throw new Error("Expected a full Git commit ID in the event payload.");
  }
  return value;
}

export function selectHistory(event, payload) {
  if (event === "pull_request") {
    const pr = payload.pull_request;
    const title = pr?.title;
    if (typeof title !== "string" || !title.trim() || /[\r\n]/u.test(title)) {
      throw new Error("A pull request needs a single-line, nonempty title.");
    }
    const base = revision(pr.base?.sha);
    const head = revision(pr.head?.sha);
    return { base, head, title, initial: false, range: [`${base}..${head}`] };
  }
  if (
    event === "push" &&
    payload.ref === "refs/heads/main" &&
    !payload.deleted
  ) {
    const before = revision(payload.before);
    const head = revision(payload.after);
    if (/^0+$/u.test(head))
      throw new Error("Expected a nonzero main commit ID.");
    const initial = /^0+$/u.test(before);
    return {
      base: initial ? null : before,
      head,
      initial,
      range: [initial ? head : `${before}..${head}`],
    };
  }
  throw new Error(
    "Commit validation expects a pull request or a non-deletion push to main.",
  );
}

function git(args) {
  const result = spawnSync("git", args, { cwd: root, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(
      `Git ${args[0]} failed while selecting or reading history. Check that the event commits are available in the full checkout.`,
    );
  }
  return result.stdout;
}

function runCommitlint({ file, message, mode, label, quiet = false }) {
  if (!existsSync(cli)) {
    throw new Error(
      "Local commitlint is missing. Install the reviewed pnpm dependencies before validating a commit.",
    );
  }
  if (!file && !message?.trim())
    throw new Error(`${label} has an empty message.`);
  const args = [cli, "--config", config, "--strict"];
  if (quiet) args.push("--quiet");
  if (file) args.push("--edit", file);
  const result = spawnSync(process.execPath, args, {
    cwd: root,
    env: { ...process.env, DEVVISUAL_COMMIT_CHECK: mode },
    input: message,
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${label} failed commitlint (exit ${result.status}).`);
}

function validateEvent(event, file) {
  const selection = selectHistory(
    event,
    JSON.parse(readFileSync(file, "utf8")),
  );
  const { head, base, initial, title, range } = selection;
  git(["cat-file", "-e", `${head}^{commit}`]);
  if (base) git(["cat-file", "-e", `${base}^{commit}`]);
  if (event === "push" && base)
    git(["merge-base", "--is-ancestor", base, head]);
  const commits = git(["rev-list", "--reverse", ...range])
    .trim()
    .split(/\s+/u)
    .filter(Boolean);
  const roots = initial
    ? new Set(git(["rev-list", "--max-parents=0", head]).trim().split(/\s+/u))
    : new Set();
  if (title)
    runCommitlint({
      message: title,
      mode: "title",
      label: "Pull request title",
      quiet: true,
    });
  for (const id of commits) {
    const message = git(["log", "-1", "--format=%B", revision(id)]);
    runCommitlint({
      message,
      mode: roots.has(id) ? "initial" : "commit",
      label: `Commit ${id}`,
      quiet: true,
    });
  }
  console.log(
    `Commit governance passed for ${commits.length} commits${title ? " and the PR title" : ""}.`,
  );
}

function main(args) {
  if (args[0] === "--edit" && args.length === 2) {
    const head = spawnSync(
      "git",
      ["rev-parse", "--verify", "--quiet", "HEAD"],
      {
        cwd: root,
        encoding: "utf8",
      },
    );
    if (head.status !== 0 && head.status !== 1)
      throw new Error("Unable to determine whether HEAD is unborn.");
    runCommitlint({
      file: resolve(args[1]),
      mode: head.status === 0 ? "commit" : "initial",
      label: "Commit message",
    });
  } else if (args[0] === "--stdin" && args.length === 1) {
    runCommitlint({
      message: readFileSync(0, "utf8"),
      mode: "commit",
      label: "Commit message",
    });
  } else if (args[0] === "--event" && args.length === 3) {
    validateEvent(args[1], args[2]);
  } else {
    throw new Error(
      "Usage: check-commit-messages.mjs --edit <file> | --stdin | --event <name> <file>",
    );
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
