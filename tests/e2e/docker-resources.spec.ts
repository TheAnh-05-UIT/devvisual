import { expect, test, type Page } from "@playwright/test";

async function openResources(page: Page) {
  await page.goto("/workspace/docker-lifecycle?mode=practice", {
    waitUntil: "domcontentloaded",
  });
  await page.getByRole("link", { name: "Các bài" }).click();
  await page.getByRole("link", { name: "Mạng, cổng và volume" }).click();
  await expect(page).toHaveURL(/\/workspace\/docker-resources$/u);
  await page.getByRole("button", { name: "Tự thực hành" }).click();
  const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  return async (line: string) => {
    await input.fill(line);
    await input.press("Enter");
  };
}

test("changes name-based reachability and replays a loopback mapping", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const command = await openResources(page);
  await page.addStyleTag({ content: "html { font-size: 125%; }" });
  await command("docker network create lab");
  await command(
    "docker run -d --name web --network lab -p 127.0.0.1:8080:80 busybox:1.37.0 httpd -f -p 80",
  );
  await command("docker run -d --name client busybox:1.37.0 httpd -f -p 80");
  const status = page
    .getByRole("region", { name: "Phiên lệnh" })
    .getByRole("status");
  await command("probe container client web");
  await expect(status).toContainText("mạng lab");
  await command("docker network connect lab client");
  await command("probe container client web");
  await expect(status).toContainText("TCP 80 · web");
  await command("probe host 8080");
  await expect(status).toContainText("127.0.0.1:8080 → web:80");

  const web = page
    .getByRole("table", { name: "Kết nối container" })
    .getByRole("row", { name: /web/u });
  await command("docker stop web");
  await expect(web).toContainText("Chưa hoạt động");
  const previous = page.getByRole("button", { name: "Bước trước" });
  await previous.focus();
  await page.keyboard.press("Enter");
  await expect(web).toContainText("Đang hoạt động");
  await expect(previous).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});

test("reads a stored note after replacing its container", async ({ page }) => {
  const command = await openResources(page);
  const volumes = page.getByRole("table", { name: "Volume mô phỏng" });
  await command("docker volume create notes");
  await command(
    "docker run -d --name writer --mount type=volume,src=notes,dst=/data busybox:1.37.0 httpd -f -p 80",
  );
  await command('note write writer "Dữ liệu giữ lại"');
  await command("docker stop writer");
  await command("docker rm writer");
  await expect(volumes).toContainText("Dữ liệu giữ lại");
  await expect(volumes.getByText("Chưa gắn")).toBeVisible();
  await command(
    "docker run -d --name reader --mount type=volume,src=notes,dst=/data busybox:1.37.0 httpd -f -p 80",
  );
  await command("note read reader");
  await expect(
    volumes.getByRole("cell", { name: "reader", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Phiên lệnh" }).getByRole("status"),
  ).toHaveText("Dữ liệu giữ lại");
});
