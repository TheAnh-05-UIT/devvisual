import { expect, test } from "@playwright/test";

test("shows branch targets and resolves a merge conflict with keyboard playback", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workspace/git-staging?mode=practice", {
    waitUntil: "domcontentloaded",
  });
  await page.getByRole("link", { name: "Các bài" }).click();
  await page.getByRole("link", { name: "Nhánh và hợp nhất" }).click();
  await expect(page).toHaveURL(/\/workspace\/git-branches$/u);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.getByRole("button", { name: "Tự thực hành" }).click();
  const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  async function run(command: string) {
    await input.fill(command);
    await input.press("Enter");
  }
  await run(`edit README.md ${"a".repeat(121)}`);
  await expect(
    page.getByRole("region", { name: "Phiên lệnh" }).getByRole("status"),
  ).toContainText("tối đa 120 ký tự");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  const refs = page.getByRole("table", { name: "Nhánh và HEAD" });
  const topic = refs.getByRole("row", { name: /topic/u });
  await run("git branch topic");
  await expect(topic).toContainText("c01");
  await run("git switch topic");
  await expect(topic).toContainText("Đang chọn");
  for (const command of [
    "edit README.md Topic",
    "git add README.md",
    "git commit -m Topic",
    "git switch main",
    "edit README.md Main",
    "git add README.md",
    "git commit -m Main",
    "git merge topic",
  ])
    await run(command);
  const row = page
    .getByRole("table", { name: "Ba bản của tệp" })
    .getByRole("row", { name: /README\.md/u });
  await expect(row).toContainText("Chưa hợp nhất");
  await expect(row).toContainText("<<<<<<< HEAD");
  await expect(input).not.toHaveAttribute("aria-invalid", "true");
  await run("edit README.md Combined");
  await run("git add README.md");
  await run("git commit -m Merge");
  const commits = page.getByRole("table", { name: "Cha của commit" });
  await expect(commits.getByRole("row", { name: /c04/u })).toContainText(
    "c03, c02",
  );
  const previous = page.getByRole("button", { name: "Bước trước" });
  await previous.focus();
  await page.keyboard.press("Enter");
  await expect(refs.getByRole("row", { name: /main/u })).toContainText("c03");
  await expect(previous).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
