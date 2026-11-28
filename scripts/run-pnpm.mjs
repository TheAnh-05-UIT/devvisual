import { spawnSync } from "node:child_process";

// Keep nested scripts on the same pnpm version as the script's caller.
const pnpm = process.env.npm_execpath;
if (!pnpm) {
  console.error("Run this script through the repository's pinned pnpm.");
  process.exit(1);
}

const result = spawnSync(process.execPath, [pnpm, ...process.argv.slice(2)], {
  stdio: "inherit",
});
if (result.error) console.error(result.error.message);
process.exit(result.status ?? 1);
