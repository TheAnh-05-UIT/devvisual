import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

function runPreflight(
  t,
  nodeVersion,
  {
    nodeOverride,
    blockedEvidence = false,
    packageManager = `pnpm@11.29.0+sha512.${"a".repeat(128)}`,
  } = {},
) {
  const root = mkdtempSync(join(tmpdir(), "devvisual-verify-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "scripts"));
  copyFileSync(
    new URL("./verify.mjs", import.meta.url),
    join(root, "scripts", "verify.mjs"),
  );
  writeFileSync(join(root, ".node-version"), nodeVersion);
  writeFileSync(join(root, "package.json"), JSON.stringify({ packageManager }));
  if (blockedEvidence) writeFileSync(join(root, "test-results"), "");
  const env = { ...process.env };
  delete env.DEVVISUAL_NODE;
  if (nodeOverride) env.DEVVISUAL_NODE = join(root, nodeOverride);
  const result = spawnSync(
    process.execPath,
    [join(root, "scripts", "verify.mjs")],
    {
      cwd: root,
      env,
      encoding: "utf8",
      timeout: 10_000,
    },
  );
  assert.ifError(result.error);
  assert.equal(result.status, 2, result.stderr);
  const records = result.stdout
    .split(/\r?\n/u)
    .filter((line) => line.startsWith("DEVVISUAL_VERIFY "));
  assert.equal(records.length, 1);
  const evidence = JSON.parse(records[0].slice("DEVVISUAL_VERIFY ".length));
  if (!blockedEvidence) {
    assert.deepEqual(
      evidence,
      JSON.parse(
        readFileSync(join(root, "test-results", "verification.json"), "utf8"),
      ),
    );
  }
  assert.equal(evidence.status, "BLOCKED");
  assert.equal(evidence.toolchain.node.expected, nodeVersion);
  assert.equal(evidence.toolchain.node.actual, process.versions.node);
  assert.deepEqual(evidence.steps, []);
  return evidence;
}

test("reports a mismatched Node pin before executing verification steps", (t) => {
  assert.match(runPreflight(t, "0.0.0").reason, /Node 0\.0\.0/u);
});

test("reports an inaccessible explicit Node executable as a blocker", (t) => {
  assert.match(
    runPreflight(t, process.versions.node, { nodeOverride: "missing-node" })
      .reason,
    /DEVVISUAL_NODE/u,
  );
});

test("emits a single BLOCKED record when saving the evidence fails", (t) => {
  assert.match(
    runPreflight(t, "0.0.0", { blockedEvidence: true }).reason,
    /evidence file/u,
  );
});

test("rejects a package-manager pin without the reviewed artifact digest", (t) => {
  assert.match(
    runPreflight(t, "0.0.0", { packageManager: "pnpm@11.29.0" }).reason,
    /SHA-512/u,
  );
});
