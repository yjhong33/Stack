/* Draws the app icon in every size: node scripts/icons.mjs (needs Playwright) */
import { build } from "esbuild";
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const { outputFiles } = await build({
  stdin: {
    contents: `
import { palm, stars } from "./src/nightArt.js";
globalThis.icon = (size, room) => {
  const a = document.createElement("canvas"); a.width = a.height = size;
  const c = a.getContext("2d"), dusk = (x, y, w, h, stops) => { const g = c.createLinearGradient(0, y, 0, y + h); stops.forEach(([k, v]) => g.addColorStop(k, v)); c.fillStyle = g; c.fillRect(x, y, w, h); };
  c.scale(size / 1024, size / 1024);
  dusk(0, 0, 1024, 1024, [[0, "#0b0a24"], [0.55, "#35175c"], [1, "#8a2a63"]]);
  stars(c, 1024, 700, 34, 2.2);
  c.translate(512, 512); c.scale(room, room); c.translate(-512, -512);
  const card = (angle, color, inside) => {
    c.save(); c.translate(512, 520); c.rotate(angle);
    c.shadowColor = "rgba(4,2,14,.5)"; c.shadowBlur = 46 * size / 1024; c.shadowOffsetY = 18 * size / 1024;
    c.fillStyle = color; c.beginPath(); c.roundRect(-262, -318, 524, 636, 34); c.fill(); c.shadowColor = "transparent";
    if (inside) { c.beginPath(); c.roundRect(-218, -274, 436, 456, 16); c.clip(); inside(); }
    c.restore();
  };
  card(-0.24, "#45d3cb"); card(0.2, "#ff5d8f");
  card(-0.03, "#fff6ea", () => {
    dusk(-218, -274, 436, 456, [[0, "#2a1656"], [0.42, "#b03478"], [0.72, "#ff7a5e"], [1, "#ffc27a"]]);
    c.fillStyle = "#ffe3a6"; c.beginPath(); c.arc(38, 64, 92, 0, 7); c.fill();
    c.fillStyle = "#140a26"; c.fillRect(-218, 128, 436, 60);
    palm(c, -92, 150, 372, 0.03, 4, "#140a26"); palm(c, 138, 150, 250, -0.03, 9, "#140a26");
  });
  return a.toDataURL("image/png").split(",")[1];
};`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "iife",
});
const browser = await chromium.launch(
    process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
  ),
  page = await browser.newPage();
await page.addScriptTag({ content: outputFiles[0].text });
for (const [file, size, room] of [
  ["assets/icon-192.png", 192, 1.12],
  ["assets/icon-512.png", 512, 1.12],
  ["assets/icon-maskable.png", 512, 0.86],
  [
    "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png",
    1024,
    1.08,
  ],
])
  await writeFile(
    file,
    Buffer.from(
      await page.evaluate(([s, r]) => globalThis.icon(s, r), [size, room]),
      "base64",
    ),
  );
await browser.close();
