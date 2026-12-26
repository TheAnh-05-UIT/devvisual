import { expect, test } from "@playwright/test";

test("opens the complete Docker course and keeps standalone practice available", async ({
  page,
}) => {
  await page.goto("/courses");
  const card = page.getByRole("article", { name: "Docker & Container" });
  await expect(card.getByText("Có lộ trình đầy đủ")).toBeVisible();
  await card.getByRole("link", { name: "Xem lộ trình Docker" }).click();
  await expect(page).toHaveURL(/\/courses\/docker$/u);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(
    page.getByRole("heading", { name: "Mục tiêu học tập" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Kiến thức cần có" }),
  ).toBeVisible();
  const standalone = page.getByRole("region", { name: "Mô phỏng độc lập" });
  await expect(standalone.getByRole("link")).toHaveCount(2);

  await page.getByRole("link", { name: "Đọc bài đầu tiên" }).click();
  const first = page.getByRole("heading", {
    name: "Vì sao cần Docker?",
    level: 1,
  });
  const second = page.getByRole("heading", {
    name: "Máy ảo, tiến trình và cách ly",
    level: 1,
  });
  await expect(first).toBeFocused();
  const sequence = page.getByRole("navigation", { name: "Điều hướng bài học" });
  await expect(sequence.getByRole("link", { name: /Bài trước/u })).toHaveCount(
    0,
  );
  await sequence.getByRole("link", { name: /Bài tiếp theo/u }).click();
  await expect(second).toBeFocused();
  await page.goBack();
  await expect(first).toBeFocused();
  await page.goForward();
  await expect(second).toBeFocused();
  await sequence.getByRole("link", { name: /Bài trước/u }).click();
  await expect(first).toBeFocused();

  await page.goto("/courses/docker");
  await standalone.getByRole("link", { name: "Vòng đời container" }).click();
  await page.getByRole("button", { name: "Tự thực hành" }).click();
  await expect(
    page.getByRole("textbox", { name: "Lệnh mô phỏng" }),
  ).toBeVisible();
  await expect(page).toHaveURL(
    /\/workspace\/docker-lifecycle\?mode=practice$/u,
  );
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
    page.getByRole("heading", { name: "Không tìm thấy bài học" }),
  ).toBeFocused();
  await page.getByRole("link", { name: "Về lộ trình Docker" }).click();
  await expect(page).toHaveURL(/\/courses\/docker$/u);
});

test("offers Linux reading and preserves standalone file practice", async ({
  page,
}) => {
  await page.goto("/courses/linux");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Linux & Hệ điều hành",
  );
  await expect(
    page.getByRole("link", { name: "Đọc bài đầu tiên" }),
  ).toHaveAttribute("href", "/courses/linux/lessons/linux-path-basics");
  await expect(
    page
      .getByRole("region", { name: "Mô phỏng độc lập" })
      .getByRole("link", { name: "Tệp và thư mục" }),
  ).toHaveAttribute("href", "/workspace/linux-files");
  await page
    .getByRole("region", { name: "Mô phỏng độc lập" })
    .getByRole("link", { name: "Đường dẫn và vị trí" })
    .click();
  await expect(page).toHaveURL(/\/workspace\/linux-paths$/u);
  await page.getByRole("button", { name: "Tự thực hành" }).click();
  await expect(
    page.getByRole("textbox", { name: "Lệnh mô phỏng" }),
  ).toBeVisible();
});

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
  networking: [
    ["Hành trình của một yêu cầu", "network-request"],
    ["DNS nhiều tầng và bộ nhớ đệm", "dns-resolution"],
    ["Chia mạng thành subnet", "subnet-planning"],
    ["Gói tin tìm đường", "network-routing"],
    ["TCP mất gói và gửi lại", "tcp-retransmission"],
    ["HTTPS và cân bằng tải", "https-load-balancer"],
  ],
  kubernetes: [["Kubernetes tự phục hồi", "kubernetes-self-healing"]],
  cicd: [["Từ commit đến người dùng", "cicd-pipeline"]],
  database: [["PostgreSQL khi primary chết", "postgres-failover"]],
  iac: [["Terraform lập kế hoạch", "terraform-plan"]],
  monitoring: [["Từ quá tải đến tin nhắn", "prometheus-alerts"]],
} as const;
for (const [topic, labs] of Object.entries(practiceRoutes)) {
  test(`every available outline opens its registered simulator routes: ${topic}`, async ({
    page,
  }) => {
    await page.goto(`/courses/${topic}`);
    const outline = page.getByRole("region", {
      name: "Mô phỏng độc lập",
    });
    await expect(outline).toBeVisible();
    await expect(outline.getByRole("link")).toHaveCount(labs.length);
    for (const [name, id] of labs) {
      await expect(outline.getByRole("link", { name })).toHaveAttribute(
        "href",
        `/workspace/${id}`,
      );
    }
    for (const [, id] of labs) {
      await page.goto(`/workspace/${id}?mode=practice`);
      await expect(
        page.getByRole("textbox", { name: "Lệnh mô phỏng" }),
      ).toBeVisible();
    }
  });
}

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
  ).toHaveCSS("color", "rgb(239, 240, 244)");
  await expect(
    page.getByRole("link", { name: "Khóa học", exact: true }),
  ).toHaveCSS("color", "rgb(239, 240, 244)");
  await expect(page.getByRole("link", { name: "Liên hệ" })).toHaveCSS(
    "color",
    "rgb(169, 175, 188)",
  );
  await page.goBack();
  await expect(setting).toHaveValue("dark");
  await expect(shell).toHaveCSS("background-color", "rgb(19, 21, 25)");
  await page.getByRole("link", { name: "Khám phá khóa học" }).click();
  await page.reload();
  await expect(setting).toHaveValue("dark");
  await expect(shell).toHaveCSS("background-color", "rgb(19, 21, 25)");

  await page.emulateMedia({ colorScheme: "dark" });
  await setting.selectOption("light");
  await expect(shell).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await setting.selectOption("system");
  await expect(shell).toHaveCSS("background-color", "rgb(19, 21, 25)");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(shell).toHaveCSS("background-color", "rgb(255, 255, 255)");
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
    "rgb(19, 21, 25)",
  );
  await setting.selectOption("light");
  await expect(page.locator(".learning-app")).toHaveCSS(
    "background-color",
    "rgb(255, 255, 255)",
  );
});
