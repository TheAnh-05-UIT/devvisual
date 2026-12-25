import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { homedir, tmpdir } from "node:os";
import { delimiter, dirname, isAbsolute, join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";
import { stripVTControlCharacters } from "node:util";

const root = fileURLToPath(new URL("../", import.meta.url));
const entry = fileURLToPath(import.meta.url);
const windows = process.platform === "win32";
const env = { ...process.env };
const report = { status: "BLOCKED", source: null, toolchain: {}, steps: [] };

function read(relativePath) {
  return readFileSync(join(root, relativePath), "utf8").trim();
}

function finish(status, reason) {
  const evidence = { ...report, status, ...(reason && { reason }) };
  try {
    mkdirSync(join(root, "test-results"), { recursive: true });
    writeFileSync(
      join(root, "test-results", "verification.json"),
      JSON.stringify(evidence, null, 2) + "\n",
    );
  } catch (error) {
    if (status === "PASS") evidence.status = "BLOCKED";
    evidence.reason = [reason, "Could not save the evidence file."]
      .filter(Boolean)
      .join(" ");
    evidence.evidenceFileError = error.code ?? "write_failed";
  }
  process.exitCode = { PASS: 0, FAIL: 1, BLOCKED: 2 }[evidence.status];
  console.log("DEVVISUAL_VERIFY " + JSON.stringify(evidence));
}

function git(...args) {
  const result = spawnSync("git", args, {
    cwd: root,
    env,
    input: "",
    maxBuffer: 16 * 1024 * 1024,
  });
  if (result.status !== 0)
    throw new Error("Unable to inspect Git " + args[0] + ".");
  return result.stdout;
}

function untrackedFiles() {
  return git("ls-files", "--others", "--exclude-standard", "-z")
    .toString("utf8")
    .split("\0")
    .filter(Boolean);
}

function identifyWorktree(untracked) {
  const head = git("rev-parse", "HEAD").toString("utf8").trim();
  const tracked = git("diff", "--no-ext-diff", "--binary", "HEAD", "--");
  const staged = git(
    "diff",
    "--no-ext-diff",
    "--binary",
    "--cached",
    "HEAD",
    "--",
  );
  const hash = createHash("sha256")
    .update(head)
    .update(createHash("sha256").update(tracked).digest())
    .update(createHash("sha256").update(staged).digest());
  for (const path of untracked) {
    const absolute = join(root, path);
    const data = lstatSync(absolute).isSymbolicLink()
      ? readlinkSync(absolute, { encoding: "buffer" })
      : readFileSync(absolute);
    hash.update(
      JSON.stringify([path, createHash("sha256").update(data).digest("hex")]),
    );
  }
  return {
    head,
    worktreeSha256: hash.digest("hex"),
    dirty: tracked.length > 0 || staged.length > 0 || untracked.length > 0,
  };
}

async function run(
  command,
  args,
  {
    environment = env,
    accepted = [0],
    quiet = false,
    label = [command, ...args],
  } = {},
) {
  const step = { command: label, exitCode: null, signal: null, tests: [] };
  report.steps.push(step);
  if (!quiet) console.log("\n> " + label.join(" "));
  const child = spawn(command, args, {
    cwd: root,
    env: environment,
    stdio: ["ignore", "pipe", "pipe"],
    windowsHide: true,
  });
  let firstLine = "";
  let diagnostics = false;
  for (const stream of [child.stdout, child.stderr]) {
    createInterface({ input: stream }).on("line", (line) => {
      const plain = stripVTControlCharacters(line).trim();
      if (stream === child.stdout && !firstLine && plain) firstLine = plain;
      if (plain && !plain.startsWith("warning: in the working copy")) {
        diagnostics = true;
        if (quiet) console.log(line);
      }
      if (!quiet) console.log(line);
      if (
        /^Tests\s+\d|^# (tests|pass|fail) \d|^(?:=+\s*)?\d+ (?:passed|failed|flaky|skipped)\b/u.test(
          plain,
        )
      ) {
        step.tests.push(plain);
      }
    });
  }
  await new Promise((resolve) => {
    child.on("error", (error) => {
      step.error = error.code ?? "spawn_failed";
    });
    child.on("close", (code, signal) => {
      step.exitCode = code;
      step.signal = signal;
      resolve();
    });
  });
  return {
    ok:
      accepted.includes(step.exitCode) &&
      !step.error &&
      (!quiet || !diagnostics),
    firstLine,
    step,
  };
}

async function main() {
  const expectedNode = read(".node-version");
  const manager = JSON.parse(read("package.json")).packageManager;
  const managerPin = /^pnpm@(\d+\.\d+\.\d+)\+sha512\.[a-f0-9]{128}$/u.exec(
    manager,
  );
  report.toolchain.node = {
    expected: expectedNode,
    actual: process.versions.node,
  };
  if (!/^\d+\.\d+\.\d+$/u.test(expectedNode) || !managerPin) {
    return finish(
      "BLOCKED",
      "Expected an exact Node version and a pnpm version with its SHA-512 digest.",
    );
  }
  const portable = windows
    ? join(
        homedir(),
        ".devvisual-tools",
        "node-v" + expectedNode + "-win-" + process.arch,
        "node.exe",
      )
    : undefined;
  const override = env.DEVVISUAL_NODE;
  if (override && (!isAbsolute(override) || !existsSync(override))) {
    return finish(
      "BLOCKED",
      "DEVVISUAL_NODE must point to an accessible absolute executable path.",
    );
  }
  const node =
    override ??
    (process.versions.node !== expectedNode && portable && existsSync(portable)
      ? portable
      : process.execPath);
  const pathKey =
    Object.keys(env).find((key) => key.toUpperCase() === "PATH") ?? "PATH";
  env[pathKey] = [dirname(node), env[pathKey]].filter(Boolean).join(delimiter);
  if (node !== process.execPath) {
    const version = spawnSync(node, ["--version"], {
      cwd: root,
      env,
      encoding: "utf8",
      windowsHide: true,
    });
    if (version.status !== 0 || version.stdout.trim() !== "v" + expectedNode) {
      return finish(
        "BLOCKED",
        "Selected Node cannot run the pinned version " + expectedNode + ".",
      );
    }
    delete env.DEVVISUAL_NODE;
    const child = spawnSync(node, [entry], {
      cwd: root,
      env,
      stdio: "inherit",
      windowsHide: true,
    });
    process.exitCode = child.status ?? 2;
    return;
  }
  if (process.versions.node !== expectedNode) {
    return finish(
      "BLOCKED",
      "Node " +
        expectedNode +
        " is required. Select the pinned binary on PATH or set DEVVISUAL_NODE.",
    );
  }
  if (windows) env.UV_CACHE_DIR ??= join(tmpdir(), "devvisual-uv-cache");
  const bundledCorepack = join(
    dirname(node),
    ...(windows ? [] : ["..", "lib"]),
    "node_modules",
    "corepack",
    "dist",
    "corepack.js",
  );
  const pnpmArgs = env.npm_execpath
    ? [env.npm_execpath]
    : existsSync(bundledCorepack)
      ? [bundledCorepack, manager]
      : undefined;
  if (!pnpmArgs)
    return finish(
      "BLOCKED",
      "Use pnpm verify or a pinned Node installation with Corepack.",
    );
  if (!env.npm_execpath) env.COREPACK_ENABLE_NETWORK ??= "0";
  const pnpm = (args, options = {}) =>
    run(node, [...pnpmArgs, ...args], { ...options, label: ["pnpm", ...args] });
  const version = await pnpm(["--version"]);
  const [, expectedPnpm] = managerPin;
  report.toolchain.pnpm = {
    expected: expectedPnpm,
    actual: version.firstLine,
  };
  if (!version.ok || version.firstLine !== expectedPnpm) {
    return finish(
      "BLOCKED",
      "The selected pnpm did not report " + manager + ".",
    );
  }
  const uv = await run("uv", ["--version"]);
  report.toolchain.uv = uv.firstLine;
  if (!uv.ok) return finish("BLOCKED", "uv is unavailable.");
  const pythonPin = read("apps/api/.python-version");
  const python = await run("uv", [
    "run",
    "--no-sync",
    "--offline",
    "--project",
    "apps/api",
    "python",
    "-c",
    "import sys; print(sys.version.split()[0])",
  ]);
  report.toolchain.python = { expected: pythonPin, actual: python.firstLine };
  if (
    !python.ok ||
    (python.firstLine !== pythonPin &&
      !python.firstLine.startsWith(pythonPin + "."))
  ) {
    return finish(
      "BLOCKED",
      "Prepare the API environment with uv sync --locked --project apps/api.",
    );
  }

  const untracked = untrackedFiles();
  report.source = identifyWorktree(untracked);
  const base = env.DEVVISUAL_VERIFY_BASE;
  if (base && !/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/u.test(base)) {
    return finish(
      "BLOCKED",
      "DEVVISUAL_VERIFY_BASE must be a full Git commit ID.",
    );
  }
  const comparison =
    base && /^0+$/u.test(base)
      ? git("hash-object", "-t", "tree", "--stdin").toString("utf8").trim()
      : base;
  const checks = [
    () =>
      pnpm([
        "install",
        "--frozen-lockfile",
        "--lockfile-only",
        "--offline",
        "--ignore-scripts",
      ]),
    () =>
      run("uv", [
        "sync",
        "--check",
        "--locked",
        "--offline",
        "--project",
        "apps/api",
      ]),
    () => run("git", ["diff", "--check", "--"]),
    () => run("git", ["diff", "--cached", "--check", "--"]),
    ...(comparison
      ? [() => run("git", ["diff", "--check", comparison, "HEAD", "--"])]
      : []),
    ...untracked.map(
      (path) => () =>
        run(
          "git",
          [
            "diff",
            "--no-index",
            "--check",
            "--",
            windows ? "NUL" : "/dev/null",
            path,
          ],
          { accepted: [0, 1], quiet: true },
        ),
    ),
    () =>
      run(node, ["--test", "scripts/verify.test.mjs"], {
        label: ["node", "--test", "scripts/verify.test.mjs"],
      }),
    () => pnpm(["check"]),
  ];
  for (const check of checks) {
    const result = await check();
    if (!result.ok)
      return finish(
        result.step.error ? "BLOCKED" : "FAIL",
        result.step.command.join(" ") + " failed.",
      );
  }

  // The preview forwards /api to the server that Playwright starts.
  process.env.DEVVISUAL_API_ORIGIN = "http://127.0.0.1:19075";
  const webRoot = join(root, "apps", "web");
  const webRequire = createRequire(join(webRoot, "package.json"));
  const { preview } = await import(
    pathToFileURL(webRequire.resolve("vite")).href
  );
  const server = await preview({
    root: webRoot,
    preview: { host: "127.0.0.1", port: 0, strictPort: true },
  });
  let browser;
  try {
    const { port } = server.httpServer.address();
    browser = await pnpm(["test:e2e"], {
      environment: { ...env, DEVVISUAL_PLAYWRIGHT_PREVIEW_PORT: String(port) },
    });
  } finally {
    await new Promise((resolve) => server.httpServer.close(resolve));
  }
  if (!browser.ok)
    return finish(
      browser.step.error ? "BLOCKED" : "FAIL",
      "Playwright E2E failed.",
    );
  if (
    report.source.worktreeSha256 !==
    identifyWorktree(untrackedFiles()).worktreeSha256
  ) {
    return finish("FAIL", "The worktree changed during verification.");
  }
  finish("PASS");
}

await main().catch((error) => finish("BLOCKED", error.message));
