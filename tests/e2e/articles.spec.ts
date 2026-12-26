import { expect, test } from "@playwright/test";
import { articles } from "../../apps/web/src/learning/article-catalog";

test("reaches every article and lab from the home page in three clicks", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Điều hướng chính" })
    .getByRole("link", { name: "Bài viết" })
    .click();
  await expect(page).toHaveURL(/\/articles$/u);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  for (const { slug, title } of articles) {
    await expect(
      page.getByRole("main").getByRole("link", { name: title, exact: true }),
    ).toHaveAttribute("href", `/articles/${slug}`);
  }
  await page.getByRole("link", { name: articles[3]!.title }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    articles[3]!.title,
  );
  await page.getByRole("link", { name: "Mở bài thực hành" }).click();
  await expect(page).toHaveURL(`/workspace/${articles[3]!.labs[0]}`);

  await page.goto("/workspace");
  const main = page.getByRole("main");
  for (const lab of articles.flatMap(({ labs }) => labs))
    await expect(main.locator(`a[href="/workspace/${lab}"]`)).toBeVisible();
});

for (const { slug, title } of articles) {
  test(`plays every diagram of the article: ${slug}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", ({ message }) => errors.push(message));
    await page.goto(`/articles/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    const demos = page.locator(".article-demo");
    await expect(demos.first()).toBeVisible();
    for (const demo of await demos.all()) {
      const back = demo.getByRole("button", { name: "Bước trước" });
      const next = demo.getByRole("button", { name: "Bước sau" });
      await expect(back).toHaveAttribute("aria-disabled", "true");
      const count = Number(
        (await demo.locator(".demo-actions span").innerText()).split("/")[1],
      );
      expect(count).toBeGreaterThan(0);
      for (let step = 1; step <= count; step++) {
        await next.click();
        await expect(demo.locator(".demo-actions span")).toHaveText(
          `${step}/${count}`,
        );
        await expect(
          demo.locator(".demo-story > :is(p, pre)").first(),
        ).not.toBeEmpty();
      }
      await expect(next).toHaveAttribute("aria-disabled", "true");
    }
    expect(errors).toEqual([]);
  });
}

test("runs an article diagram by itself and stops at the last step", async ({
  page,
}) => {
  await page.goto("/articles/network-request");
  const demo = page.locator(".article-demo").first();
  await demo.getByRole("button", { name: "Chạy" }).click();
  await expect(demo.getByRole("button", { name: "Dừng" })).toBeVisible();
  await expect(demo.getByRole("button", { name: "Chạy" })).toBeVisible({
    timeout: 15_000,
  });
  await expect(demo.locator(".demo-actions span")).toHaveText("7/7");
  await expect(demo.locator(".demo-story")).toContainText(
    "Máy chủ tìm thấy tài nguyên",
  );
});

test("offers the list when an article does not exist", async ({ page }) => {
  await page.goto("/articles/khong-co");
  await expect(
    page.getByRole("heading", { name: "Không tìm thấy bài viết" }),
  ).toBeFocused();
  await expect(
    page.getByRole("link", { name: articles[0]!.title }),
  ).toBeVisible();
});

test("links a lab back to its story", async ({ page }) => {
  await page.goto("/workspace/tcp-retransmission");
  await page.locator(".story-article a").click();
  await expect(page).toHaveURL("/articles/tcp");
});
