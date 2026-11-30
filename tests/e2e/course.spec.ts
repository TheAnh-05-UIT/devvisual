import { expect, test } from "@playwright/test";

test("reads the Docker preview in order before entering the practice lab", async ({
  page,
}) => {
  await page.goto("/courses");
  const card = page.getByRole("article", { name: "Docker & Container" });
  await card.getByRole("link", { name: "Xem lộ trình Docker" }).click();
  await expect(page).toHaveURL(/\/courses\/docker$/u);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(
    page.getByRole("heading", { name: "Mục tiêu học tập" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Kiến thức cần có" }),
  ).toBeVisible();
  await expect(
    page.getByText("Dự kiến", { exact: true }).first(),
  ).toBeVisible();

  await page.getByRole("link", { name: "Đọc bài đầu tiên" }).click();
  await expect(
    page.getByRole("heading", { name: "Vì sao cần Docker?", level: 1 }),
  ).toBeFocused();
  const sequence = page.getByRole("navigation", { name: "Thứ tự bài đọc" });
  await expect(sequence.getByRole("link", { name: /Bài trước/u })).toHaveCount(
    0,
  );
  await sequence.getByRole("link", { name: /Bài tiếp theo/u }).click();
  await expect(
    page.getByRole("heading", {
      name: "Docker hoạt động như thế nào?",
      level: 1,
    }),
  ).toBeFocused();
  await expect(
    page.getByRole("heading", { name: "Client, daemon và registry" }),
  ).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { name: "Vì sao cần Docker?", level: 1 }),
  ).toBeFocused();
  await page.goForward();
  await expect(
    page.getByRole("heading", {
      name: "Docker hoạt động như thế nào?",
      level: 1,
    }),
  ).toBeFocused();

  await sequence.getByRole("link", { name: /Bài trước/u }).click();
  await expect(
    page.getByRole("heading", { name: "Vì sao cần Docker?", level: 1 }),
  ).toBeFocused();
  await sequence.getByRole("link", { name: /Bài tiếp theo/u }).click();
  await page
    .getByRole("link", { name: "Thử mô phỏng vòng đời container" })
    .click();
  await expect(
    page.getByRole("textbox", { name: "Lệnh mô phỏng" }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/workspace\/docker-lifecycle$/u);
});

test("recovers from unknown course and lesson URLs", async ({ page }) => {
  await page.goto("/courses/unknown");
  await expect(
    page.getByRole("heading", { name: "Không tìm thấy khóa học" }),
  ).toBeFocused();
  await page.getByRole("link", { name: "Về danh mục khóa học" }).click();
  await expect(page).toHaveURL(/\/courses$/u);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();

  await page.goto("/courses/docker/lessons/unpublished");
  await expect(
    page.getByRole("heading", { name: "Không tìm thấy bài đọc" }),
  ).toBeFocused();
  await page.getByRole("link", { name: "Về lộ trình Docker" }).click();
  await expect(page).toHaveURL(/\/courses\/docker$/u);
});

test("offers an honest Linux outline and a working practice entry", async ({
  page,
}) => {
  await page.goto("/courses/linux");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Linux & Hệ điều hành",
  );
  await expect(
    page.getByRole("link", { name: "Đọc bài đầu tiên" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Tệp và thư mục" }),
  ).toHaveAttribute("href", "/workspace/linux-files");
  await page
    .getByRole("link", { name: "Thực hành Linux", exact: true })
    .click();
  await expect(page).toHaveURL(/\/workspace\/linux-paths$/u);
  await expect(
    page.getByRole("textbox", { name: "Lệnh mô phỏng" }),
  ).toBeVisible();
});

test("every available outline opens its registered simulator routes", async ({
  page,
}) => {
  const practiceRoutes = {
    docker: [
      ["Vòng đời container", "docker-lifecycle"],
      ["Mạng và lưu trữ container", "docker-resources"],
    ],
    linux: [
      ["Đường dẫn và vị trí", "linux-paths"],
      ["Tệp và thư mục", "linux-files"],
      ["Quyền tệp", "linux-permissions"],
      ["Tiến trình", "linux-processes"],
    ],
    git: [
      ["Vùng staging và commit", "git-staging"],
      ["Nhánh và hợp nhất", "git-branches"],
    ],
    networking: [["Hành trình của một yêu cầu", "network-request"]],
  } as const;
  for (const [topic, labs] of Object.entries(practiceRoutes)) {
    await page.goto(`/courses/${topic}`);
    const outline = page.getByRole("region", { name: "Nội dung theo mô-đun" });
    await expect(outline).toBeVisible();
    await expect(outline.getByRole("link")).toHaveCount(
      labs.length + (topic === "docker" ? 2 : 0),
    );
    for (const [name, id] of labs) {
      await expect(
        outline.getByRole("link", { name, exact: true }),
      ).toHaveAttribute("href", `/workspace/${id}`);
    }
    for (const [, id] of labs) {
      await page.goto(`/workspace/${id}`);
      await expect(
        page.getByRole("textbox", { name: "Lệnh mô phỏng" }),
      ).toBeVisible();
    }
  }
});

test("persists explicit themes and follows the system when selected", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const setting = page.getByRole("combobox", { name: "Giao diện" });
  const shell = page.locator(".learning-app");
  await expect(setting).toHaveValue("system");
  await page.getByRole("link", { name: "Khám phá khóa học" }).click();
  await setting.selectOption("dark");
  await expect(
    page.getByRole("link", { name: "DevVisual, trang chủ" }),
  ).toHaveCSS("color", "rgb(236, 244, 238)");
  await expect(
    page.getByRole("link", { name: "Mở phòng thực hành" }),
  ).toHaveCSS("color", "rgb(236, 244, 238)");
  await expect(page.getByRole("link", { name: "Liên hệ" })).toHaveCSS(
    "color",
    "rgb(169, 189, 177)",
  );
  await page.goBack();
  await expect(setting).toHaveValue("dark");
  await expect(shell).toHaveCSS("background-color", "rgb(17, 26, 23)");
  await page.getByRole("link", { name: "Khám phá khóa học" }).click();
  await page.reload();
  await expect(setting).toHaveValue("dark");
  await expect(shell).toHaveCSS("background-color", "rgb(17, 26, 23)");

  await page.emulateMedia({ colorScheme: "dark" });
  await setting.selectOption("light");
  await expect(shell).toHaveCSS("background-color", "rgb(246, 248, 245)");
  await setting.selectOption("system");
  await expect(shell).toHaveCSS("background-color", "rgb(17, 26, 23)");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(shell).toHaveCSS("background-color", "rgb(246, 248, 245)");
});

test("uses system colors and stays usable when storage is blocked", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Storage is blocked", "SecurityError");
      },
    });
  });
  await page.goto("/courses/docker");
  const setting = page.getByRole("combobox", { name: "Giao diện" });
  await expect(setting).toHaveValue("system");
  await expect(page.locator(".learning-app")).toHaveCSS(
    "background-color",
    "rgb(17, 26, 23)",
  );
  await setting.selectOption("light");
  await expect(page.locator(".learning-app")).toHaveCSS(
    "background-color",
    "rgb(246, 248, 245)",
  );
});
