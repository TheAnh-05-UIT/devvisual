import { expect, test } from "@playwright/test";

test("opens the catalog while preserving the standalone Docker lab", async ({
  page,
}) => {
  const externalRequests: string[] = [];
  await page.route(
    (url) => url.hostname !== "127.0.0.1",
    (route) => {
      externalRequests.push(route.request().url());
      return route.abort();
    },
  );
  await page.goto("/");
  await expect(page).toHaveTitle(/DevVisual/);
  await page.getByRole("link", { name: "Khám phá khóa học" }).click();
  await expect(page).toHaveURL(/\/courses$/u);
  await expect(page).toHaveTitle("Khóa học | DevVisual");

  const docker = page.getByRole("article", { name: "Docker & Container" });
  await expect(docker.getByText("Có lộ trình đầy đủ")).toBeVisible();
  const future = page.getByRole("region", { name: "Dự kiến" });
  await expect(future.getByRole("link")).toHaveCount(0);
  await expect(future.getByText("Cloud Computing")).toBeVisible();
  await expect(future.getByText("Kubernetes")).toHaveCount(0);
  await expect(
    page.getByRole("article", { name: "Kubernetes" }).getByRole("link"),
  ).toHaveCount(2);

  await docker.getByRole("link", { name: "Thực hành Docker" }).click();
  await expect(page).toHaveURL(/\/workspace\/docker-lifecycle$/u);
  await expect(
    page.getByRole("link", { name: "DevVisual, trang chủ" }),
  ).toHaveCSS("gap", "10px");
  await page.getByRole("link", { name: "Các bài" }).click();
  await expect(page).toHaveURL(/\/workspace$/u);
  await expect(
    page.getByRole("heading", { name: "Phòng thực hành" }),
  ).toBeVisible();
  expect(externalRequests).toEqual([]);
});

test("runs the Compose demo and shows what breaks without db", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const demo = page.getByRole("region", { name: "Sơ đồ Compose chạy thử" });
  const node = (name: RegExp) => demo.getByRole("button", { name });
  await expect(node(/^web, Đang chạy/)).toBeVisible();
  const stop = demo.getByRole("button", { name: "Tắt db" });
  await stop.click();
  await expect(node(/^db, Đã dừng/)).toBeVisible();
  await expect(node(/^api, Thiếu db/)).toBeVisible();
  const story = demo.locator(".demo-story");
  await expect(story).toContainText("db đã dừng");
  const start = demo.getByRole("button", { name: "Bật lại db" });
  for (const element of [node(/^web, /), start, story]) {
    await expect(element).toBeVisible();
    const box = await element.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(844);
  }
  await page.reload();
  await expect(stop).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Chuyển đến nội dung chính" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Khám phá khóa học" }),
  ).toBeFocused();
  await stop.focus();
  await page.keyboard.press("Enter");
  await expect(node(/^db, Đã dừng/)).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(node(/^db, Chạy, khỏe mạnh/)).toBeVisible();
  await page.getByRole("link", { name: "Docker & Container" }).click();
  await expect(page).toHaveURL(/\/courses\/docker$/u);
  await expect(
    page.getByRole("heading", { name: "Docker & Container", level: 1 }),
  ).toBeFocused();
  await page.goto("/courses#docker");
  await expect(
    page.getByRole("article", { name: "Docker & Container" }),
  ).toBeFocused();
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`reflows the catalog and uses readable ${colorScheme} contrast`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/courses");
      const docker = page.getByRole("article", { name: "Docker & Container" });
      await expect(docker).toBeVisible();
      const result = await docker.evaluate((card) => {
        function luminance(color: string) {
          const rgb = color.match(/\d+/g)?.slice(0, 3).map(Number);
          if (rgb?.length !== 3)
            throw new Error(`Expected an RGB color: ${color}`);
          return rgb.reduce((total, channel, i) => {
            const value = channel / 255;
            const linear =
              value <= 0.04045
                ? value / 12.92
                : ((value + 0.055) / 1.055) ** 2.4;
            return total + linear * ([0.2126, 0.7152, 0.0722][i] ?? 0);
          }, 0);
        }
        const surface = luminance(getComputedStyle(card).backgroundColor);
        const status = card.querySelector(".course-status")!;
        const foreground = luminance(getComputedStyle(status).color);
        return {
          width: document.documentElement.scrollWidth,
          surface,
          ratio:
            (Math.max(foreground, surface) + 0.05) /
            (Math.min(foreground, surface) + 0.05),
        };
      });
      expect(result.width).toBeLessThanOrEqual(width);
      expect(result.ratio).toBeGreaterThanOrEqual(4.5);
      if (colorScheme === "dark") expect(result.surface).toBeLessThan(0.1);
      else expect(result.surface).toBeGreaterThan(0.9);
    }
  });
}
