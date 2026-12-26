// Takes the pictures of the site from the running site, so that they show real
// diagrams. Build first, then: node scripts/capture-images.mjs [origin]
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const origin = process.argv[2] ?? "http://127.0.0.1:4173";
const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const browser = await chromium.launch();

// The moment when the order is gone: the last picture of the third scene.
async function openStory(viewport, deviceScaleFactor) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor,
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  await page.goto(`${origin}/workspace/postgres-failover`);
  await page.getByRole("button", { name: "Mất điện", exact: true }).click();
  await page.getByRole("button", { name: "Vẫn còn ở db2" }).click();
  const skip = page.getByRole("button", { name: "Tới luôn" });
  while (await skip.isVisible()) await skip.click();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(300);
  return page;
}

// Link preview: 1200 by 630 pixels, with the text large enough for a small card.
const preview = await openStory({ width: 1000, height: 525 }, 1.2);
await preview.addStyleTag({
  content: `
    .learning-app { position: fixed; inset: 0; overflow: hidden; background: var(--ground); }
    .learning-app * { visibility: hidden; }
    .site-name, .site-name *, h1,
    .pic-stage, .pic-stage * { visibility: visible !important; }
    .site-name { position: fixed !important; top: 16px; left: 24px; zoom: 1.3; }
    h1 { position: fixed !important; top: 74px; left: 32px; margin: 0 !important; font-size: 48px !important; }
    .pic-stage { position: fixed !important; inset: 158px 0 0; height: auto !important; }
  `,
});
await preview.waitForTimeout(300);
await preview.screenshot({ path: at("apps/web/public/og-image.png") });

mkdirSync(at("docs/images"), { recursive: true });
const lab = await openStory({ width: 1250, height: 590 }, 1.5);
await lab.screenshot({ path: at("docs/images/story.png") });

// Icons for browsers that do not read the SVG file.
const logo = readFileSync(at("apps/web/public/favicon.svg"), "utf8");
for (const [name, size, padding, background] of [
  ["favicon-48", 48, 0, "transparent"],
  ["apple-touch-icon", 180, 26, "#ffffff"],
]) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
    colorScheme: "light",
  });
  await page.setContent(
    `<style>body{margin:0;background:${background}}svg{display:block;box-sizing:border-box;width:${size}px;height:${size}px;padding:${padding}px}</style>${logo}`,
  );
  await page.screenshot({
    path: at(`apps/web/public/${name}.png`),
    omitBackground: true,
  });
}
await browser.close();
