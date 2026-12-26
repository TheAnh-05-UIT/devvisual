import { expect, test, type Page } from "@playwright/test";
import { articles } from "../../apps/web/src/learning/article-catalog";

const LABS = [...new Set(articles.flatMap(({ labs }) => labs))];
const SIZES = [
  { width: 1250, height: 590 },
  { width: 390, height: 844 },
];

/** Counts every journey of a thing, from the first script of the page on. */
async function countJourneys(page: Page) {
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      if (this.classList.contains("pic-mover"))
        document.documentElement.dataset.journeys = String(
          Number(document.documentElement.dataset.journeys ?? 0) + 1,
        );
      return animate.apply(this, args);
    };
  });
  return () =>
    page.evaluate(() => Number(document.documentElement.dataset.journeys ?? 0));
}

/** Text that a thing on top of it covers or touches. */
const coveredText = (page: Page) =>
  page.locator(".story .pic").evaluate((element) => {
    const svg = element as SVGSVGElement;
    const scale = svg.getScreenCTM()!.a;
    const seen = (node: Element) => {
      for (let at = node; at !== svg; at = at.parentElement!)
        if (Number(getComputedStyle(at).opacity) === 0) return false;
      return true;
    };
    const things = [...svg.querySelectorAll(".pic-mover")].filter(seen);
    return [...svg.querySelectorAll("text")].flatMap((text) => {
      const words = text.textContent;
      if (!words.trim() || !seen(text)) return [];
      const box = text.getBoundingClientRect();
      // The box of a line is higher than its letters.
      const half = parseFloat(getComputedStyle(text).fontSize) * scale * 0.42;
      const middle = (box.top + box.bottom) / 2;
      return things
        .filter((thing) => {
          const above =
            text.compareDocumentPosition(thing) &
            Node.DOCUMENT_POSITION_FOLLOWING;
          // A copy that lies exactly on its original covers nothing new.
          if (!above || thing.textContent.includes(words)) return false;
          const other = thing.getBoundingClientRect();
          return (
            other.left < box.right + 3 * scale &&
            other.right > box.left - 3 * scale &&
            other.top < middle + half &&
            other.bottom > middle - half
          );
        })
        .map((thing) => `${words} < ${thing.textContent || "a thing"}`);
    });
  });

for (const lab of LABS)
  test(`keeps the words of the picture clear and the scenes in view: ${lab}`, async ({
    page,
  }) => {
    test.slow();
    await page.clock.install();
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const size of SIZES) {
      await page.setViewportSize(size);
      await page.goto(`/workspace/${lab}`);
      const story = page.locator(".story");
      const scenes = story.locator(".story-scenes button");
      await expect(scenes.first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      // Installing the clock lets it run on. Stopped, it shows every step.
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
      const look = async () => {
        // Bold letters load on first use, and colours fade for a moment.
        await expect.poll(() => coveredText(page)).toEqual([]);
        if (size.width < 1000) return;
        await expect
          .poll(() =>
            story
              .locator(".story-act button, .story-scenes button")
              .evaluateAll((buttons) =>
                buttons
                  .filter(
                    (button) =>
                      button.getBoundingClientRect().bottom >
                      window.innerHeight,
                  )
                  .map((button) => button.textContent),
              ),
          )
          .toEqual([]);
      };
      const acts = story.locator(".story-act button");
      for (let scene = 0; scene < (await scenes.count()); scene++) {
        await scenes.nth(scene).click();
        await look();
        for (let step = 0; step < 40; step++) {
          const next = acts.last();
          if ((await next.getAttribute("data-next")) !== null) break;
          if ((await next.textContent()) === "Tới luôn") {
            const say = await story.locator(".story-say").textContent();
            // The clock stands still between the steps, so none is skipped.
            for (let wait = 0; wait < 60; wait++) {
              await page.clock.runFor(100);
              if ((await story.locator(".story-say").textContent()) !== say)
                break;
            }
          } else await next.click();
          await look();
        }
      }
    }
  });

for (const size of SIZES)
  test(`draws every first picture at rest at ${size.width}px`, async ({
    page,
  }) => {
    test.slow();
    const journeys = await countJourneys(page);
    await page.setViewportSize(size);
    for (const path of [
      "/",
      "/articles/postgresql",
      ...LABS.flatMap((lab) => [
        `/workspace/${lab}`,
        `/workspace/${lab}?mode=practice`,
      ]),
    ]) {
      await page.goto(path);
      await expect(
        page.locator(".pic, .scene-viewport").first(),
        path,
      ).toBeVisible();
      expect(await journeys(), path).toBe(0);
    }
    await page.goto("/");
    await page.getByRole("button", { name: "Thử ngay" }).click();
    await expect.poll(journeys).toBeGreaterThan(0);
  });

test("says what DevVisual is on the first screen", async ({ page }) => {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await page.goto("/");
    await expect(
      page.getByText("Nhìn vào bên trong công cụ DevOps"),
    ).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Thử ngay" })).toBeInViewport(
      { ratio: 1 },
    );
  }
});

test("tells a line of a file from a command", async ({ page }) => {
  for (const [lab, label] of [
    ["docker-compose", "Trong file: depends_on: [db]"],
    ["postgres-failover", null],
  ] as const) {
    await page.goto(`/workspace/${lab}`);
    const line = page.locator(".story-command");
    if (label) await expect(line).toHaveText(label);
    else {
      await page.getByRole("button", { name: "Đặt đơn số 3" }).click();
      await expect(line).toHaveText(/^Lệnh thật: psql/u);
    }
  }
});
