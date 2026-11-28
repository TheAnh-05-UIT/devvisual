import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const prettier = fileURLToPath(
  new URL("../node_modules/prettier/bin/prettier.cjs", import.meta.url),
);
const listedFiles = spawnSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
  {
    cwd: repositoryRoot,
    encoding: "utf8",
  },
);

if (listedFiles.status !== 0) {
  process.stderr.write(listedFiles.stderr);
  process.exit(listedFiles.status ?? 1);
}

const ignoredPaths = [
  ".agents/",
  ".codex/",
  "docs/engineering/agent-bootstrap/skills/",
];
const supportedExtensions = new Set([
  ".css",
  ".html",
  ".js",
  ".json",
  ".md",
  ".mjs",
  ".ts",
  ".tsx",
  ".yaml",
  ".yml",
]);
const files = listedFiles.stdout
  .split("\0")
  .filter(Boolean)
  .filter(
    (file) => !ignoredPaths.some((ignoredPath) => file.startsWith(ignoredPath)),
  )
  .filter((file) =>
    supportedExtensions.has(file.slice(file.lastIndexOf(".")).toLowerCase()),
  )
  .filter((file) => file !== "pnpm-lock.yaml");

const formatting = spawnSync(
  process.execPath,
  [
    prettier,
    "--ignore-path",
    ".prettierignore",
    ...process.argv.slice(2),
    ...files,
  ],
  { cwd: repositoryRoot, stdio: "inherit" },
);

process.exit(formatting.status ?? 1);
