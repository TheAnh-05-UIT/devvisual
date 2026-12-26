import { expect, test } from "@playwright/test";

test("commits the index and replays the staged copy on a narrow keyboard layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.getByRole("link", { name: "Khám phá khóa học" }).click();
  await page.getByRole("link", { name: "Thực hành Git" }).click();
  await expect(page).toHaveURL(/\/workspace\/git-staging$/u);
  await page.getByRole("button", { name: "Tự thực hành" }).click();
  const table = page.getByRole("table", { name: "Ba bản của tệp" });
  const row = table.getByRole("row", { name: /README\.md/u });
  const versions = row.getByRole("cell");
  const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const run = async (command: string) => {
    await input.fill(command);
    await input.press("Enter");
  };
  await run('edit README.md "Bản đã chọn"');
  await run("git add README.md");
  await run('edit README.md "Bản mới hơn"');
  await run("git status --short");
  const terminal = page
    .getByRole("region", { name: "Phiên lệnh" })
    .getByRole("status");
  await expect(terminal).toContainText("MM README.md");
  await run('git commit -m "Lưu bản đã chọn"');
  await expect(versions).toHaveText([
    "Bản mới hơn",
    "Bản đã chọn",
    "Bản đã chọn",
  ]);

  const previous = page.getByRole("button", { name: "Bước trước" });
  await previous.focus();
  await page.keyboard.press("Enter");
  await expect(versions).toHaveText(["Bản mới hơn", "Bản đã chọn", "Bản đầu"]);
  await expect(previous).toBeFocused();
  await run("git log --oneline");
  await expect(terminal).toContainText("c02 Lưu bản đã chọn");
  await expect(versions).toHaveText([
    "Bản mới hơn",
    "Bản đã chọn",
    "Bản đã chọn",
  ]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
