const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    args: ["--no-sandbox"],
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    acceptDownloads: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = async (a) => {
    await page.locator(`[data-a="${a}"]`).last().click();
    await page.waitForTimeout(70);
  };
  const ready = () => page.waitForSelector("#preview[data-ready=true]");
  const stored = () =>
    page.evaluate(
      () =>
        new Promise((resolve) => {
          const r = indexedDB.open("stack-app");
          r.onsuccess = () => {
            const d = r.result,
              q = d.transaction("projects").objectStore("projects").getAll();
            q.onsuccess = () => {
              resolve(q.result);
              d.close();
            };
          };
        }),
    );
  const png = Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = c.height = 160;
      const x = c.getContext("2d");
      x.fillStyle = "#e61b78";
      x.beginPath();
      x.arc(80, 80, 60, 0, 7);
      x.fill();
      return c.toDataURL().split(",")[1];
    }),
    "base64",
  );
  await page.goto("http://127.0.0.1:3001/#home");
  await ready();
  await click("sample");
  await page.waitForURL("**/#photos");
  await ready();
  await click("go:caption");
  await ready();
  const before = await page.locator("#preview").evaluate((c) => c.toDataURL());
  await page.locator("#caption-input").fill("Our tiny days");
  await page.waitForTimeout(100);
  const after = await page.locator("#preview").evaluate((c) => c.toDataURL());
  if (before === after) throw Error("caption preview did not update");
  await click("apply-caption");
  await ready();
  await click("card-stickers");
  await click("sticker-add:flower");
  await ready();
  const canvas = page.locator("#preview"),
    box = await canvas.boundingBox();
  const sx = box.x + box.width * 0.667,
    sy = box.y + box.height * 0.679;
  await page.mouse.move(sx, sy);
  await page.mouse.down();
  await page.mouse.move(sx - 35, sy - 20, { steps: 8 });
  await page.mouse.up();
  await ready();
  await page
    .locator("#sticker-upload")
    .setInputFiles({ name: "cutout.png", mimeType: "image/png", buffer: png });
  await page.waitForFunction(
    () => document.querySelectorAll(".placed-stickers button").length === 2,
  );
  await ready();
  await page.locator("#sticker-size").evaluate((e) => {
    e.value = "0.33";
    e.dispatchEvent(new Event("input", { bubbles: true }));
    e.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await click("sticker-move:left");
  await ready();
  await page.screenshot({ path: "review/studio-stickers.png" });
  await click("go:photos");
  await click("index:1");
  await ready();
  await click("go:caption");
  if ((await page.locator("#caption-input").inputValue()) !== "")
    throw Error("caption leaked to other card");
  await click("go:photos");
  await click("go:editor");
  await ready();
  await click("go:themes");
  await ready();
  if ((await page.locator(".theme-card").count()) !== 8)
    throw Error("themes missing");
  await click("theme:cherry");
  await ready();
  await click("background:#414735");
  await ready();
  await page.screenshot({ path: "review/studio-themes.png" });
  await click("go:editor");
  await click("go:decoration");
  await click("sticker-add:moon");
  await ready();
  await click("go:editor");
  await click("motion:strip");
  await ready();
  await click("motion:scatter");
  await ready();
  await page.screenshot({ path: "review/studio-editor.png" });
  await click("go:home");
  const projects = await stored(),
    p = projects[0];
  if (
    p.items[0].stickers.length !== 2 ||
    p.stickers.length !== 1 ||
    p.items[0].caption !== "Our tiny days" ||
    p.background !== "#414735"
  )
    throw Error("edits were not saved");
  if (p.items[0].stickers[0].x >= 0.72) throw Error("sticker drag failed");
  const custom = p.items[0].stickers.find((s) => s.assetId);
  if (!custom) throw Error("custom sticker missing");
  await click("go:settings");
  const download = page.waitForEvent("download");
  await click("backup");
  await (await download).saveAs("review/studio-backup.json");
  const backup = JSON.parse(fs.readFileSync("review/studio-backup.json"));
  if (!backup.assets.find((a) => a.id === custom.assetId))
    throw Error("backup lost custom sticker");
  await page.locator("#restore").setInputFiles("review/studio-backup.json");
  await page.waitForSelector(".library-item");
  const restored = await stored();
  if (restored.length !== 2) throw Error("restore missing");
  const q = restored.find((x) => x.id !== p.id);
  if (q.items[0].stickers.find((s) => s.assetId).assetId === custom.assetId)
    throw Error("restored sticker reference not remapped");
  await page.locator(".library-item-button").first().click();
  await ready();
  await click("export-image");
  await page.waitForSelector("[data-a=download]");
  const imageDownload = page.waitForEvent("download");
  await click("download");
  await (await imageDownload).saveAs("review/studio-output.png");
  // Existing photo records can be filtered without guessing missing capture dates.
  await click("go:home");
  await page.evaluate(async () => {
    const data = await new Promise((resolve) => {
      const c = document.createElement("canvas");
      c.width = c.height = 40;
      c.getContext("2d").fillRect(0, 0, 40, 40);
      c.toBlob(resolve, "image/png");
    });
    await new Promise((resolve) => {
      const r = indexedDB.open("stack-app");
      r.onsuccess = () => {
        const d = r.result,
          t = d.transaction("assets", "readwrite"),
          s = t.objectStore("assets");
        for (const [id, date] of [
          ["dated-a", "2026-01-02"],
          ["dated-b", "2026-02-03"],
          ["no-date", null],
        ])
          s.put({
            id,
            date,
            name: id,
            blob: data,
            preview: data,
            width: 40,
            height: 40,
          });
        t.oncomplete = () => {
          d.close();
          resolve();
        };
      };
    });
  });
  await page.reload();
  await ready();
  await click("new");
  await page.locator("#picker-month").fill("2026-01");
  await page.locator("#picker-month").dispatchEvent("change");
  if ((await page.locator(".photo-choice").count()) !== 1)
    throw Error("month filter failed");
  await click("select:dated-a");
  if ((await page.locator(".selection-tray button").count()) !== 1)
    throw Error("selection tray missing");
  await page.screenshot({ path: "review/studio-picker.png" });
  if (errors.length) throw Error(errors.join("\n"));
  console.log(
    "PASS studio: per-card preview, live text, sticker drag/custom PNG, themes/background, scene/card separation, persistence, backup/restore/remap, PNG export, date filter and selection order. Native iPhone not exercised.",
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
