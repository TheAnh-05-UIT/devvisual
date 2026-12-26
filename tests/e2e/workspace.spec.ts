import { expect, test } from "@playwright/test";

test("runs a command and replays its ordered state changes", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Phòng thực hành" }).click();
  await page.getByText("Cách dùng một bài").click();
  await page.getByRole("link", { name: "Lệnh và trạng thái" }).click();
  const command = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const terminal = page.getByRole("region", { name: "Phiên lệnh" });
  const state = page.getByRole("region", { name: "Trạng thái" });
  const timeline = page.getByRole("region", { name: "Dòng sự kiện" });
  await expect(state.getByText("0", { exact: true })).toBeVisible();

  await command.fill("add 2 3");
  await command.press("Enter");
  await expect(state.getByText("5", { exact: true })).toBeVisible();
  await expect(timeline.getByRole("button", { name: /Cộng 2/ })).toBeVisible();
  await expect(timeline.getByRole("button", { name: /Cộng 3/ })).toBeVisible();

  await timeline.getByRole("button", { name: "Về đầu" }).click();
  await expect(state.getByText("0", { exact: true })).toBeVisible();
  await timeline.getByRole("button", { name: "Bước sau" }).click();
  await expect(state.getByText("2", { exact: true })).toBeVisible();
  await expect(timeline.getByRole("status")).toContainText("Giá trị 2");
  await timeline.getByRole("button", { name: "Phát" }).click();
  await expect(state.getByText("5", { exact: true })).toBeVisible();

  await timeline.getByRole("button", { name: "Về đầu" }).click();
  await command.fill("show");
  await command.press("Enter");
  await expect(terminal.getByRole("list")).toContainText("Giá trị: 5");
  await expect(terminal.getByRole("status")).toContainText("Giá trị: 5");
  await expect(state.getByText("5", { exact: true })).toBeVisible();

  await command.fill("add 2 nope");
  await command.press("Enter");
  await expect(terminal.getByRole("status")).toContainText("Mỗi số");
  await expect(command).toHaveValue("add 2 nope");
  await expect(command).toHaveAttribute("aria-invalid", "true");
  await expect(state.getByText("5", { exact: true })).toBeVisible();

  await command.fill("bash");
  await command.press("Enter");
  await expect(terminal.getByRole("status")).toContainText(
    "không có trong bài",
  );
  await expect(state.getByText("5", { exact: true })).toBeVisible();
});

test("lets keyboard users focus and scroll the command transcript", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workspace/command-state");
  const command = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  for (let i = 0; i < 8; i++) {
    await command.fill("show");
    await command.press("Enter");
  }
  const transcript = page.getByRole("list", { name: "Kết quả lệnh" });
  await expect(transcript).toHaveAttribute("tabindex", "0");
  await page.keyboard.press("Shift+Tab");
  await expect(transcript).toBeFocused();
  const top = () => transcript.evaluate((list) => list.scrollTop);
  await page.keyboard.press("Home");
  await expect.poll(top).toBe(0);
  await page.keyboard.press("End");
  await expect.poll(top).toBeGreaterThan(0);
});

test("adds results at the end and follows them unless the learner reads back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1250, height: 590 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workspace/terraform-plan?mode=practice");
  const command = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const transcript = page.getByRole("list", { name: "Kết quả lệnh" });
  const items = transcript.getByRole("listitem");
  const run = async (line: string) => {
    const count = await items.count();
    await command.fill(line);
    await command.press("Enter");
    await expect(items).toHaveCount(count + 1);
  };
  const top = () => transcript.evaluate((list) => list.scrollTop);

  await run("terraform state list");
  await run("terraform plan");
  await expect(items.first()).toContainText("terraform state list");
  // A result longer than the window starts with its command.
  await expect(items.last().locator("code")).toBeInViewport();
  await run("terraform apply -auto-approve");
  await expect(items.last().locator("code")).toBeInViewport();

  await transcript.focus();
  await page.keyboard.press("Home");
  await expect.poll(top).toBe(0);
  await run("terraform plan");
  expect(await top()).toBe(0);
  await expect(page.locator("#lab-command-status")).toContainText("No changes");

  await transcript.focus();
  await page.keyboard.press("End");
  // The browser scrolls there in steps.
  await expect
    .poll(() =>
      transcript.evaluate(
        (list) => list.scrollHeight - list.clientHeight - list.scrollTop,
      ),
    )
    .toBeLessThan(2);
  await run("terraform state list");
  await expect(items.last()).toBeInViewport({ ratio: 0.9 });
});

test("supports deep links, keyboard focus, and reduced motion at mobile widths", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/workspace/command-state");
  const skipLink = page.getByRole("link", {
    name: "Chuyển đến nội dung chính",
  });
  await expect(skipLink).toBeAttached();
  await page.keyboard.press("Tab");
  await expect(skipLink).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();

  await page.getByRole("link", { name: "Các bài" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.getByText("Cách dùng một bài").focus();
  await page.keyboard.press("Enter");
  const second = page.getByRole("link", { name: "Sự kiện và phát lại" });
  await second.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/workspace\/event-playback$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  const state = page.getByRole("region", { name: "Trạng thái" });
  await expect(state.getByText("10", { exact: true })).toBeVisible();

  const command = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  await command.fill("add 1 2 3 4 5");
  await command.press("Enter");
  const timeline = page.getByRole("region", { name: "Dòng sự kiện" });
  const events = timeline.getByRole("list");
  await expect
    .poll(() =>
      events.evaluate((list) => {
        const active = list.querySelector('[aria-current="step"]');
        return Boolean(
          active &&
            active.getBoundingClientRect().bottom <=
              list.getBoundingClientRect().bottom,
        );
      }),
    )
    .toBe(true);
  await timeline.getByRole("button", { name: "Về đầu" }).click();
  await timeline.getByRole("button", { name: "Phát" }).click();
  await timeline.getByRole("button", { name: "Tạm dừng" }).click();
  await timeline.getByRole("button", { name: "Bước sau" }).click();
  await expect(state.getByText("11", { exact: true })).toBeVisible();

  for (const width of [320, 375, 812]) {
    await page.setViewportSize({ width, height: width === 812 ? 375 : 780 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/\/workspace\/command-state(?:#main-content)?$/);
  await expect(state.getByText("0", { exact: true })).toBeVisible();
});

test("keeps lesson results across navigation and returns to the list of labs", async ({
  page,
}) => {
  await page.goto("/workspace/command-state");
  const command = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const state = page.getByRole("region", { name: "Trạng thái" });
  const lessons = page.getByRole("navigation", { name: "Danh sách bài học" });
  await command.fill("add 4");
  await command.press("Enter");
  await expect(state.getByText("4", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Các bài" }).click();
  await page.getByText("Cách dùng một bài").click();
  await page.getByRole("link", { name: "Sự kiện và phát lại" }).click();
  await expect(state.getByText("10", { exact: true })).toBeVisible();
  await page.goBack();
  await page.getByText("Cách dùng một bài").click();
  await page.getByRole("link", { name: "Lệnh và trạng thái" }).click();
  await expect(state.getByText("4", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Các bài" }).click();
  await expect(page).toHaveURL(/\/workspace$/);
  await expect(
    lessons.getByRole("heading", { name: "Docker Compose" }),
  ).toBeVisible();
});
