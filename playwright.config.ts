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
const runBrowserMatrix = process.env.DEVVISUAL_PLAYWRIGHT_MATRIX === "1";
const chromiumExecutable = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  workers: process.env.CI ? undefined : 6,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL,
    // Recording every run tripled its length and caused timeouts.
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        ...(chromiumExecutable
          ? { launchOptions: { executablePath: chromiumExecutable } }
          : {}),
      },
    },
    ...(runBrowserMatrix
      ? [
          { name: "firefox", use: { ...devices["Desktop Firefox"] } },
          { name: "webkit", use: { ...devices["Desktop Safari"] } },
        ]
      : []),
  ],
  webServer: [
    {
      // Shared links are kept in memory, so the tests need no database.
      command:
        "uv run --no-sync --project apps/api uvicorn --factory devvisual_api.main:run_app --host 127.0.0.1 --port 19075 --no-access-log",
      url: "http://127.0.0.1:19075/api/v1/health/ready",
      env: { DEVVISUAL_DATABASE_URL: "memory://" },
      reuseExistingServer: false,
      timeout: 30_000,
    },
    ...(runningPreviewPort
      ? []
      : [
          {
            command:
              "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4175 --strictPort",
            cwd: "apps/web",
            url: baseURL,
            reuseExistingServer: false,
            timeout: 30_000,
            env: { DEVVISUAL_API_ORIGIN: "http://127.0.0.1:19075" },
          },
        ]),
  ],
});
