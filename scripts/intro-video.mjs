/* Saves the opening story as a vertical video:
   node scripts/intro-video.mjs [out.mp4]   (needs ffmpeg and Playwright) */
import { build } from "esbuild";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
const out = process.argv[2] || "stack-intro.mp4",
  FPS = 30,
  JOBS = 4;
const { outputFiles } = await build({
  stdin: {
    contents: `
import { TEMPLATES, fromTemplate, templateOf } from "./src/templates.js";
import { createPreview } from "./src/render.js";
import { sampleAssets } from "./src/media.js";
import { drawStory, END } from "./src/story.js";
import { FONTS, loadFont } from "./src/fonts.js";
globalThis.ready = (async () => {
  const all = await sampleAssets(), map = new Map(all.map((a) => [a.id, a])),
    preview = createPreview(async (id) => map.get(id), () => {}), demos = new Map(),
    demo = (id) => {
      if (!demos.has(id)) demos.set(id, fromTemplate(id, Array.from({ length: Math.min(templateOf(id).max, 12) }, (_, i) => all[[1, 0, 4, 3, 2, 5][i % 6]])));
      return demos.get(id);
    };
  await Promise.all(Object.keys(FONTS).map(loadFont));
  await document.fonts.load("700 24px StackUI", "가나");
  await preview.prepare(demo("riviera"));
  const c = document.createElement("canvas"); c.width = 1080; c.height = 1920;
  const x = c.getContext("2d");
  globalThis.frame = (t) => { x.setTransform(1,0,0,1,0,0); x.globalAlpha = 1; drawStory(x, 1080, 1920, t, preview, demo); return c.toDataURL("image/jpeg", 0.94).split(",")[1]; };
  return END;
})();`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "iife",
});
const css = (await readFile("src/app.css", "utf8")).match(
    /@font-face\s*{[^}]*}/g,
  ),
  server = createServer(async (q, r) => {
    if (q.url === "/")
      return r.end(
        `<!doctype html><meta charset=utf-8><style>${css.join("")}</style><script>${outputFiles[0].text.replaceAll("</script", "<\\/script")}</script>`,
      );
    try {
      r.end(await readFile("." + new URL(q.url, "http://x").pathname));
    } catch {
      r.writeHead(404).end();
    }
  }).listen(0, "127.0.0.1");
const browser = await chromium.launch(
    process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
  ),
  url = `http://127.0.0.1:${server.address().port}/`,
  pages = await Promise.all(
    Array.from({ length: JOBS }, async () => {
      const p = await browser.newPage();
      await p.goto(url);
      return p;
    }),
  ),
  end = await pages[0].evaluate(() => globalThis.ready);
await Promise.all(pages.map((p) => p.evaluate(() => globalThis.ready)));
const total = Math.round(end * FPS),
  ff = spawn(
    process.env.FFMPEG_PATH || "ffmpeg",
    `-y -loglevel error -f image2pipe -c:v mjpeg -framerate ${FPS} -i - -vf tpad=stop_mode=clone:stop_duration=1 -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart`
      .split(" ")
      .concat(out),
    { stdio: ["pipe", "inherit", "inherit"] },
  );
for (let i = 0; i < total; i += JOBS) {
  const list = await Promise.all(
    pages.map((p, k) =>
      i + k < total
        ? p.evaluate((t) => globalThis.frame(t), (i + k) / FPS)
        : null,
    ),
  );
  for (const b of list) if (b) ff.stdin.write(Buffer.from(b, "base64"));
}
ff.stdin.end();
await new Promise((r) => ff.on("close", r));
await browser.close();
server.close();
console.log(out, total, "frames");
