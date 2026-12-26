import { expect, test } from "@playwright/test";

test("teaches virtual paths and file operations through the shared workspace", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Khám phá khóa học" }).click();
  await page.getByRole("link", { name: "Thực hành Linux" }).click();
  await expect(page).toHaveURL(/\/workspace\/linux-paths$/);
  await page.getByRole("link", { name: "Các bài" }).click();
  await page.getByRole("link", { name: "Tệp và thư mục" }).click();
  await expect(page).toHaveURL(/\/workspace\/linux-files$/);
  await page.getByRole("button", { name: "Tự thực hành" }).click();
  const command = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const state = page.getByRole("region", { name: "Trạng thái" });
  const timeline = page.getByRole("region", { name: "Dòng sự kiện" });
  const terminal = page.getByRole("region", { name: "Phiên lệnh" });
  const run = async (line: string) => {
    await command.fill(line);
    await command.press("Enter");
  };
  await expect(
    state
      .getByRole("group", { name: "Thư mục hiện tại" })
      .getByText("/home/learner", { exact: true }),
  ).toBeVisible();
  await run("mkdir -p work/day");
  await expect(state.getByText("day", { exact: true })).toBeVisible();
  await timeline.getByRole("button", { name: "Về đầu" }).click();
  await timeline.getByRole("button", { name: "Bước sau" }).click();
  await expect(state.getByText("work", { exact: true })).toBeVisible();
  await expect(state.getByText("day", { exact: true })).toHaveCount(0);
  await run("cp README.txt work/day/note.txt");
  await expect(state.getByText("note.txt", { exact: true })).toBeVisible();
  await run("rmdir work/day");
  await expect(terminal.getByRole("status")).toContainText("không rỗng");
  await expect(state.getByText("note.txt", { exact: true })).toBeVisible();
  await run("rm work/day/note.txt");
  await run("rmdir work/day");
  await expect(state.getByText("day", { exact: true })).toHaveCount(0);
});

test("keeps the Linux filesystem operable at 320px with reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workspace/linux-paths?mode=practice");
  const skip = page.getByRole("link", { name: "Chuyển đến nội dung chính" });
  await expect(skip).toBeAttached();
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  const command = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  await command.fill("cd projects");
  await command.press("Enter");
  await expect(
    page
      .getByRole("group", { name: "Thư mục hiện tại" })
      .getByText("/home/learner/projects", { exact: true }),
  ).toBeVisible();
  await command.fill(
    "mkdir -p abcdefghi/abcdefghi/abcdefghi/abcdefghi/abcdefghi/abcdefghi",
  );
  await command.press("Enter");
  await expect(
    page.getByRole("status").filter({ hasText: "Đã chạy lệnh." }),
  ).toHaveCount(1);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
