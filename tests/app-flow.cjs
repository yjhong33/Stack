/* Main path: choose photos, decorate, save files, reload, back up, go offline. */
const fs = require("fs"),
  { execFileSync } = require("child_process"),
  { open, photos, assert } = require("./helpers.cjs");
const probe = (file) =>
  JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      file,
    ]),
  );
(async () => {
  fs.mkdirSync("review", { recursive: true });
  const t = await open(),
    { page, tap } = t;
  await t.begin();
  const dates = Array.from(
    { length: 7 },
    (_, i) => `2026:12:24 1${i}:05:00`,
  ).concat(null, "2026:11:02 08:00:00");
  await t.add(await photos(page, dates));
  let p = await t.saved((p) => p.items.length === 9, "imported project");
  assert.equal(p.look, 2);
  assert.equal(p.title, "12월 24일");
  assert.match(await page.locator('[data-a="next-scene"]').innerText(), /1\/2/);

  // Theme, layout and ratio change the picture at once, and undo restores it.
  const first = await t.picture();
  await tap("sheet:theme");
  await tap("theme:noir");
  await tap("shut");
  const film = await t.picture();
  assert.notEqual(film, first);
  await tap("undo");
  assert.equal(await t.picture(), first, "undo restores the exact picture");
  await tap("redo");
  assert.equal(await t.picture(), film);
  await tap("sheet:layout");
  await tap("motion:grid");
  await tap("shut");
  await tap("ratio");
  p = await t.saved(
    (p) => p.motion === "grid" && p.ratio !== "9:16" && p.theme === "noir",
    "edited",
  );

  // One card: caption for this photo only.
  await tap("sheet:photos");
  await tap("card:0");
  await tap("sheet:text");
  await page.locator('[data-i="caption"]').fill("첫 카드");
  await tap("shut");
  await tap("whole");
  p = await t.saved((p) => p.items[0].caption === "첫 카드", "caption");
  assert.ok(p.items.slice(1).every((i) => !i.caption));

  // Pictures: every photo is in the saved files.
  await tap("make:image");
  await page.waitForSelector(".shots img", { timeout: 30000 });
  assert.equal(await page.locator(".shots img").count(), 3);
  const fits = () =>
    page.evaluate(() => {
      const top = document
        .querySelector(".out-row")
        .getBoundingClientRect().top;
      return [...document.querySelectorAll(".shots img,.out-view video")].every(
        (i) => i.getBoundingClientRect().bottom <= top + 1,
      );
    });
  assert.ok(await fits(), "pictures stay above the buttons");
  const names = [];
  page.on("download", (d) => names.push(d));
  await tap("download");
  await t.until(() => names.length === 3, "three picture files");
  const png = fs.readFileSync(await names[0].path());
  assert.equal(png.readUInt32BE(16), 1080);
  assert.equal(png.readUInt32BE(20), 1350);
  await tap("shut");

  // Video.
  await tap("make:video");
  await page.waitForSelector(".out-view video", { timeout: 45000 });
  assert.ok(await fits(), "video stays above the buttons");
  const wait = page.waitForEvent("download");
  await tap("download");
  const movie = await wait,
    file = "review/redesign-test." + movie.suggestedFilename().split(".").pop();
  await movie.saveAs(file);
  const info = probe(file),
    v = info.streams.find((s) => s.codec_type === "video"),
    tested = (s) =>
      assert.ok(
        Math.abs(Number(info.format.duration) - s) < 0.4,
        `${info.format.duration} vs ${s}`,
      );
  assert.deepEqual([v.width, v.height], [1080, 1350]);
  tested(
    parseFloat((await page.locator(".sheet h2").innerText()).split("·")[1]),
  );
  await tap("shut");

  // Everything is still there after a reload.
  await t.until(async () => (await t.stored())[0].thumbnail > 0, "thumbnail");
  await page.waitForTimeout(800);
  await page.reload();
  await page.waitForSelector(".home");
  await page.locator('[data-a^="open:"]').first().click();
  await t.ready();
  assert.equal((await t.stored())[0].items[0].caption, "첫 카드");

  // Backup and restore as a copy.
  await tap("back");
  await tap("go:settings");
  const saving = page.waitForEvent("download");
  await tap("backup");
  await (await saving).saveAs("review/redesign-backup.json");
  await page.locator("#restore").setInputFiles("review/redesign-backup.json");
  await page.waitForSelector(".library .works");
  const all = await t.stored();
  assert.equal(all.length, 2);
  const copy = all.find((q) => q.title.endsWith("(복원)")),
    ids = new Set(all.find((q) => q !== copy).items.map((i) => i.assetId));
  assert.ok(
    copy.items.every((i) => !ids.has(i.assetId)),
    "restored photos get their own ids",
  );
  await page.locator(`[data-a="open:${copy.id}"]`).click();
  await t.ready();
  await tap("back");

  // Offline.
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(500);
  await page.reload();
  await page.waitForSelector(".home");
  await t.context.setOffline(true);
  await page.reload();
  await page.waitForSelector(".home");
  await page.locator('[data-a^="open:"]').first().click();
  await t.ready();
  t.clean();
  await t.browser.close();
  console.log(
    "app-flow: PASS",
    JSON.stringify({
      video: [v.codec_name, v.width, v.height, info.format.duration],
    }),
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
