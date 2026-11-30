import { expect, test } from "@playwright/test";

test("renders the DevVisual learning platform landing page", async ({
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
  await expect(
    page.getByRole("heading", {
      name: "Hiểu cách công nghệ vận hành",
      level: 1,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Khám phá lộ trình" }),
  ).toHaveAttribute("href", "#lo-trinh");
  const learningPaths = page.getByRole("region", {
    name: "Chọn điều bạn muốn hiểu",
  });
  await expect(learningPaths.getByText("DỰ KIẾN")).toHaveCount(6);
  await expect(learningPaths.getByText("ĐANG ĐƯỢC PHÁT TRIỂN")).toHaveCount(0);
  await expect(
    learningPaths.getByRole("link", { name: "Bắt đầu học Linux" }),
  ).toHaveAttribute("href", "/workspace/linux-paths");
  await expect(
    learningPaths.getByRole("link", { name: "Bắt đầu học Git" }),
  ).toHaveAttribute("href", "/workspace/git-staging");
  await expect(
    learningPaths.getByRole("link", { name: "Bắt đầu học Docker" }),
  ).toHaveAttribute("href", "/workspace/docker-lifecycle");
  await expect(
    learningPaths.getByRole("link", { name: "Bắt đầu học mạng" }),
  ).toHaveAttribute("href", "/workspace/network-request");
  expect(externalRequests).toEqual([]);
});

test("keeps learning cards readable on a narrow viewport", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Chuyển đến nội dung chính" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Khám phá lộ trình" }),
  ).toBeFocused();

  const measured = await page.evaluate(() => {
    function luminance(color: string) {
      const rgb = color.match(/\d+/g)?.slice(0, 3).map(Number);
      if (rgb?.length !== 3) throw new Error(`Expected an RGB color: ${color}`);
      return rgb.reduce((total, channel, i) => {
        const value = channel / 255;
        const linear =
          value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
        return total + linear * ([0.2126, 0.7152, 0.0722][i] ?? 0);
      }, 0);
    }

    const samples = [
      [".path-level-available", ".path-card"],
      [".path-level-planned", ".path-card"],
      [".path-description", ".path-card"],
      [".path-card-footer > span:first-child", ".path-card"],
      ['.nav-link[href="#cach-hoc"]', "html"],
      [".hero-note", "html"],
      [".section-caption", "html"],
      [".approach-steps p", "html"],
    ];
    const contrast = samples.map(([selector, surface]) => {
      const sample = document.querySelector(selector);
      const backgroundSurface = sample?.closest(surface);
      if (!sample || !backgroundSurface)
        throw new Error(`Missing contrast sample: ${selector}`);
      const foreground = luminance(getComputedStyle(sample).color);
      const background = luminance(
        getComputedStyle(backgroundSurface).backgroundColor,
      );
      return {
        selector,
        ratio:
          (Math.max(foreground, background) + 0.05) /
          (Math.min(foreground, background) + 0.05),
      };
    });
    return {
      viewport: innerWidth,
      contentWidth: document.documentElement.scrollWidth,
      contrast,
    };
  });

  expect(measured.contentWidth).toBeLessThanOrEqual(measured.viewport);
  for (const { selector, ratio } of measured.contrast) {
    expect(ratio, selector).toBeGreaterThanOrEqual(4.5);
  }
  const contact = await page
    .getByRole("link", { name: "Liên hệ" })
    .boundingBox();
  expect(contact?.height).toBeGreaterThanOrEqual(24);
});
