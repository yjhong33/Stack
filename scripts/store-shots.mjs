/* Draws the App Store screenshots from the real app:
   npm run build && node scripts/store-shots.mjs
   Run it again after changing the example photos or the screens. */
import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname } from "node:path";
import { createRequire } from "node:module";
import { chromium } from "playwright";
const { withDate } = createRequire(import.meta.url)("../tests/helpers.cjs");

const OUT = "store/screenshots/",
  // App Store Connect: iPhone with Dynamic Island, medium and large.
  SIZES = { "iphone-6.3": [402, 874], "iphone-6.9": [440, 956] },
  SLIDES = [
    ["home", "오늘의 순간을\n한 장에", "#a3bdd1", "#17181b"],
    ["edit", "사진만 고르면\n바로 완성", "#5c2230", "#fff6ec"],
    ["days", "날짜를 넘기며\n그날의 사진을", "#e3c98f", "#17181b"],
    ["frame", "종이 색과 필터도\n취향대로", "#d3a3a4", "#17181b"],
    ["sticker", "스티커와 글씨로\n나답게", "#8f9f82", "#17181b"],
    ["out", "사진과 영상으로\n바로 공유", "#f5f1e8", "#17181b"],
  ];
const TYPES = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".jpg": "image/jpeg",
    ".woff2": "font/woff2",
  },
  server = createServer(async (q, r) => {
    const path = new URL(q.url, "http://x").pathname.replace(
      /\/$/,
      "/index.html",
    );
    try {
      const body = await readFile("dist" + path);
      r.setHeader(
        "content-type",
        TYPES[extname(path)] || "application/octet-stream",
      );
      r.end(body);
    } catch {
      r.writeHead(404).end();
    }
  }).listen(0, "127.0.0.1"),
  browser = await chromium.launch(
    process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
  );
if (!server.listening) await new Promise((r) => server.once("listening", r));
const url = `http://127.0.0.1:${server.address().port}/`;

async function app() {
  const context = await browser.newContext({
      viewport: { width: 390, height: 800 },
      deviceScaleFactor: 3,
      hasTouch: true,
      locale: "ko-KR",
      timezoneId: "Asia/Seoul",
    }),
    page = await context.newPage();
  page.setDefaultTimeout(9000);
  // The share button as the iPhone app shows it.
  await context.addInitScript(() => {
    navigator.canShare = () => true;
    navigator.share = async () => {};
    addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent =
        ":root{--safe-t:10px!important;--safe-b:10px!important}.out [data-a=download],#toast{visibility:hidden}:focus-visible{outline:none!important}";
      document.head.append(s);
    });
  });
  const tap = (a) =>
    page.locator(`[data-a="${a}"]:not(.dim):visible`).first().click();
  await page.goto(url);
  await tap("skip");
  await tap("start");
  await tap("tour-skip");
  await page.waitForTimeout(3200); // every template has played through
  return { page, tap, rest: (ms) => page.waitForTimeout(ms) };
}
/** The example photos as if taken on many days of one month. */
async function month(page) {
  const days = [3, 5, 6, 9, 12, 12, 13, 15, 17, 18, 18, 18, 20, 21, 21, 23],
    dates = days
      .map((d, i) => [d, 9 + (i % 9)])
      .concat([10, 12, 14, 16, 18, 20].map((h) => [24, h])),
    list = await page.evaluate(async (n) => {
      const i = new Image();
      i.src = "./assets/sample-sheet.jpg";
      await i.decode();
      const w = i.width / 4,
        h = i.height / 3;
      return Array.from({ length: n }, (_, k) => {
        const c = document.createElement("canvas"),
          q = (k * 5 + 2) % 12;
        c.width = 560;
        c.height = 700;
        c.getContext("2d").drawImage(
          i,
          (q % 4) * w,
          Math.floor(q / 4) * h,
          w,
          h,
          0,
          0,
          560,
          700,
        );
        return c.toDataURL("image/jpeg", 0.92).split(",")[1];
      });
    }, dates.length);
  return list.map((b, i) => ({
    name: `IMG_${i}.jpg`,
    mimeType: "image/jpeg",
    buffer: withDate(
      Buffer.from(b, "base64"),
      `2026:12:${String(dates[i][0]).padStart(2, "0")} ${String(dates[i][1]).padStart(2, "0")}:10:00`,
    ),
  }));
}
const shots = {};
async function picking() {
  const { page, tap, rest } = await app();
  // Both templates finished, not one of them half way.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await rest(4600);
  shots.home = await page.screenshot();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await tap("use:0");
  await page.setInputFiles("#upload", await month(page));
  await page.waitForSelector(".cell");
  await rest(1200);
  await tap("view:grid");
  await rest(600);
  for (let i = 0; i < 3; i++) {
    await page.locator(".cell").nth(i).click();
    await rest(1000);
  }
  await tap("view:flip");
  await rest(900);
  await tap("day-step:-1");
  await rest(2500);
  shots.days = await page.screenshot();
  await page.context().close();
}
async function editing() {
  const { page, tap, rest } = await app();
  await tap("use:0");
  await tap("sample");
  await rest(1900);
  await tap("finish");
  await rest(2500);
  shots.edit = await page.screenshot();
  await tap("kit:theme");
  await tap("theme:cut");
  await rest(1500);
  shots.frame = await page.screenshot();
  await tap("theme:classic");
  await rest(500);
  const put = async (shelf, id, x, y) => {
    await tap("kit:sticker");
    await tap("sheet:sticker");
    await rest(400);
    await tap("shelf:" + shelf);
    await rest(300);
    await tap("sticker-add:" + id);
    await rest(500);
    if (await page.locator(".sheet [data-a=shut]:visible").count())
      await tap("shut");
    await rest(700);
    const b = await page.locator(".stage canvas").boundingBox(),
      cx = b.x + b.width / 2,
      cy = b.y + b.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + x / 2, cy + y / 2, { steps: 5 });
    await page.mouse.move(cx + x, cy + y, { steps: 5 });
    await page.mouse.up();
    await rest(400);
    await page.mouse.click(b.x + 4, b.y + b.height / 2);
    await rest(400);
  };
  for (const s of STICKERS) await put(...s);
  await tap("kit:sticker");
  await tap("sheet:sticker");
  await rest(300);
  await tap("shelf:euro");
  await rest(900);
  shots.sticker = await page.screenshot();
  await tap("shut");
  await rest(500);
  await tap("make:video");
  await page.waitForSelector(".sheet video.on", { timeout: 60000 });
  await rest(300);
  await page.evaluate(() => {
    const v = document.querySelector(".sheet video");
    v.pause();
    v.currentTime = v.duration - 0.9;
    return new Promise((r) => (v.onseeked = r));
  });
  await rest(400);
  shots.out = await page.screenshot();
  await page.context().close();
}
const STICKERS = [
  ["euro", "e-bow", 0, 30],
  ["euro", "e-camera", -95, 190],
  ["euro", "e-tulip", 92, -170],
];
await Promise.all([picking(), editing()]);

for (const [name, [w, h]] of Object.entries(SIZES)) {
  await mkdir(OUT + name, { recursive: true });
  const page = await browser.newPage({
    viewport: { width: w, height: h },
    deviceScaleFactor: 3,
  });
  await page.goto(url);
  for (const [i, [id, title, ground, ink]] of SLIDES.entries()) {
    await page.evaluate(
      async ([src, title, ground, ink, k]) => {
        document.body.innerHTML = `<div style="position:fixed;inset:0;z-index:99;background:${ground};color:${ink};font-family:StackUI;text-align:center;overflow:hidden"><p style="margin:${44 * k}px 0 ${26 * k}px;font-size:${36 * k}px;line-height:1.25;font-weight:700;letter-spacing:-.03em;white-space:pre-line">${title}</p><img src="${src}" style="display:block;margin:0 auto;width:${332 * k}px;border-radius:${34 * k}px;box-shadow:0 ${18 * k}px ${50 * k}px rgba(0,0,0,.35)"></div>`;
        await document.querySelector("img").decode();
        await document.fonts.load("700 36px StackUI", title);
      },
      [
        "data:image/png;base64," + shots[id].toString("base64"),
        title,
        ground,
        ink,
        w / 402,
      ],
    );
    await writeFile(
      `${OUT}${name}/${i + 1}-${id}.jpg`,
      await page.screenshot({ type: "jpeg", quality: 93 }),
    );
  }
  await page.close();
}
await browser.close();
server.close();
console.log(
  "Store screenshots:",
  SLIDES.length,
  "x",
  Object.keys(SIZES).join(", "),
);
