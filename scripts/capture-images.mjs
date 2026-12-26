// Takes the pictures of the site from the running site, so that they show real
// diagrams. Build first, then: node scripts/capture-images.mjs [origin]
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const origin = process.argv[2] ?? "http://127.0.0.1:4173";
const at = (path) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const browser = await chromium.launch();

async function openLab(viewport, deviceScaleFactor) {
  const page = await browser.newPage({
    viewport,
    deviceScaleFactor,
    colorScheme: "light",
    reducedMotion: "reduce",
  });
  await page.goto(`${origin}/workspace/docker-compose`);
  const input = page.getByRole("textbox", { name: "Lệnh mô phỏng" });
  for (const line of ["docker compose up -d", "docker compose stop db"]) {
    await input.fill(line);
    await input.press("Enter");
  }
  await page.getByRole("button", { name: /^db, Đã dừng/ }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

// Link preview: 1200 by 630 pixels, with the text large enough for a small card.
const preview = await openLab({ width: 960, height: 504 }, 1.25);
await preview.evaluate(() => {
  const title = document.createElement("p");
  title.id = "preview-title";
  title.textContent = "Tắt db và xem service nào hỏng theo";
  document.querySelector(".learning-app").append(title);
});
await preview.addStyleTag({
  content: `
    .learning-app { position: fixed; inset: 0; overflow: hidden; background: var(--ground); }
    .learning-app * { visibility: hidden; }
    .site-name, .site-name *, #preview-title,
    .scene-viewport, .scene-viewport * { visibility: visible !important; }
    .site-name { position: fixed !important; top: 18px; left: 22px; zoom: 1.5; }
    #preview-title { position: fixed; top: 104px; left: 33px; margin: 0;
      color: var(--ink); font-size: 34px; font-weight: 700; line-height: 1.2; }
    .lab .scene-frame { position: fixed !important; inset: 170px 16px 16px; height: auto !important; }
  `,
});
await preview.waitForTimeout(300);
await preview.screenshot({ path: at("apps/web/public/og-image.png") });

mkdirSync(at("docs/images"), { recursive: true });
const lab = await openLab({ width: 1250, height: 640 }, 1.5);
await lab.waitForTimeout(300);
await lab.screenshot({ path: at("docs/images/compose-lab.png") });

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
