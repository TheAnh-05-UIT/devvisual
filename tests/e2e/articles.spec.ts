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
  const list = page.getByRole("navigation", { name: "Danh sách bài học" });
  for (const lab of articles.flatMap(({ labs }) => labs))
    await expect(list.locator(`a[href="/workspace/${lab}"]`)).toBeVisible();
});

for (const { slug, title } of articles) {
  test(`plays every picture and answers every guess: ${slug}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", ({ message }) => errors.push(message));
    await page.goto(`/articles/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    const stories = page.locator(".article-story");
    await expect(stories.first()).toBeVisible();
    for (const story of await stories.all()) {
      const again = story.getByRole("button", { name: "Xem lại từ đầu" });
      for (let step = 0; step < 60 && !(await again.isVisible()); step++) {
        await story.locator(".story-act button").first().click();
        await expect(story.locator(".story-say")).not.toBeEmpty();
      }
      await expect(again).toBeVisible();
    }
    for (const guess of await page.locator(".article-guess").all()) {
      await guess.getByRole("button").first().click();
      await expect(guess.getByRole("status")).toHaveText(
        /^(Đúng rồi|Chưa phải)\. ./u,
      );
      await expect(guess.getByRole("button", { name: "đáp án" })).toHaveCount(
        1,
      );
    }
    expect(errors).toEqual([]);
  });
}

for (const [width, height] of [
  [1250, 590],
  [390, 844],
] as const)
  test(`shows a live picture on the first screen of an article at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    for (const { slug } of articles) {
      await page.goto(`/articles/${slug}`);
      await expect(
        page.locator(".article-story .pic-stage").first(),
      ).toBeInViewport({ ratio: 0.6 });
    }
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
