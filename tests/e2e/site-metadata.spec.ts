import { expect, test } from "@playwright/test";

const SITE = "https://devvisual.vercel.app/";

test("sends questions to the issues of the repository", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Liên hệ" })).toHaveAttribute(
    "href",
    "https://github.com/TheAnh-05-UIT/devvisual/issues",
  );
});

test("serves the icons that the page names", async ({ page, request }) => {
  await page.goto("/");
  const icons = page.locator('link[rel="icon"], link[rel="apple-touch-icon"]');
  await expect(icons).toHaveCount(3);
  for (const icon of await icons.all()) {
    const answer = await request.get((await icon.getAttribute("href"))!);
    expect(answer.headers()["content-type"]).toMatch(/^image\//u);
  }
});

// Preview bots read the HTML without running scripts, so the test does too.
test("describes the site for link previews", async ({ page, request }) => {
  const html = await (await request.get("/")).text();
  await page.setContent(html.replace(/<script[^]*?<\/script>/gu, ""));
  const meta = (name: string) =>
    page
      .locator(`meta[property="${name}"], meta[name="${name}"]`)
      .getAttribute("content");

  for (const name of ["title", "description", "image:alt"]) {
    expect(await meta(`og:${name}`)).toBeTruthy();
    expect(await meta(`twitter:${name}`)).toBe(await meta(`og:${name}`));
  }
  expect(await meta("twitter:card")).toBe("summary_large_image");
  const image = (await meta("og:image"))!;
  expect(await meta("twitter:image")).toBe(image);
  expect(image.startsWith(SITE)).toBe(true);

  const answer = await request.get(`/${image.slice(SITE.length)}`);
  expect(answer.headers()["content-type"]).toBe("image/png");
  // The PNG header holds the width and height at bytes 16 and 20.
  const file = await answer.body();
  expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([1200, 630]);
  expect(await meta("og:image:width")).toBe("1200");
  expect(await meta("og:image:height")).toBe("630");
});
