import { expect, test, type Page } from "@playwright/test";

// Every width from a small phone to a laptop. A gap between two breakpoints
// is where a page starts to scroll sideways.
const WIDTHS = Array.from({ length: 50 }, (_, index) => 320 + index * 20);
const COMPOSE = "/workspace/docker-compose?mode=practice";

const PAGES: Readonly<Record<string, (page: Page) => Promise<unknown>>> = {
  "/": (page) => page.getByRole("heading", { level: 1 }).waitFor(),
  "/articles": (page) => page.getByRole("heading", { level: 1 }).waitFor(),
  "/articles/tcp": (page) => page.locator("figure").first().waitFor(),
  "/courses": (page) => page.getByRole("heading", { level: 1 }).waitFor(),
  "/courses/docker": (page) =>
    page.getByRole("heading", { level: 1 }).waitFor(),
  "/courses/docker/lessons/volume-persistence": (page) =>
    page.getByRole("heading", { level: 1 }).waitFor(),
  "/workspace": (page) =>
    page.getByRole("navigation", { name: "Danh sách bài học" }).waitFor(),
  "/workspace/postgres-failover": (page) =>
    page.getByRole("button", { name: "Đặt đơn số 3" }).waitFor(),
  "/workspace/tcp-retransmission?mode=practice": (page) =>
    page.getByRole("textbox", { name: "Lệnh mô phỏng" }).waitFor(),
  [COMPOSE]: async (page) => {
    await page.getByRole("button", { name: "Chạy file này" }).click();
    await page.getByRole("button", { name: /^web, Đang chạy/ }).waitFor();
  },
};

for (const [path, ready] of Object.entries(PAGES))
  test(`${path} never scrolls sideways from 320 to 1300px`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(path);
    await ready(page);
    const wide: number[] = [];
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 720 });
      const over = await page.evaluate(
        () =>
          new Promise<number>((done) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                const root = document.documentElement;
                done(root.scrollWidth - root.clientWidth);
              }),
            ),
          ),
      );
      if (over > 0) wide.push(width);
    }
    expect(wide).toEqual([]);
  });
