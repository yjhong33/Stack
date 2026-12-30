/* Shared steps for the browser checks. */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const BASE = process.env.STACK_URL || "http://127.0.0.1:3001/";

/** Adds a capture time to a JPEG the way a camera does (EXIF APP1). */
function withDate(jpeg, text) {
  const date = Buffer.from(text + "\0", "ascii"), // 2026:12:24 09:12:00
    tiff = Buffer.alloc(8 + 18 + 18 + date.length);
  tiff.write("II*\0", 0, "latin1");
  tiff.writeUInt32LE(8, 4);
  tiff.writeUInt16LE(1, 8); // IFD0: pointer to the EXIF block
  tiff.writeUInt16LE(0x8769, 10);
  tiff.writeUInt16LE(4, 12);
  tiff.writeUInt32LE(1, 14);
  tiff.writeUInt32LE(26, 18);
  tiff.writeUInt16LE(1, 26); // EXIF: DateTimeOriginal
  tiff.writeUInt16LE(0x9003, 28);
  tiff.writeUInt16LE(2, 30);
  tiff.writeUInt32LE(date.length, 32);
  tiff.writeUInt32LE(44, 36);
  date.copy(tiff, 44);
  const body = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiff]),
    head = Buffer.alloc(4);
  head.writeUInt16BE(0xffe1, 0);
  head.writeUInt16BE(body.length + 2, 2);
  return Buffer.concat([jpeg.subarray(0, 2), head, body, jpeg.subarray(2)]);
}
/** Numbered colour pictures. `dates` entries may be null for "no date". */
async function photos(page, dates, size = [1200, 900]) {
  const list = await page.evaluate(
    async ([n, w, h]) => {
      const out = [];
      for (let i = 0; i < n; i++) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const x = c.getContext("2d");
        x.fillStyle = `hsl(${(i * 47) % 360} 60% 55%)`;
        x.fillRect(0, 0, w, h);
        x.fillStyle = "#fff";
        x.font = `bold ${h / 2}px sans-serif`;
        x.textAlign = "center";
        x.fillText(i + 1, w / 2, h * 0.68);
        out.push(c.toDataURL("image/jpeg", 0.8).split(",")[1]);
      }
      return out;
    },
    [dates.length, ...size],
  );
  return list.map((b, i) => ({
    name: `photo-${i + 1}.jpg`,
    mimeType: "image/jpeg",
    buffer: dates[i]
      ? withDate(Buffer.from(b, "base64"), dates[i])
      : Buffer.from(b, "base64"),
  }));
}
async function open(options = {}) {
  const browser = await chromium.launch(
      process.env.CHROMIUM_PATH
        ? { executablePath: process.env.CHROMIUM_PATH }
        : {},
    ),
    context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      acceptDownloads: true,
      ...options,
    }),
    page = await context.newPage(),
    problems = [],
    outside = [];
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  context.on("request", (r) => {
    if (/^https?:/.test(r.url()) && !r.url().startsWith(BASE))
      outside.push(r.url());
  });
  const press = (action, index = 0) =>
    page.locator(`[data-a="${action}"]:not(.dim):visible`).nth(index).click();
  /** Presses a button; for one in a row of tools, opens that row first. */
  const tap = async (action, index = 0) => {
    const row = {
      "sheet:bg": "bg",
      "sheet:sticker": "sticker",
      words: "sticker",
    }[action];
    if (row && (await page.locator(`[data-a="kit:${row}"]:visible`).count()))
      await press("kit:" + row);
    return press(action, index);
  };
  /** Papers and filters are rows of tools; layout and ratio share a sheet. */
  const style = async (id) => {
    if (["theme", "look"].includes(id)) return press("kit:" + id);
    if (!(await page.locator(".tabbed").count())) await press("style");
    await press("tab:" + id);
  };
  /** Projects as stored on the device, newest first. */
  const stored = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const r = indexedDB.open("stack-app");
          r.onerror = () => reject(r.error);
          r.onsuccess = () => {
            const db = r.result,
              q = db.transaction("projects").objectStore("projects").getAll();
            q.onsuccess = () => {
              db.close();
              resolve(
                q.result
                  .sort((a, b) => b.updatedAt - a.updatedAt)
                  .map((p) => ({ ...p, thumbnail: p.thumbnail?.size })),
              );
            };
          };
        }),
    );
  const until = async (check, label, ms = 8000) => {
    const end = Date.now() + ms;
    for (;;) {
      const v = await check();
      if (v) return v;
      if (Date.now() > end) throw Error("Timed out: " + label);
      await page.waitForTimeout(60);
    }
  };
  /** Waits for a saved change to the newest project. */
  const saved = (test, label) =>
    until(async () => (await stored()).find((p) => test(p)), label);
  const ready = () =>
    page.waitForSelector('canvas[data-t="stage"][data-ready="true"]');
  const begin = async ({ guide } = {}) => {
    await page.goto(BASE);
    // With reduced motion the intro shows its last picture straight away.
    await page.waitForSelector('[data-a="skip"],[data-a="start"]');
    if (await page.locator('[data-a="skip"]').count()) await tap("skip");
    await tap("start");
    await page.waitForSelector(".home");
    if (guide) return;
    await tap("tour-skip"); // skipping once hides every tip
    await page.waitForSelector(".tour", { state: "detached" });
  };
  /** The template the next steps start from, by its place on the first screen. */
  let chosen = 0;
  const template = async (id) => {
    await tap("shape:" + (["tall", "full"].includes(id) ? "four" : "many"));
    chosen = Number(
      await page.locator(`.tpl[data-key="t${id}"]`).getAttribute("data-n"),
    );
  };
  /** Template -> photos -> editor. */
  const sample = async () => {
    await tap("use:" + chosen);
    await tap("sample");
    await tap("finish");
    await ready();
  };
  const bring = async (files) => {
    await tap("use:" + chosen);
    await page.locator("#upload").setInputFiles(files);
    await page.waitForSelector(".cell");
  };
  const add = async (files, n = files.length) => {
    await bring(files);
    if (files.length > 6) {
      await tap("view:grid");
      for (let i = 0; i < n; i++) await page.locator(".cell").nth(i).click();
    } else
      await until(
        async () =>
          Number(await page.locator(".count b").innerText()) === files.length,
        "photos that all fit go in by themselves",
      );
    await tap("finish");
    await ready();
  };
  const look = () =>
    page.evaluate(() => {
      const c = document.querySelector('canvas[data-t="stage"]'),
        s = document.createElement("canvas");
      s.width = 60;
      s.height = 90;
      const x = s.getContext("2d");
      x.drawImage(c, 0, 0, 60, 90);
      // A short fingerprint keeps failure messages readable.
      return x
        .getImageData(0, 0, 60, 90)
        .data.reduce((h, v) => Math.imul(h ^ v, 16777619) >>> 0, 2166136261);
    });

  /** Pixels of the live canvas, to tell whether the picture really changed. */
  const picture = async () => {
    // Motion is springs, so wait until two looks in a row are the same.
    await page.waitForTimeout(400);
    let last = 0;
    for (;;) {
      const now = await look();
      if (now === last) return now;
      last = now;
      await page.waitForTimeout(150);
    }
  };
  const clean = () => {
    assert.deepEqual(problems, []);
    assert.deepEqual(outside, [], "no request may leave the app");
  };
  return {
    style,
    browser,
    context,
    page,
    tap,
    stored,
    saved,
    until,
    ready,
    begin,
    template,
    sample,
    add,
    bring,
    picture,
    clean,
    problems,
  };
}
module.exports = { open, photos, withDate, BASE, assert };
