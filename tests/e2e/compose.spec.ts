import { expect, test, type Page } from "@playwright/test";

const FILE = `services:
  shop:
    image: nginx:1.27
    ports:
      - "8088:80"
    depends_on:
      store:
        condition: service_healthy
  store:
    image: postgres:17
    environment:
      POSTGRES_DB: shop
    healthcheck:
      test: ["CMD", "pg_isready"]
`;

const editor = (page: Page) =>
  page.getByRole("textbox", { name: "Nội dung docker-compose.yml" });
const diagram = (page: Page) =>
  page.getByRole("region", { name: "Sơ đồ hệ thống" });
const state = (page: Page) => page.getByRole("region", { name: "Trạng thái" });

test("runs a pasted file and shows what a stopped service breaks", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") requests.push(request.url());
  });
  await page.goto("/workspace/docker-compose");
  await editor(page).fill(FILE);
  await expect(page.getByText("Phần bài không mô phỏng (1)")).toBeVisible();
  await page.getByRole("button", { name: "Chạy file này" }).click();
  await expect(
    diagram(page).getByRole("button", { name: /^shop, Đang chạy/ }),
  ).toBeVisible({ timeout: 10_000 });

  const store = diagram(page).getByRole("button", { name: /^store, / });
  await store.click();
  await diagram(page).getByRole("button", { name: "Tắt store" }).click();
  await expect(store).toHaveAccessibleName(/Đã dừng/);
  await expect(
    diagram(page).getByRole("button", { name: /^shop, Thiếu store/ }),
  ).toBeVisible();
  await expect(state(page).getByText("Thiếu store")).toBeVisible();
  expect(requests).toEqual([]);
});

test("points at the wrong line and accepts the fix", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workspace/docker-compose");
  await editor(page).fill(FILE.replace("ports:", "port:"));
  const setup = page.getByRole("region", { name: "File Compose" });
  await expect(setup.getByRole("status")).toContainText("1 lỗi");
  await expect(setup.getByText('Có phải bạn muốn viết "ports"?')).toBeVisible();
  await setup.getByRole("button", { name: "Dòng 4" }).click();
  await expect(editor(page)).toBeFocused();
  expect(
    await editor(page).evaluate((area: HTMLTextAreaElement) =>
      area.value.slice(area.selectionStart, area.selectionEnd).trim(),
    ),
  ).toBe("port:");
  await page.keyboard.type("    ports:");
  await expect(setup.getByRole("status")).toContainText("2 service");
  await setup.getByRole("button", { name: "Chạy file này" }).focus();
  await page.keyboard.press("Enter");
  await expect(
    state(page).getByRole("row", { name: /^shop Đang chạy/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
