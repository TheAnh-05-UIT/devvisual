import { expect, test } from "@playwright/test";

test("explains the owner class and replays changes to file mode", async ({
  page,
}) => {
  await page.goto("/workspace/linux-paths?mode=practice");
  await page.getByRole("link", { name: "Các bài" }).click();
  await page.getByRole("link", { name: "Quyền tệp" }).click();
  await expect(page).toHaveURL(/\/workspace\/linux-permissions$/);
  await page.getByRole("button", { name: "Tự thực hành" }).click();
  const command = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const row = page
    .getByRole("table", { name: "Quyền tệp mô phỏng" })
    .getByRole("row", { name: /private\.txt/ });
  const run = async (line: string) => {
    await command.fill(line);
    await command.press("Enter");
  };
  await expect(row.getByText("600", { exact: true })).toBeVisible();
  await run("chmod 044 private.txt");
  await expect(row.getByText("044", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Về đầu" }).click();
  await expect(row.getByText("600", { exact: true })).toBeVisible();
  await run("cat private.txt");
  await expect(
    page.getByRole("region", { name: "Phiên lệnh" }).getByRole("status"),
  ).toContainText("Không có quyền đọc");
  await expect(row.getByText("044", { exact: true })).toBeVisible();
  await run("cat shared.txt");
  await expect(
    page.getByRole("region", { name: "Phiên lệnh" }).getByRole("status"),
  ).toContainText("Tệp dùng chung");
  await run("cat group-denied.txt");
  await expect(
    page.getByRole("region", { name: "Phiên lệnh" }).getByRole("status"),
  ).toContainText("Không có quyền đọc");
});

test("replays pending termination in order on a narrow keyboard layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workspace/linux-processes?mode=practice");
  const command = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const table = page.getByRole("table", { name: "Tiến trình mô phỏng" });
  const worker = table.getByRole("row", { name: /101/ });
  const run = async (line: string) => {
    await command.fill(line);
    await command.press("Enter");
  };
  await run("kill -STOP 101");
  await expect(worker).toContainText("Đã dừng");
  await run("kill -TERM 101");
  await expect(worker).toContainText("TERM đang chờ");
  await run("kill -CONT 101");
  await expect(worker).toHaveCount(0);
  const previous = page.getByRole("button", { name: "Bước trước" });
  await previous.focus();
  await page.keyboard.press("Enter");
  await expect(worker).toContainText("Đang chạy");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
