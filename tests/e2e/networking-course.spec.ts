import { expect, test, type Page } from "@playwright/test";

const course = "/courses/networking";
const lesson = (slug: string) => `${course}/lessons/${slug}`;
const guide = (page: Page) => page.getByRole("region", { name: "Nhiệm vụ" });
const state = (page: Page) =>
  page.getByRole("table", { name: "Các bước kết nối" });
const input = (page: Page) =>
  page.getByRole("textbox", { name: "Lệnh mô phỏng" });

async function request(page: Page, url: string) {
  await input(page).fill(`request ${url}`);
  await input(page).press("Enter");
}

test("follows networking theory into a successful DNS to HTTP trace", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/courses");
  await page.getByRole("link", { name: "Xem lộ trình mạng máy tính" }).click();
  await expect(page).toHaveURL(course);
  const links = page
    .getByRole("region", { name: "Nội dung theo mô-đun" })
    .getByRole("link");
  const slugs = [
    "network-endpoints",
    "trace-a-request",
    "network-failure-signals",
    "diagnose-a-request",
  ];
  await expect(links).toHaveCount(slugs.length);
  for (const [index, slug] of slugs.entries()) {
    await expect(links.nth(index)).toHaveAttribute("href", lesson(slug));
  }
  await expect(
    page
      .getByRole("region", { name: "Mô phỏng độc lập" })
      .getByRole("link")
      .first(),
  ).toHaveAttribute("href", "/workspace/network-request");
  await page.getByRole("link", { name: "Đọc bài đầu tiên" }).click();
  await expect(page).toHaveURL(lesson(slugs[0]));
  const check = page.getByText("Kiểm tra nhanh", { exact: true });
  await check.focus();
  await page.keyboard.press("Enter");
  await page.getByText("Xem giải thích", { exact: true }).click();
  await expect(page.getByText(/GET yêu cầu \/missing/u)).toBeVisible();
  const next = page
    .getByRole("navigation", { name: "Điều hướng bài học" })
    .getByRole("link", { name: /Bài tiếp theo/u });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(lesson(slugs[1]));
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await request(page, "http://learn.test/");
  await expect(guide(page)).toContainText("Đã xong các bước");
  await expect(guide(page)).toContainText("chọn DNS trả địa chỉ IPv4");
  await expect(state(page)).toContainText("192.0.2.10");
  await expect(state(page)).toContainText("200 OK");
  const response = page.getByRole("region", { name: "Dòng sự kiện" });
  const dns = response.getByRole("button", { name: /^DNS trả địa chỉ IPv4/u });
  await dns.focus();
  await page.keyboard.press("Enter");
  await expect(state(page).getByRole("row", { name: /^TCP/u })).toContainText(
    "Chưa bắt đầu",
  );
  await expect(dns).toBeFocused();
  const forward = response.getByRole("button", { name: "Bước sau" });
  await forward.focus();
  for (const phase of [
    "Máy khách đã gửi SYN · cổng 80",
    "Máy chủ đã gửi SYN-ACK · cổng 80",
    "Đã kết nối · cổng 80",
  ]) {
    await page.keyboard.press("Enter");
    await expect(state(page)).toContainText(phase);
    await expect(
      state(page).getByRole("row", { name: /^HTTP/u }),
    ).toContainText("Chưa bắt đầu");
  }
  await page.keyboard.press("Enter");
  await expect(state(page)).toContainText("Đã gửi GET /");
  await expect(forward).toBeFocused();
  await next.click();
  await expect(page).toHaveURL(lesson(slugs[2]));
});

test("distinguishes NXDOMAIN from HTTP 404 without sending browser requests", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(lesson("diagnose-a-request"));
  await page.getByRole("combobox", { name: "Giao diện" }).selectOption("dark");
  await expect(input(page)).toBeVisible();
  const outgoing: string[] = [];
  await page.route("**/*", (route) => {
    outgoing.push(route.request().url());
    return route.abort();
  });

  await request(page, "http://learn.test/missing");
  await expect(guide(page)).toContainText("Bước 1/3");
  await request(page, "http://outside.test/");
  await expect(input(page)).toHaveAttribute("aria-invalid", "true");
  await expect(guide(page)).toContainText("Bước 1/3");
  await request(page, "http://missing.test/");
  await expect(input(page)).not.toHaveAttribute("aria-invalid", "true");
  await expect(guide(page)).toContainText("Bước 2/3");
  await expect(state(page).getByRole("row", { name: /^DNS/u })).toContainText(
    "NXDOMAIN",
  );
  for (const layer of [/^TCP/u, /^HTTP/u]) {
    await expect(state(page).getByRole("row", { name: layer })).toContainText(
      "Chưa bắt đầu",
    );
  }
  await request(page, "http://learn.test/missing");
  await expect(guide(page)).toContainText("Bước 3/3");
  await expect(guide(page)).toContainText("Dùng Bước trước");
  await expect(state(page)).toContainText("404 Not Found");
  await expect(state(page)).toContainText("192.0.2.10");
  await expect(state(page)).toContainText("Đã kết nối · cổng 80");
  const previous = page.getByRole("button", { name: "Bước trước" });
  await previous.focus();
  await page.keyboard.press("Enter");
  await expect(previous).toBeFocused();
  await expect(state(page)).toContainText("Đã gửi GET");
  await expect(guide(page)).toContainText("Bước 3/3");
  await request(page, "http://learn.test/");
  await expect(guide(page)).toContainText("Đã xong các bước");
  await expect(guide(page)).toContainText("Đối chiếu NXDOMAIN");
  await expect(state(page)).toContainText("200 OK");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  page.once("dialog", (dialog) => dialog.accept());
  const reset = page.getByRole("button", { name: "Đặt lại phiên" });
  await reset.focus();
  await page.keyboard.press("Enter");
  await expect(guide(page)).toContainText("Bước 1/3");
  await expect(page.getByRole("list", { name: "Kết quả lệnh" })).toHaveCount(0);
  await expect(reset).toBeFocused();
  await expect(state(page)).not.toContainText(/200 OK|404|NXDOMAIN/u);
  expect(outgoing).toEqual([]);
});
