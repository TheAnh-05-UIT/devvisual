import { expect, test } from "@playwright/test";

const firstLesson = "/courses/docker/lessons/first-container";
const imageLesson = "/courses/docker/lessons/inspect-images";
const pull = "docker pull busybox:1.37.0";
const run = "docker run -d --name demo busybox:1.37.0 sleep 600";

test("follows the Docker task, recovers, replays and resets within the desktop layout", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: () =>
          Promise.reject(
            new DOMException("Clipboard denied", "NotAllowedError"),
          ),
      },
    });
  });
  await page.goto("/courses/docker/lessons/docker-architecture");
  await page
    .getByRole("link", { name: "Bắt đầu thực hành có hướng dẫn" })
    .click();
  await expect(page).toHaveURL(new RegExp(firstLesson + "$"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Chạy container đầu tiên",
  );
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(
    page.getByRole("link", { name: "Ôn lại kiến trúc Docker" }),
  ).toHaveAttribute("href", "/courses/docker/lessons/docker-architecture");
  await expect(
    page
      .getByRole("navigation", { name: "Điều hướng thực hành" })
      .getByRole("link", { name: /Bài tiếp theo/u }),
  ).toHaveAttribute("href", imageLesson);
  const task = page.getByRole("region", { name: "Nhiệm vụ" });
  const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const state = page.getByRole("region", { name: "Trạng thái" });
  const timeline = page.getByRole("region", { name: "Dòng sự kiện" });
  for (const view of [
    page.getByRole("heading", { name: "Mục tiêu" }),
    input,
    state.getByRole("heading"),
    timeline.getByRole("button", { name: "Phát", exact: true }),
  ]) {
    await expect(view).toBeVisible();
    const box = await view.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.y + box!.height).toBeLessThanOrEqual(800);
  }
  await expect(task.getByText("Bước 1/2")).toBeVisible();
  await task.getByRole("button", { name: "Chép lệnh" }).click();
  await expect(task.getByText(/sao chép thủ công/u)).toBeVisible();
  await expect(task.getByText("Bước 1/2")).toBeVisible();
  await expect(page.getByRole("list", { name: "Kết quả lệnh" })).toHaveCount(0);
  const hint = task.getByText("Gợi ý", { exact: true });
  await hint.focus();
  await page.keyboard.press("Enter");
  await expect(task.getByText(/kho image ban đầu/iu)).toBeVisible();

  await input.fill("docker run alpine");
  await input.press("Enter");
  await expect(task.getByText("Bước 1/2")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Phiên lệnh" }).getByRole("status"),
  ).not.toBeEmpty();

  await input.fill(pull);
  await input.press("Enter");
  const terminal = page.getByRole("region", { name: "Phiên lệnh" });
  const outputColor = await terminal.evaluate(
    (node) => getComputedStyle(node).color,
  );
  await expect(
    terminal
      .getByRole("list", { name: "Kết quả lệnh" })
      .getByText("docker.io/library/busybox:1.37.0"),
  ).toHaveCSS("color", outputColor, { timeout: 2000 });
  await expect(task.getByText("Bước 2/2")).toBeVisible();
  await timeline.getByRole("button", { name: "Về đầu" }).focus();
  await page.keyboard.press("Enter");
  await expect(state.getByText("Đang xem lại")).toBeVisible();
  await expect(task.getByText("Bước 2/2")).toBeVisible();

  await input.fill(run);
  await input.press("Enter");
  await expect(task.getByText("Đã xong các bước")).toBeVisible();
  await expect(state.getByText("demo", { exact: true })).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Đặt lại phiên" }).click();
  await expect(task.getByText("Bước 1/2")).toBeVisible();
  await expect(state.getByText("demo", { exact: true })).toHaveCount(0);
  await expect(
    timeline.getByRole("button", { name: "Phát", exact: true }),
  ).toHaveAttribute("aria-disabled", "true");
});

test("keeps guided attempts separate and inspects images on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 770 });
  await page.goto(firstLesson);
  const outline = page.getByRole("navigation", {
    name: "Các bài thực hành Docker",
  });
  const disclosure = page.getByText("Danh sách bài thực hành", { exact: true });
  await expect(disclosure).toBeVisible();
  await expect(outline).toBeHidden();
  const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const task = page.getByRole("region", { name: "Nhiệm vụ" });
  await input.fill(pull);
  await input.press("Enter");
  await expect(task.getByText("Bước 2/2")).toBeVisible();
  await disclosure.click();
  await outline.getByRole("link", { name: "Kiểm tra kho image" }).click();
  await expect(page).toHaveURL(new RegExp(imageLesson + "$"));
  await expect(task.getByText("Bước 1/2")).toBeVisible();
  await expect(page.getByText("Chưa có image", { exact: true })).toBeVisible();
  await expect(page.getByRole("list", { name: "Kết quả lệnh" })).toHaveCount(0);
  await expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);

  for (const command of ["docker image ls", pull, "docker ps"]) {
    await input.fill(command);
    await input.press("Enter");
  }
  await expect(task.getByText("Bước 2/2")).toBeVisible();
  await input.fill("docker image ls");
  await input.press("Enter");
  await expect(task.getByText("Đã xong các bước")).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Đặt lại phiên" }).focus();
  await page.keyboard.press("Enter");
  await expect(task.getByText("Bước 1/2")).toBeVisible();
  if (!(await outline.isVisible())) await disclosure.click();
  await outline.getByRole("link", { name: "Chạy container đầu tiên" }).click();
  await expect(task.getByText("Bước 2/2")).toBeVisible();
  await expect(page.getByRole("table", { name: "Image cục bộ" })).toContainText(
    "busybox:1.37.0",
  );
  await expect(page.getByRole("list", { name: "Kết quả lệnh" })).toContainText(
    pull,
  );
  await page.goto("/workspace/docker-lifecycle?mode=practice");
  await expect(page.getByRole("region", { name: "Nhiệm vụ" })).toHaveCount(0);
  await expect(
    page
      .getByRole("region", { name: "Trạng thái" })
      .getByText("busybox:1.37.0", { exact: true }),
  ).toHaveCount(0);
});

test("retains progress when the bounded transcript drops old commands", async ({
  page,
}) => {
  await page.goto(firstLesson);
  const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  const task = page.getByRole("region", { name: "Nhiệm vụ" });
  await input.fill(run);
  await input.press("Enter");
  await expect(task.getByText("Đã xong các bước")).toBeVisible();
  for (let index = 0; index < 20; index += 1) {
    await input.fill("docker ps");
    await input.press("Enter");
  }
  const transcript = page.getByRole("list", { name: "Kết quả lệnh" });
  await expect(transcript.getByRole("listitem")).toHaveCount(20);
  await expect(transcript).not.toContainText(run);
  await expect(task.getByText("Đã xong các bước")).toBeVisible();
});
