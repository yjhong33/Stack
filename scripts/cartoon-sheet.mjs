/* Draws assets/story-sheet.webp from scripts/art/cartoon.js.
   node scripts/cartoon-sheet.mjs */
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const b = await chromium.launch(
    process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
  ),
  p = await b.newPage();
await p.setContent("<canvas width=2240 height=2100></canvas>");
await p.addScriptTag({
  content: await readFile(new URL("art/cartoon.js", import.meta.url), "utf8"),
});
const data = await p.evaluate(() => {
  const c = document.querySelector("canvas");
  sheet(c.getContext("2d"));
  return c.toDataURL("image/webp", 0.9).split(",")[1];
});
await writeFile(
  new URL("../assets/story-sheet.webp", import.meta.url),
  Buffer.from(data, "base64"),
);
await b.close();
