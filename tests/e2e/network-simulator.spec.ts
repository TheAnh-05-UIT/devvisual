import { expect, test } from "@playwright/test";

test("replays DNS, TCP and HTTP locally and distinguishes two failures", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.getByRole("link", { name: "Khám phá khóa học" }).click();
  await page.getByRole("link", { name: "Thực hành mạng" }).click();
  await expect(page).toHaveURL(/\/workspace\/network-request$/u);
  await page.getByRole("button", { name: "Tự thực hành" }).click();

  const terminal = page.getByRole("region", { name: "Phiên lệnh" });
  const status = terminal.getByRole("status");
  const input = terminal.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const table = page.getByRole("table", { name: "Các bước kết nối" });
  await expect(table).toBeVisible();
  const requests: string[] = [];
  await page.route("**/*", (route) => {
    requests.push(route.request().url());
    return route.abort();
  });
  const run = async (command: string) => {
    await input.fill(command);
    await input.press("Enter");
  };
  const dns = table.getByRole("row", { name: /^DNS/u });
  const tcp = table.getByRole("row", { name: /^TCP/u });
  const http = table.getByRole("row", { name: /^HTTP/u });
  await run("request http://learn.test/");
  await expect(status).toHaveText("HTTP 200 OK");
  await expect(dns).toContainText("192.0.2.10");
  await expect(tcp).toContainText("Đã kết nối");
  await expect(http).toContainText("200 OK");
  const previous = page.getByRole("button", { name: "Bước trước" });
  await previous.focus();
  await page.keyboard.press("Enter");
  await expect(previous).toBeFocused();
  await expect(http).toContainText("Đã gửi GET");
  const timeline = page.getByRole("region", { name: "Dòng sự kiện" });
  await expect(timeline.getByRole("status")).toContainText("Đã gửi GET");
  await page.getByRole("button", { name: "Bước sau" }).click();
  await expect(http).toContainText("200 OK");
  await timeline
    .getByRole("button", { name: /^DNS trả địa chỉ IPv4/u })
    .click();
  await expect(dns).toContainText("192.0.2.10");
  await expect(tcp).toContainText("Chưa bắt đầu");

  await run("request http://learn.test/missing");
  await expect(status).toHaveText("HTTP 404 Not Found");
  await expect(http).toContainText("404 Not Found");
  await run("request http://missing.test/");
  await expect(status).toContainText("NXDOMAIN");
  await expect(input).not.toHaveAttribute("aria-invalid", "true");
  await expect(dns).toContainText("NXDOMAIN");
  await expect(tcp).toContainText("Chưa bắt đầu");
  await expect(http).toContainText("Chưa bắt đầu");

  await run("request http://outside.test/");
  await expect(status).toContainText("chỉ hỗ trợ");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(dns).toContainText("NXDOMAIN");
  expect(requests).toEqual([]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
