import { expect, test, type Page } from "@playwright/test";

const course = "/courses/git";
const lesson = (slug: string) => `${course}/lessons/${slug}`;
const guide = (page: Page) => page.getByRole("region", { name: "Nhiệm vụ" });
const terminal = (page: Page) =>
  page.getByRole("region", { name: "Phiên lệnh" }).getByRole("status");
const versions = (page: Page) =>
  page
    .getByRole("table", { name: "Ba bản của tệp" })
    .getByRole("row", { name: /README\.md/u })
    .getByRole("cell");

async function send(page: Page, ...commands: string[]) {
  const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  for (const command of commands) {
    await input.fill(command);
    await input.press("Enter");
  }
}

test("reads the Git course and commits the staged version by keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/courses");
  await page.getByRole("link", { name: "Xem lộ trình Git" }).click();
  await expect(page).toHaveURL(course);
  const outline = page.getByRole("region", { name: "Nội dung theo mô-đun" });
  const slugs = [
    "git-three-states",
    "stage-a-snapshot",
    "git-branches-and-merges",
    "resolve-a-conflict",
  ];
  await expect(outline.getByRole("link")).toHaveCount(slugs.length);
  for (const [index, slug] of slugs.entries()) {
    await expect(outline.getByRole("link").nth(index)).toHaveAttribute(
      "href",
      lesson(slug),
    );
  }
  const standalone = page.getByRole("region", { name: "Mô phỏng độc lập" });
  await expect(standalone.getByRole("link").nth(0)).toHaveAttribute(
    "href",
    "/workspace/git-staging",
  );
  await expect(standalone.getByRole("link").nth(1)).toHaveAttribute(
    "href",
    "/workspace/git-branches",
  );
  await page.getByRole("link", { name: "Đọc bài đầu tiên" }).click();
  await expect(page).toHaveURL(lesson(slugs[0]));
  const next = page
    .getByRole("navigation", { name: "Điều hướng bài học" })
    .getByRole("link", { name: /Bài tiếp theo/u });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(lesson(slugs[1]));
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();

  await send(
    page,
    'edit README.md "Bản đã chọn"',
    "git add README.md",
    'edit README.md "Bản mới hơn"',
    "git log --oneline",
  );
  await expect(guide(page)).toContainText("Bước 4/5");
  await send(page, "git status --short");
  await expect(terminal(page)).toContainText("MM README.md");
  await send(page, 'git commit -m "Lưu bản đã chọn"');
  await expect(guide(page)).toContainText("Đã xong các bước");
  await expect(versions(page)).toHaveText([
    "Bản mới hơn",
    "Bản đã chọn",
    "Bản đã chọn",
  ]);
  await next.click();
  await expect(page).toHaveURL(lesson(slugs[2]));
});

test("resolves a modeled merge conflict and replays it at phone width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(lesson("resolve-a-conflict"));
  await page.getByRole("combobox", { name: "Giao diện" }).selectOption("dark");
  await send(
    page,
    "git branch topic",
    "git switch topic",
    "edit README.md Topic",
    "git add README.md",
    "git commit -m Topic",
    "git switch main",
    "edit README.md Main",
    "git add README.md",
    "git commit -m Main",
    "git merge topic",
  );
  await expect(guide(page)).toContainText("Bước 7/9");
  await expect(versions(page)).toContainText([/<<<<<<< HEAD/u]);
  const state = page.getByRole("region", { name: "Trạng thái" });
  const surface = await state.evaluate(
    (node) => getComputedStyle(node).backgroundColor,
  );
  await expect(
    state.getByText("Đang hợp nhất với", { exact: false }),
  ).toHaveCSS("background-color", surface, { timeout: 2000 });
  await expect(state.getByText(/HEAD c03 · Main/u)).toHaveCSS(
    "background-color",
    surface,
  );
  await send(page, "git commit -m Early");
  await expect(terminal(page)).toContainText("xung đột");
  await expect(guide(page)).toContainText("Bước 7/9");
  const previous = page.getByRole("button", { name: "Bước trước" });
  await previous.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(versions(page)).not.toContainText([/<<<<<<< HEAD/u]);
  await expect(guide(page)).toContainText("Bước 7/9");
  await expect(previous).toBeFocused();
  await send(page, "edit README.md Combined", "git add README.md");
  await expect(guide(page)).toContainText("Bước 9/9");
  await send(page, "git commit -m Merge");
  await expect(guide(page)).toContainText("Đã xong các bước");
  const parents = page.getByRole("table", { name: "Cha của commit" });
  await expect(parents.getByRole("row", { name: /c04/u })).toContainText(
    "c03, c02",
  );
  await previous.focus();
  for (let count = 0; count < 4; count += 1) {
    await page.keyboard.press("Enter");
  }
  await expect(previous).toBeFocused();
  await expect(versions(page)).toContainText([/<<<<<<< HEAD/u]);
  await expect(guide(page)).toContainText("Đã xong các bước");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Đặt lại phiên" }).click();
  await expect(guide(page)).toContainText("Bước 1/9");
  await expect(versions(page)).toHaveText(["Bản đầu", "Bản đầu", "Bản đầu"]);
  await expect(page.getByRole("list", { name: "Kết quả lệnh" })).toHaveCount(0);
});
