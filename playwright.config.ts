import { defineConfig, devices } from "@playwright/test";

const runningPreviewPort = process.env.DEVVISUAL_PLAYWRIGHT_PREVIEW_PORT;
if (
  runningPreviewPort !== undefined &&
  (!/^[1-9]\d{0,4}$/.test(runningPreviewPort) ||
    Number(runningPreviewPort) > 65535)
) {
  throw new Error("DEVVISUAL_PLAYWRIGHT_PREVIEW_PORT must be a TCP port.");
}
const baseURL = `http://127.0.0.1:${runningPreviewPort ?? "4175"}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? {
          launchOptions: {
            executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
          },
        }
      : {}),
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: runningPreviewPort
    ? undefined
    : {
        command:
          "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4175 --strictPort",
        cwd: "apps/web",
        url: baseURL,
        reuseExistingServer: false,
        timeout: 30_000,
      },
});
