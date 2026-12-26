import { expect, test } from "@playwright/test";

const LAB = "/workspace/postgres-failover";

test("opens on the story, with one thing to press", async ({ page }) => {
  await page.goto(LAB);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Vì sao đơn “đã lưu” vẫn biến mất?",
  );
  const story = page.locator(".story");
  await expect(story.locator(".story-go")).toHaveCount(1);
  await story.getByRole("button", { name: "Đặt đơn số 3" }).click();
  await expect(story.getByText("Đơn số 3 đi tới máy chính.")).toBeVisible();
  await expect(story.getByText(/INSERT INTO orders/)).toBeVisible();
  // The steps play on by themselves up to the next choice.
  await expect(
    story.getByRole("button", { name: "Tiếp: làm nghẽn mạng" }),
  ).toBeVisible({ timeout: 15_000 });
});

test("lets the reader guess, answers without blame and keeps the focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(LAB);
  const story = page.locator(".story");
  await story.getByRole("button", { name: "Mất điện", exact: true }).click();
  await expect(story.getByText("đơn số 4 sẽ ra sao?")).toBeVisible();
  await story.getByRole("button", { name: "Vẫn còn ở db2" }).focus();
  await page.keyboard.press("Enter");
  const skip = story.getByRole("button", { name: "Tới luôn" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(story.getByText(/^Chưa phải\. db2 lên thay/)).toBeVisible();
  await expect(
    story.getByRole("button", { name: "Tiếp: sửa thế nào?" }),
  ).toBeFocused();
});

test("switches to practice and back, each with its own address", async ({
  page,
}) => {
  await page.goto(LAB);
  await page.getByRole("button", { name: "Tự thực hành" }).click();
  await expect(page).toHaveURL(/mode=practice$/);
  const command = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  await command.fill("poweroff db1");
  await command.press("Enter");
  const db1 = page.getByRole("button", { name: /^db1, Mất điện/ });
  await expect(db1).toBeVisible();
  // The parts of the picture answer to the keyboard.
  await db1.focus();
  await page.keyboard.press("Enter");
  await expect(db1).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Bật lại db1" })).toBeVisible();

  await page.getByRole("button", { name: "Xem chuyện gì xảy ra" }).click();
  await expect(page).toHaveURL(LAB);
  await page.getByRole("button", { name: "Tự thực hành" }).click();
  await expect(db1).toBeVisible();
});

for (const [width, height] of [
  [1250, 590],
  [390, 844],
] as const)
  test(`shows the picture, the sentence and the button at once at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto(LAB);
    const story = page.locator(".story");
    for (const part of [
      story.locator(".pic-stage"),
      story.locator(".story-say"),
      story.locator(".story-go"),
    ])
      await expect(part).toBeInViewport({ ratio: 0.99 });
    const stage = (await story.locator(".pic-stage").boundingBox())!;
    expect(stage.height).toBeGreaterThanOrEqual(height / 2);
    // Text as the reader sees it, after the drawing is scaled.
    const sizes = await story.locator(".pic text").evaluateAll((texts) =>
      texts.map((text) => {
        const svg = (text as SVGTextElement).ownerSVGElement!;
        return (
          parseFloat(getComputedStyle(text).fontSize) * svg.getScreenCTM()!.a
        );
      }),
    );
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(13.95);
  });
