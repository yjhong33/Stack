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
  const files = await photos(
    page,
    Array.from({ length: 9 }, (_, i) => `2026:12:24 1${i}:05:00`),
  );
  await t.bring(files);
  await tap("view:grid");
  await tap("day-all:0");
  await t.until(
    async () => (await page.locator(".cell .n").count()) === 6,
    "a day fills the template up to its limit",
  );
  await page.locator(".cell").nth(7).click();
  assert.equal(await page.locator(".cell .n").count(), 6, "never more");
  assert.match(await page.locator("#toast").innerText(), /6장까지/);
  await tap("finish");
  await t.ready();
  let p = await t.saved((p) => p.items.length === 6, "imported project");
  // Asking for more room lets the same piece hold more.
  await tap("sheet:photos");
  await tap("more-room");
  await tap("add-photos");
  await tap("view:grid");
  for (let i = 0; i < 9; i++) {
    const cell = page.locator(".cell").nth(i);
    if (i > 5) await cell.click();
  }
  await tap("finish");
  await t.ready();
  p = await t.saved((p) => p.items.length === 9, "three more photos");
  assert.equal(p.look, 2);
  assert.equal(p.title, "12월 24일");
  assert.match(
    await page.locator('[data-a="next-scene"]').innerText(),
    /\/\s*2/,
  );

  // Theme, layout and ratio change the picture at once, and undo restores it.
  const first = await t.picture();
  await t.style("theme");
  await tap("theme:noir");
  await tap("shut");
  const film = await t.picture();
  assert.notEqual(film, first);
  await tap("undo");
  assert.equal(await t.picture(), first, "undo restores the exact picture");
  await tap("redo");
  assert.equal(await t.picture(), film);
  await t.style("layout");
  await tap("motion:scatter");
  await tap("tab:ratio");
  await tap("ratio:4:5");
  await tap("shut");
  p = await t.saved(
    (p) => p.motion === "scatter" && p.ratio !== "9:16" && p.theme === "noir",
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
  await tap("make:video");
  await tap("kind:image");
  await page.waitForSelector(".shots img", { timeout: 30000 });
  assert.equal(
    await page.locator(".shots img").count(),
    Math.ceil(p.items.length / 6),
  );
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
  await t.until(
    () => names.length === Math.ceil(p.items.length / 6),
    "every picture file",
  );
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
    await page
      .locator(".out-view video")
      .evaluate((v) => (Number.isFinite(v.duration) ? v.duration : 0)),
  );
  assert.ok(Number(info.format.duration) > 3);
  // Nothing blinks: no two neighbouring pictures differ much, nor do the last
  // and the first, which meet when the video repeats.
  const size = 54 * 68,
    raw = execFileSync(
      "ffmpeg",
      `-v error -i ${file} -vf scale=54:68,format=gray -f rawvideo -`.split(
        " ",
      ),
      { maxBuffer: 1e8 },
    ),
    shots = raw.length / size,
    gap = (a, b) => {
      let v = 0;
      for (let i = 0; i < size; i++)
        v += Math.abs(raw[a * size + i] - raw[b * size + i]);
      return v / size;
    };
  let jump = 0;
  for (let i = 1; i < shots; i++) jump = Math.max(jump, gap(i, i - 1));
  assert.ok(jump < 20, "largest step between pictures: " + jump);
  assert.ok(gap(0, shots - 1) < 4, "the video repeats without a seam");
  // It opens on the empty page, not on the finished piece.
  const done = shots - 1 - Math.round(30 * 0.6);
  assert.ok(gap(0, done) > 8, "no finished picture first: " + gap(0, done));
  assert.ok(gap(3, done) > 8);
  // The preview hands over to the video only when it plays.
  await page.waitForSelector(".out-view video.on");
  assert.equal(await page.locator(".out-view canvas").count(), 1);
  assert.doesNotMatch(await page.locator(".sheet").innerText(), /mp4|png/i);
  await tap("shut");

  // Everything is still there after a reload.
  await t.until(async () => (await t.stored())[0].thumbnail > 0, "thumbnail");
  await page.waitForTimeout(800);
  await page.reload();
  await page.waitForSelector(".home");
  await tap("go:library");
  await page.locator('.works [data-a^="open:"]').first().click();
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
  await tap("go:library");
  await page.locator('.works [data-a^="open:"]').first().click();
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
