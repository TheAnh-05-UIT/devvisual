import { expect, test, type Page } from "@playwright/test";

const course = "/courses/linux";
function lesson(slug: string) {
  return `${course}/lessons/${slug}`;
}

const sequence = [
  ["linux-path-basics", "Từ gốc đến thư mục hiện tại"],
  ["find-your-path", "Tìm đường trong cây thư mục"],
  ["linux-file-basics", "Tệp và thư mục trong Linux"],
  ["copy-and-clean-up", "Sao chép tệp và dọn thư mục"],
  ["linux-permission-basics", "Linux chọn quyền đọc như thế nào?"],
  ["recover-file-access", "Khôi phục quyền đọc tệp"],
  ["linux-process-basics", "Tiến trình và tín hiệu Linux"],
  ["stop-and-resume-worker", "Theo dõi tiến trình nhận tín hiệu"],
] as const;

function guide(page: Page) {
  return page.getByRole("region", { name: "Nhiệm vụ" });
}

async function send(page: Page, line: string) {
  const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  await input.fill(line);
  await input.press("Enter");
}

async function next(page: Page, index: number) {
  const [slug, title] = sequence[index]!;
  const link = page
    .getByRole("navigation", { name: "Điều hướng bài học" })
    .getByRole("link", { name: `Bài tiếp theo ${title}` });
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(lesson(slug));
  await expect(
    page.getByRole("heading", { name: title, level: 1 }),
  ).toBeFocused();
}

test("reads the Linux course before recovering from a path and directory error", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/courses");
  await page.getByRole("link", { name: "Xem lộ trình Linux" }).click();
  await expect(page).toHaveURL(course);
  const outline = page.getByRole("region", { name: "Nội dung theo mô-đun" });
  await expect(outline.getByRole("link")).toHaveCount(sequence.length);
  for (const [index, [slug, title]] of sequence.entries()) {
    await expect(outline.getByRole("link").nth(index)).toHaveText(title);
    await expect(outline.getByRole("link").nth(index)).toHaveAttribute(
      "href",
      lesson(slug),
    );
  }
  const standalone = page.getByRole("region", { name: "Mô phỏng độc lập" });
  await expect(standalone.getByRole("link")).toHaveCount(4);
  await page.getByRole("link", { name: "Đọc bài đầu tiên" }).click();
  await expect(page).toHaveURL(lesson(sequence[0][0]));
  await next(page, 1);
  await send(page, "pwd");
  await expect(guide(page)).toContainText("Bước 2/4");
  await send(page, "cd no-such-directory");
  await expect(guide(page)).toContainText("Bước 2/4");
  await send(page, "cd README.txt");
  await expect(guide(page)).toContainText("Bước 3/4");
  await send(page, "cd /home/learner/projects");
  await expect(
    page.getByRole("group", { name: "Thư mục hiện tại" }),
  ).toContainText("/home/learner/projects");
  await send(page, "cd ..");
  await expect(guide(page)).toContainText("Đã xong các bước");
  await next(page, 2);
  await next(page, 3);
  await expect(guide(page)).toContainText("Bước 1/5");
  await send(page, "mkdir -p work/day");
  await send(page, "cp README.txt work/day/note.txt");
  await send(page, "rmdir work/day");
  await expect(guide(page)).toContainText("Bước 4/5");
  await send(page, "rm work/day/note.txt");
  await send(page, "rmdir work/day");
  await expect(guide(page)).toContainText("Đã xong các bước");
  await next(page, 4);
});

test("restores the owner read bit and rejects a different permission error", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(lesson("recover-file-access"));
  await send(page, "chmod 044 private.txt");
  await send(page, "cat group-denied.txt");
  await expect(guide(page)).toContainText("Bước 2/4");
  await send(page, "cat private.txt");
  await expect(guide(page)).toContainText("Bước 3/4");
  const row = page
    .getByRole("table", { name: "Quyền tệp mô phỏng" })
    .getByRole("row", { name: /private\.txt/u });
  await expect(row.getByText("044", { exact: true })).toBeVisible();
  await send(page, "chmod 600 /home/learner/private.txt");
  await send(page, "cat private.txt");
  await expect(guide(page)).toContainText("Đã xong các bước");
  await expect(row.getByText("600", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Phiên lệnh" }).getByRole("status"),
  ).toContainText("Tệp của người học.");
  await next(page, 6);
});

test("distinguishes signal permission, stopping, pending TERM and continuation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(lesson("stop-and-resume-worker"));
  await send(page, "ps -e");
  await send(page, "kill -STOP 1");
  await expect(guide(page)).toContainText("Bước 3/5");
  await send(page, "kill -STOP 101");
  await send(page, "kill 101");
  const worker = page
    .getByRole("table", { name: "Tiến trình mô phỏng" })
    .getByRole("row", { name: /101/u });
  await expect(worker).toContainText("TERM đang chờ");
  await page.getByRole("button", { name: "Bước trước" }).focus();
  await page.keyboard.press("Enter");
  await expect(guide(page)).toContainText("Bước 5/5");
  await send(page, "kill -CONT 101");
  await expect(worker).toHaveCount(0);
  await expect(guide(page)).toContainText("Đã xong các bước");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await expect(
    page
      .getByRole("navigation", { name: "Điều hướng bài học" })
      .getByRole("link", { name: "Về lộ trình Linux" }),
  ).toHaveAttribute("href", course);
});

test("keeps Linux attempts independent and the filesystem readable in dark mode", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(lesson("find-your-path"));
  await page.getByRole("combobox", { name: "Giao diện" }).selectOption("dark");
  const state = page.getByRole("region", { name: "Trạng thái" });
  const surface = await state.evaluate(
    (node) => getComputedStyle(node).backgroundColor,
  );
  await expect(state.locator(".lab-filesystem")).toHaveCSS(
    "background-color",
    surface,
    { timeout: 2000 },
  );
  await send(page, "pwd");
  await expect(guide(page)).toContainText("Bước 2/4");

  const disclosure = page.getByText("Danh sách bài thực hành", { exact: true });
  const outline = page.getByRole("navigation", {
    name: "Các bài thực hành Linux",
  });
  await disclosure.focus();
  await page.keyboard.press("Enter");
  await outline.getByRole("link", { name: "Khôi phục quyền đọc tệp" }).click();
  await expect(page).toHaveURL(lesson("recover-file-access"));
  await expect(guide(page)).toContainText("Bước 1/4");
  await expect(page.getByRole("list", { name: "Kết quả lệnh" })).toHaveCount(0);
  await send(page, "chmod 044 private.txt");
  await disclosure.click();
  await outline
    .getByRole("link", { name: "Tìm đường trong cây thư mục" })
    .click();
  await expect(guide(page)).toContainText("Bước 2/4");
  await expect(page.getByRole("list", { name: "Kết quả lệnh" })).toContainText(
    "pwd",
  );
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Đặt lại phiên" }).click();
  await expect(guide(page)).toContainText("Bước 1/4");
  await disclosure.click();
  await outline.getByRole("link", { name: "Khôi phục quyền đọc tệp" }).click();
  await expect(guide(page)).toContainText("Bước 2/4");
  await expect(
    page.getByRole("table", { name: "Quyền tệp mô phỏng" }),
  ).toContainText("044");
});
