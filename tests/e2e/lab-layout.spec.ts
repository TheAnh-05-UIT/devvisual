import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";

const diagram = (page: Page) =>
  page.getByRole("region", { name: "Sơ đồ hệ thống" });
const command = (page: Page) =>
  page.getByRole("textbox", { name: "Lệnh mô phỏng" });

async function runSample(page: Page) {
  await page.goto("/workspace/docker-compose");
  await page.getByRole("button", { name: "Chạy file này" }).click();
  await expect(
    diagram(page).getByRole("button", { name: /^web, Đang chạy/ }),
  ).toBeVisible();
}

/** Font sizes on the diagram as the learner sees them, after scaling. */
const textSizes = (canvas: Locator) =>
  canvas.evaluate((element) => {
    const scale =
      element.getBoundingClientRect().width /
      (element as HTMLElement).offsetWidth;
    return [...element.querySelectorAll("span, small")]
      .filter((item) =>
        [...item.childNodes].some(
          (node) => node.nodeType === Node.TEXT_NODE && node.textContent,
        ),
      )
      .map((item) => parseFloat(getComputedStyle(item).fontSize) * scale);
  });

test.describe("at 1250 by 590", () => {
  test.use({ viewport: { width: 1250, height: 590 }, reducedMotion: "reduce" });

  test("keeps the diagram, playback, explanation and command on one screen", async ({
    page,
  }) => {
    await runSample(page);
    const canvas = diagram(page).locator(".scene-frame");
    const before = await canvas.boundingBox();
    await command(page).fill("docker compose stop db");
    await command(page).press("Enter");
    const notes = diagram(page).locator(".scene-notes");
    await expect(notes).toContainText("db đã dừng");

    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect(await canvas.boundingBox()).toEqual(before);
    const parts = [
      canvas,
      notes,
      page.getByRole("button", { name: "Phát", exact: true }),
      page.getByRole("slider", { name: "Kéo đến thời điểm" }),
      command(page),
      page.getByRole("button", { name: "Chạy", exact: true }),
      ...(await canvas.locator(".scene-node").all()),
    ];
    for (const part of parts)
      await expect(part).toBeInViewport({ ratio: 0.99 });

    // Asking about a part keeps everything in place too.
    await canvas.getByRole("button", { name: /^api, / }).click();
    await expect(notes.getByRole("heading")).toContainText("api");
    expect(await canvas.boundingBox()).toEqual(before);
    await expect(command(page)).toBeInViewport({ ratio: 0.99 });
  });

  test("shows whole names in readable text and zooms on request", async ({
    page,
  }) => {
    await runSample(page);
    const canvas = diagram(page).locator(".scene-canvas");
    const clipped = await canvas
      .locator(".scene-node-title > span")
      .evaluateAll((names) =>
        names
          .filter((name) => name.scrollWidth > name.clientWidth)
          .map((name) => name.textContent),
      );
    expect(clipped).toEqual([]);
    expect(Math.min(...(await textSizes(canvas)))).toBeGreaterThanOrEqual(
      11.99,
    );

    const width = async () => (await canvas.boundingBox())!.width;
    const fitted = await width();
    const zoom = page.getByRole("group", { name: "Cỡ sơ đồ" });
    await zoom.getByRole("button", { name: "Phóng to" }).click();
    await expect.poll(width).toBeGreaterThan(fitted);
    const out = zoom.getByRole("button", { name: "Thu nhỏ" });
    // The button stops at the smallest readable size.
    while ((await out.getAttribute("aria-disabled")) !== "true")
      await out.click();
    await expect(out).toHaveAttribute("aria-disabled", "true");
    expect(Math.min(...(await textSizes(canvas)))).toBeGreaterThanOrEqual(
      11.99,
    );
    await zoom.getByRole("button", { name: "Vừa khung" }).click();
    await expect.poll(width).toBeCloseTo(fitted, 0);
  });

  test("fits the four linked services of this repository without scrolling", async ({
    page,
  }) => {
    await page.goto("/workspace/docker-compose");
    await page
      .getByRole("textbox", { name: /docker-compose/ })
      .fill(readFileSync("compose.yaml", "utf8"));
    await page.getByRole("button", { name: "Chạy file này" }).click();
    const canvas = diagram(page).locator(".scene-canvas");
    await expect(canvas.getByRole("button", { name: /^web, / })).toBeVisible();
    const viewport = diagram(page).locator(".scene-viewport");
    expect(
      await viewport.evaluate((map) => [
        map.scrollWidth - map.clientWidth,
        map.scrollHeight - map.clientHeight,
      ]),
    ).toEqual([0, 0]);
    expect(Math.min(...(await textSizes(canvas)))).toBeGreaterThanOrEqual(
      11.99,
    );
  });

  test("never enlarges a small diagram on its own", async ({ page }) => {
    await page.goto("/workspace/command-state");
    const canvas = diagram(page).locator(".scene-canvas");
    await expect(canvas).toBeVisible();
    expect(Math.max(...(await textSizes(canvas)))).toBeLessThanOrEqual(15.01);
  });

  test("draws a focus ring for the keyboard only", async ({ page }) => {
    await page.goto("/workspace/docker-compose");
    const outline = () =>
      command(page).evaluate((input) => getComputedStyle(input).outlineStyle);
    await command(page).click();
    await expect(command(page)).toBeFocused();
    expect(await outline()).toBe("none");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(command(page)).toBeFocused();
    expect(await outline()).toBe("solid");
  });
});

test("keeps the Compose file, its button and its message apart", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1250, height: 590 });
  await page.goto("/workspace/docker-compose");
  const side = page.locator(".lab-side");
  const file = page.getByRole("textbox", { name: /docker-compose/ });
  const button = page.getByRole("button", { name: "Chạy file này" });
  const message = page.locator("#compose-summary");
  const original = await file.inputValue();
  for (const [source, text] of [
    [original, "Đọc được 3 service."],
    [`${original}\n# note`, "Chạy lại để cập nhật sơ đồ."],
    [`${original}\n  bad`, "1 lỗi cần sửa"],
  ] as const) {
    await file.fill(source);
    await expect(message).toContainText(text);
    await side.evaluate((panel) => panel.scrollTo(0, 0));
    const [panel, code, run, note] = await Promise.all(
      [side, file, button, message].map(async (part) => {
        const box = (await part.boundingBox())!;
        return { top: box.y, bottom: box.y + box.height };
      }),
    );
    expect(code!.bottom - code!.top).toBeGreaterThan(140);
    expect(code!.bottom).toBeLessThanOrEqual(run!.top);
    expect(code!.bottom).toBeLessThanOrEqual(note!.top);
    expect(run!.bottom).toBeLessThanOrEqual(panel!.bottom);
    expect(note!.bottom).toBeLessThanOrEqual(panel!.bottom);
  }
});

test.describe("at 390 by 844", () => {
  test.use({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });

  test("breaks a long commit message into lines", async ({ page }) => {
    const long = "Sửa trên topic với một lời nhắn khá dài để thử xuống dòng";
    await page.goto("/workspace/git-branches");
    for (const line of [
      'edit README.md "Bản mới"',
      "git add README.md",
      `git commit -m "${long}"`,
    ]) {
      await command(page).fill(line);
      await command(page).press("Enter");
    }
    const card = diagram(page).getByRole("button", { name: /^c02, / });
    const status = card.locator(".scene-node-status > span");
    await expect(status).toHaveText(long);
    const [cardBox, textBox] = [
      (await card.boundingBox())!,
      (await status.boundingBox())!,
    ];
    expect(textBox.height).toBeGreaterThan(30);
    expect(textBox.y + textBox.height).toBeLessThanOrEqual(
      cardBox.y + cardBox.height,
    );
    expect(
      await status.evaluate((text) => text.scrollWidth - text.clientWidth),
    ).toBeLessThanOrEqual(0);
  });

  test("shows the whole diagram on request and returns to readable text", async ({
    page,
  }) => {
    await page.goto("/workspace/kubernetes-self-healing");
    await command(page).fill("kubectl apply -f web.yaml");
    await command(page).press("Enter");
    const viewport = diagram(page).locator(".scene-viewport");
    const canvas = diagram(page).locator(".scene-canvas");
    const hidden = () =>
      viewport.evaluate(
        (map) =>
          map.scrollHeight -
          map.clientHeight +
          (map.scrollWidth - map.clientWidth),
      );
    const smallest = async () => Math.min(...(await textSizes(canvas)));
    const fit = page.getByRole("button", { name: "Vừa khung" });
    await expect(canvas.locator(".scene-node")).not.toHaveCount(0);
    await expect(fit).toHaveAttribute("aria-pressed", "false");
    expect(await hidden()).toBeGreaterThan(0);
    expect(await smallest()).toBeGreaterThanOrEqual(11.99);

    await fit.click();
    await expect(fit).toHaveAttribute("aria-pressed", "true");
    await expect.poll(hidden).toBe(0);
    for (const node of await canvas.locator(".scene-node").all())
      await expect(node).toBeInViewport({ ratio: 0.99 });

    await fit.click();
    await expect(fit).toHaveAttribute("aria-pressed", "false");
    await expect.poll(smallest).toBeGreaterThanOrEqual(11.99);
  });
});

test("lists the labs by tool and opens one from there", async ({ page }) => {
  await page.goto("/workspace");
  const list = page.getByRole("navigation", { name: "Danh sách bài học" });
  for (const tool of ["Linux", "Git", "Docker", "Mạng máy tính", "Kubernetes"])
    await expect(
      list.getByRole("heading", { name: tool, exact: true }),
    ).toHaveCount(1);
  await list.getByRole("link", { name: "Gói tin tìm đường" }).click();
  await expect(page).toHaveURL(/\/workspace\/network-routing$/);
});

test("offers a way back from an unknown address", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Không tìm thấy trang",
  );
  await page
    .getByRole("main")
    .getByRole("link", { name: "Phòng thực hành" })
    .click();
  await expect(page).toHaveURL(/\/workspace$/);
});
