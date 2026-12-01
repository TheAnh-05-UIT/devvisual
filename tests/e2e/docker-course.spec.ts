import { expect, test, type Page } from "@playwright/test";

const docker = "/courses/docker";
const lesson = (slug: string) => `${docker}/lessons/${slug}`;
const headings = [
  ["why-docker", "Vì sao cần Docker?"],
  ["isolation", "Máy ảo, tiến trình và cách ly"],
  ["docker-architecture", "Docker hoạt động như thế nào?"],
  ["image-build", "Image, lớp lưu trữ và Dockerfile"],
  ["container-lifecycle", "Vòng đời container"],
  ["container-networking", "Mạng và cổng container"],
  ["volume-persistence", "Volume và dữ liệu"],
  ["diagnose-service", "Chẩn đoán một dịch vụ nhỏ"],
] as const;

async function openNext(page: Page, index: number) {
  const [slug, title] = headings[index]!;
  const navigation = page.getByRole("navigation", {
    name: "Điều hướng bài học",
  });
  const link = navigation.getByRole("link", { name: `Bài tiếp theo ${title}` });
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(lesson(slug));
  await expect(
    page.getByRole("heading", { name: title, level: 1 }),
  ).toBeFocused();
}

function guide(page: Page) {
  return page.getByRole("region", { name: "Nhiệm vụ" });
}

async function command(page: Page, text: string) {
  const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  await input.fill(text);
  await input.press("Enter");
}

const launch = (name: string, options: string) =>
  `docker run -d --name ${name}${options ? " " + options : ""} busybox:1.37.0 httpd -f -p 80`;
const mount = "--mount type=volume,src=notes,dst=/data";

for (const [width, height] of [
  [1280, 800],
  [390, 844],
] as const) {
  test(`follows all eight Docker lessons with a keyboard at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/courses");
    await page.getByRole("link", { name: "Xem lộ trình Docker" }).click();
    await expect(page).toHaveURL(docker);
    const outline = page.getByRole("region", { name: "Nội dung theo mô-đun" });
    await expect(outline.getByRole("link")).toHaveCount(8);
    for (const [index, [slug, title]] of headings.entries()) {
      await expect(outline.getByRole("link").nth(index)).toHaveText(title);
      await expect(outline.getByRole("link").nth(index)).toHaveAttribute(
        "href",
        lesson(slug),
      );
    }
    const start = page.getByRole("link", { name: "Đọc bài đầu tiên" });
    await start.focus();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("heading", { name: headings[0][1], level: 1 }),
    ).toBeFocused();
    const check = page.getByText("Kiểm tra nhanh", { exact: true });
    await check.focus();
    await page.keyboard.press("Enter");
    const reasoning = page.getByText("Xem giải thích", { exact: true });
    await reasoning.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(/thư viện đã đóng gói/u)).toBeVisible();
    await openNext(page, 1);
    await expect(
      page.getByRole("figure", { name: "Máy ảo", exact: true }),
    ).toContainText("nhân của hệ điều hành khách");
    await expect(
      page.getByRole("figure", { name: "Container Linux", exact: true }),
    ).toContainText("dùng chung nhân Linux");
    await openNext(page, 2);
    await expect(
      page.getByRole("figure", { name: "Đường đi của yêu cầu pull" }),
    ).toBeVisible();
    await openNext(page, 3);
    await expect(page.getByText("Ví dụ Dockerfile để đọc")).toBeVisible();
    await expect(
      page.getByRole("figure", {
        name: "Một container nhìn thấy các lớp nào?",
      }),
    ).toBeVisible();
    await openNext(page, 4);
    await command(page, "docker run -d --name demo busybox:1.37.0 sleep 600");
    await command(page, "docker stop demo");
    await command(page, "docker rm demo");
    await command(page, "docker image ls");
    await expect(guide(page)).toContainText("Bước 1/9");
    for (const line of [
      "docker pull busybox:1.37.0",
      "docker image ls",
      "docker run -d --name demo busybox:1.37.0 sleep 600",
      "docker stop demo",
      "docker ps",
      "docker ps -a",
    ])
      await command(page, line);
    await expect(guide(page)).toContainText("Bước 7/9");
    await command(page, "docker rm demo");
    await expect(guide(page)).toContainText("Bước 3/9");
    for (const line of [
      "docker pull busybox:1.37.0",
      "docker image ls",
      "docker run -d --name demo busybox:1.37.0 sleep 600",
      "docker stop demo",
      "docker ps",
      "docker ps -a",
      "docker start demo",
      "docker stop demo",
      "docker rm demo",
    ])
      await command(page, line);
    await expect(guide(page)).toContainText("Đã xong các bước");
    await expect(
      page.getByRole("table", { name: "Image cục bộ" }),
    ).toContainText("busybox:1.37.0");
    await expect(
      page.getByRole("table", { name: "Container mô phỏng" }),
    ).toContainText("Chưa có container");
    await openNext(page, 5);
    await openNext(page, 6);
    await openNext(page, 7);
    const network = page.getByRole("form", { name: "Tên không truy cập được" });
    const assess = network.getByRole("button", {
      name: "Kiểm tra câu trả lời",
    });
    const feedback = network.getByRole("status");
    await assess.click();
    await expect(feedback).toBeEmpty();
    await expect(network.getByRole("button", { name: "Làm lại" })).toHaveCount(
      0,
    );
    await expect(
      network.getByRole("link", { name: "Thử lại tình huống trong mô phỏng" }),
    ).toHaveCount(0);
    const wrongChoice = network.getByRole("radio", {
      name: "Xóa image của web.",
    });
    await wrongChoice.focus();
    await page.keyboard.press("Space");
    await expect(wrongChoice).toBeChecked();
    await network
      .getByRole("radio", { name: "Image quyết định tên của các container." })
      .check();
    await assess.click();
    await expect(feedback).toContainText("Cần xem lại");
    await network.getByRole("button", { name: "Làm lại" }).click();
    await expect(feedback).toBeEmpty();
    await network
      .getByRole("radio", { name: "Nối client vào cùng mạng lab với web." })
      .check();
    await network
      .getByRole("radio", {
        name: "Tên nội bộ và cổng công bố là hai đường truy cập khác nhau.",
      })
      .check();
    await assess.focus();
    await page.keyboard.press("Enter");
    await expect(feedback).toContainText("Chính xác");
    const storage = page.getByRole("form", {
      name: "Dữ liệu sau khi thay container",
    });
    const volumeChoice = storage.getByRole("radio", {
      name: "Gắn lại cùng volume notes vào reader.",
    });
    await volumeChoice.focus();
    await page.keyboard.press("Space");
    await expect(volumeChoice).toBeChecked();
    await network
      .getByRole("link", { name: "Thử lại tình huống trong mô phỏng" })
      .click();
    await expect(page).toHaveURL(lesson("container-networking"));
    await page.getByRole("link", { name: "Mở bài chẩn đoán" }).click();
    await expect(page).toHaveURL(lesson("diagnose-service"));
    await expect(feedback).toContainText("Chính xác");
    await expect(volumeChoice).toBeChecked();
    await expect(storage.getByRole("status")).toBeEmpty();
    await expect(
      page.getByRole("link", { name: "Về lộ trình Docker" }).last(),
    ).toHaveAttribute("href", docker);
  });
}

test("observes a failed name probe before recovering both simulated routes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto(lesson("container-networking"));
  await page.getByRole("combobox", { name: "Giao diện" }).selectOption("dark");
  const simulatedState = page.getByRole("region", { name: "Trạng thái" });
  const panelColor = await simulatedState.evaluate(
    (panel) => getComputedStyle(panel).backgroundColor,
  );
  await expect(simulatedState.getByText(/Mạng mô phỏng bridge/u)).toHaveCSS(
    "background-color",
    panelColor,
    { timeout: 2000 },
  );
  await command(page, "docker network create lab");
  await command(page, launch("web", "--network lab -p 127.0.0.1:8080:80"));
  await command(page, launch("client", ""));
  await expect(guide(page)).toContainText("Bước 4/7");
  await command(page, "probe container stranger web");
  await expect(guide(page)).toContainText("Bước 4/7");
  await command(page, "probe container client web");
  const status = page
    .getByRole("region", { name: "Phiên lệnh" })
    .getByRole("status");
  await expect(status).toContainText("mạng lab");
  await expect(guide(page)).toContainText("Bước 5/7");
  await command(page, "docker network connect lab client");
  await command(page, "probe container client web");
  await expect(guide(page)).toContainText("Bước 7/7");
  await command(page, "probe host 8080");
  await expect(guide(page)).toContainText("Đã xong các bước");
  await expect(status).toContainText("127.0.0.1:8080 → web:80");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await openNext(page, 6);
  await expect(guide(page)).toContainText("Bước 1/7");
  await expect(page.getByRole("list", { name: "Kết quả lệnh" })).toHaveCount(0);
});

test("recovers the note after replacing the writer in a narrow lesson", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(lesson("volume-persistence"));
  for (const line of [
    "docker volume create notes",
    launch("writer", mount),
    'note write writer "Dữ liệu giữ lại"',
    "docker stop writer",
    "docker rm writer",
    launch("reader", mount),
  ])
    await command(page, line);
  for (const line of [
    "docker stop reader",
    "docker rm reader",
    "docker volume rm notes",
  ]) {
    await command(page, line);
  }
  await expect(guide(page)).toContainText("Bước 1/7");
  for (const line of [
    "docker volume create notes",
    launch("writer", mount),
    'note write writer "Dữ liệu giữ lại"',
    "docker stop writer",
    "docker rm writer",
    launch("reader", mount),
  ])
    await command(page, line);
  await command(page, "note read writer");
  await expect(guide(page)).toContainText("Bước 7/7");
  await command(page, "note read reader");
  await expect(guide(page)).toContainText("Đã xong các bước");
  await expect(
    page.getByRole("table", { name: "Volume mô phỏng" }),
  ).toContainText("Dữ liệu giữ lại");
  const back = page.getByRole("button", { name: "Bước trước" });
  await back.focus();
  await page.keyboard.press("Enter");
  await expect(guide(page)).toContainText("Đã xong các bước");
  await openNext(page, 7);
  const storage = page.getByRole("form", {
    name: "Dữ liệu sau khi thay container",
  });
  await storage
    .getByRole("radio", { name: "Gắn lại cùng volume notes vào reader." })
    .check();
  await storage
    .getByRole("radio", {
      name: "Vòng đời của volume tách khỏi vòng đời của container.",
    })
    .check();
  await storage.getByRole("button", { name: "Kiểm tra câu trả lời" }).click();
  await expect(storage.getByRole("status")).toContainText("Chính xác");
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("does not award volume recovery for replacement data", async ({
  page,
}) => {
  await page.goto(lesson("volume-persistence"));
  for (const line of [
    "docker volume create notes",
    launch("writer", mount),
    'note write writer "Dữ liệu giữ lại"',
    "docker stop writer",
    "docker rm writer",
    launch("reader", mount),
  ])
    await command(page, line);
  await expect(guide(page)).toContainText("Bước 7/7");
  await command(page, 'note write reader "Dữ liệu mới"');
  await command(page, 'note write reader "Dữ liệu giữ lại"');
  await command(page, "note read reader");
  await expect(guide(page)).toContainText("Bước 1/7");
});
