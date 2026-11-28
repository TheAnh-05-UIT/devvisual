import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));
const eslint = fileURLToPath(
  new URL("../apps/web/node_modules/eslint/bin/eslint.js", import.meta.url),
);
const result = spawnSync(
  process.execPath,
  [
    eslint,
    "--config",
    "apps/web/eslint.config.js",
    "apps/web/src",
    "apps/web/vite.config.ts",
    "packages/simulation-core/src",
    "packages/simulation-core/test",
    "playwright.config.ts",
    "tests/e2e",
  ],
  { cwd: repositoryRoot, stdio: "inherit" },
);

process.exit(result.status ?? 1);
