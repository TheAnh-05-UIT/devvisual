import { expect, test } from "@playwright/test";

test("runs a virtual Docker container through its lifecycle and replays creation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: "Khám phá khóa học" }).click();
  await page.getByRole("link", { name: "Thực hành Docker" }).click();
  await expect(page).toHaveURL(/\/workspace\/docker-lifecycle$/u);
  await page.getByRole("button", { name: "Tự thực hành" }).click();
  const entry = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const images = page.getByRole("table", { name: "Image cục bộ" });
  const containers = page.getByRole("table", { name: "Container mô phỏng" });
  const demo = containers.getByRole("row", { name: /demo/u });
  const terminal = page
    .getByRole("region", { name: "Phiên lệnh" })
    .getByRole("status");
  async function run(line: string) {
    await entry.fill(line);
    await entry.press("Enter");
  }
  await expect(images.getByText("Chưa có image")).toBeVisible();
  await run("docker run -d --name demo busybox:1.37.0 sleep 600");
  await expect(images.getByText("busybox:1.37.0")).toBeVisible();
  await expect(demo).toContainText("Đang chạy");
  const previous = page.getByRole("button", { name: "Bước trước" });
  await previous.focus();
  await page.keyboard.press("Enter");
  await expect(demo).toContainText("Đã tạo");
  await expect(previous).toBeFocused();
  await run("docker stop demo");
  await expect(demo).toContainText("Đã dừng");
  await run("docker ps");
  await expect(terminal).toHaveText("CONTAINER ID IMAGE STATUS PORTS NAMES");
  await run("docker ps -a");
  await expect(terminal).toContainText(/Exited \(137\)\s+demo/u);
  await run("docker start demo");
  await expect(demo).toContainText("c01");
  await expect(demo).toContainText("Đang chạy");
  await run("docker rm demo");
  await expect(terminal).toContainText("Hãy dừng container");
  await run("docker stop demo");
  await run("docker rm demo");
  await expect(demo).toHaveCount(0);
  await expect(images.getByText("busybox:1.37.0")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
