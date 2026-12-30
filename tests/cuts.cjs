/* The two four-photo templates: a checked mount and a long strip. */
const fs = require("node:fs"),
  { open, photos, assert } = require("./helpers.cjs");
(async () => {
  const t = await open({
      hasTouch: true,
      viewport: { width: 393, height: 852 },
    }),
    { page, tap } = t,
    canvas = page.locator(".stage canvas"),
    /** The largest difference between colour channels near a point. */
    colour = (x, y) =>
      canvas.evaluate(
        (c, [x, y]) => {
          const d = c
            .getContext("2d")
            .getImageData(c.width * x, c.height * y, 40, 40).data;
          let v = 0;
          for (let i = 0; i < d.length; i += 4)
            v = Math.max(
              v,
              Math.max(d[i], d[i + 1], d[i + 2]) -
                Math.min(d[i], d[i + 1], d[i + 2]),
            );
          return v;
        },
        [x, y],
      );
  await t.begin();
  // The first question narrows the templates down.
  const shown = () =>
    page.locator(".tpl b").evaluateAll((l) => l.map((e) => e.textContent));
  assert.deepEqual(await shown(), ["스택", "스크랩"]);
  const same = async () => {
    const l = await page.locator(".tpl canvas").evaluateAll((l) =>
      l.map((e) => {
        const r = e.getBoundingClientRect();
        return [r.top, r.height, r.bottom].map(Math.round).join();
      }),
    );
    assert.equal(new Set(l).size, 1, "both at one height: " + l);
    const [over, low, tabs] = await page.evaluate(() => {
      const f = document.querySelector(".feed");
      return [
        f.scrollHeight - f.clientHeight,
        document.querySelector(".tpl small").getBoundingClientRect().bottom,
        document.querySelector(".tabs").getBoundingClientRect().top,
      ];
    });
    assert.ok(over <= 0 && low < tabs, "no scrolling on the first screen");
  };
  for (const [width, height] of [
    [320, 568],
    [844, 390],
    [375, 667],
    [393, 852],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    await same();
  }
  await tap("shape:four");
  assert.deepEqual(await shown(), ["세로 네 컷", "네모 네 컷"]);
  await same();
  await t.template("tall");
  await t.add(await photos(page, Array(4).fill("2026:12:24 09:12:00")));
  let p = await t.saved(
    (p) => p.motion === "tall" && p.theme === "classic",
    "one long strip",
  );
  assert.equal(p.stickers.length, 0);
  // The small checked print is the first of its papers.
  await t.style("theme");
  await tap("theme:mount");
  await t.saved((p) => p.motion === "booth" && p.theme === "check", "mount");
  await tap("theme:cut");
  p = await t.saved((p) => p.theme === "cut" && p.motion === "tall", "back");
  assert.equal(p.stickers.length, 0);
  assert.equal(p.pattern, "sun", "the ground comes back");
  assert.equal(p.background, "#a3bdd1");
  await tap("theme:mount");
  p = await t.saved((p) => p.motion === "booth", "mount again");
  assert.equal(p.pattern, "photo");
  assert.equal(p.stickers.length, 2);
  assert.ok(!p.line, "no writing until it is written");
  await page.waitForTimeout(600);
  assert.ok((await colour(0.4, 0.4)) < 60, "photos are black and white");

  // Writing on the paper: tap beside the photos.
  const box = await canvas.boundingBox();
  await page.touchscreen.tap(
    box.x + box.width * 0.46,
    box.y + box.height * 0.72,
  );
  await page.waitForSelector('[data-i="caption"]');
  await page.locator('[data-i="caption"]').fill("우리의 네 컷");
  await tap("shut");
  await t.saved((p) => p.line === "우리의 네 컷", "the line on the paper");
  await page.screenshot({ path: "review/cuts-mount.png" });

  // Back to colour, then to plain black and white, for every photo.
  await t.style("look");
  await tap("look:orig");
  await page.waitForTimeout(400);
  assert.ok((await colour(0.4, 0.4)) > 60, "original colours");
  await tap("look:mono");
  await page.waitForTimeout(400);
  assert.ok((await colour(0.4, 0.4)) < 8, "plain black and white");

  // A colour chosen for the background is seen: the photo behind goes away.
  await tap("sheet:bg");
  await tap("ground:color");
  await page.locator('.sheet [data-a^="background:#"]').first().click();
  await t.saved((p) => p.pattern !== "photo" && p.background, "colour behind");
  // No background at all, then one from the photo library.
  await tap("ground:none");
  await t.saved((p) => p.pattern === "none", "no background");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "review/ground-none.png" });
  // Nothing around the print: it reaches the corners and stands straight.
  const { pageOf, perScene, place } = await import("../src/core.js");
  p = (await t.stored())[0];
  for (const motion of ["booth", "tall", "scatter", "stack", "cover", "wall"]) {
    const q = { ...p, motion, ratio: "1:1", head: 0.2 },
      [W, H] = pageOf(q);
    assert.ok(W * H < 2.1e6 && W <= 1080, motion + " can be a video");
    const n = Math.min(4, perScene(q));
    for (let i = 0; i < n; i++) {
      const g = place(q, W, H, n, i);
      assert.equal(g.angle, 0, motion);
      assert.ok(g.x - g.w / 2 > -1 && g.x + g.w / 2 < W + 1, motion);
    }
    const g = place(q, W, H, n, 0);
    if (motion === "scatter" || motion === "stack")
      assert.ok(Math.abs(g.x - g.w / 2) < 1, motion + " starts at the edge");
  }
  await tap("ground:color");
  await t.saved((p) => !["none", "photo"].includes(p.pattern), "and back");
  await tap("ground:photo");
  await page.setInputFiles("#back-upload", (await photos(page, [""]))[0]);
  p = await t.saved((p) => p.pattern === "photo" && p.back, "own background");
  assert.equal(p.clear, true);
  assert.ok(!p.items.some((i) => i.assetId === p.back));
  await page.waitForTimeout(700);
  await page.screenshot({ path: "review/ground-photo.png" });
  await tap("clear:0");
  await t.saved((p) => p.clear === false, "soft");
  await tap("undo");
  await t.saved((p) => p.clear === true, "clear again");
  await tap("shut");

  // The black film print, from the layouts, keeps photos and writing.
  await t.style("layout");
  await tap("motion:full");
  await tap("shut");
  await page.waitForSelector(".sheet.low", { state: "detached" });
  assert.equal(await page.locator('[data-a="kit:bg"]').count(), 0);
  await t.style("theme");
  await tap("theme:cut");
  p = await t.saved((p) => p.motion === "full" && p.theme === "cut", "film");
  assert.equal(p.items.length, 4);
  assert.equal(p.line, "우리의 네 컷");
  await page.waitForTimeout(500);
  await page.screenshot({ path: "review/cuts-strip.png" });

  // Saved as one picture.
  await tap("make:video");
  await page.waitForSelector(".out-view video", { timeout: 45000 });
  await tap("kind:image");
  await page.waitForSelector(".shots img", { timeout: 20000 });
  const file = page.waitForEvent("download");
  await tap("download");
  await (await file).saveAs("review/cuts-saved.png");
  assert.ok(fs.statSync("review/cuts-saved.png").size > 50000);
  await tap("shut");

  const names = (pre) =>
    page
      .locator(`:is(.sheet, .kit-row) [data-a^="${pre}:"]`)
      .evaluateAll((l) => l.map((e) => e.dataset.a.split(":")[1]));
  // Photo booth prints: the page is the paper, with nothing written on it.
  await tap("back");
  await page.waitForSelector(".home");
  await t.template("tall");
  await t.add(await photos(page, Array(4).fill("2026:12:25 09:12:00")));
  p = await t.saved((p) => p.motion === "tall" && !p.line, "title");
  assert.equal(p.items.length, 4);
  await page.waitForTimeout(700);
  await t.style("ratio");
  await tap("ratio:1:1");
  await t.saved((p) => p.motion === "tall" && p.ratio === "1:1", "square");
  await tap("tab:layout");
  assert.deepEqual(await names("motion"), [
    "stack",
    "scatter",
    "full",
    "tall",
    "full",
  ]);
  await tap("motion:full");
  await t.saved((p) => p.motion === "full", "two by two");
  // Each of the four is 2:3 like a print from a booth, over an empty foot.
  const { place: at } = await import("../src/core.js"),
    cell = at(
      { ...p, motion: "full", ratio: "9:16", head: 0 },
      1080,
      1920,
      4,
      0,
    );
  assert.ok(Math.abs(cell.h / cell.w - 1.5) < 0.02, "2:3 photos");
  for (const [r, h] of [
    ["9:16", 1920],
    ["2:3", 1620],
    ["4:5", 1350],
    ["1:1", 1080],
  ]) {
    const low = at({ ...p, motion: "full", ratio: r, head: 0 }, 1080, h, 4, 3),
      foot = 1 - (low.y + low.h / 2) / h;
    assert.ok(foot > 0.195 && foot < 0.24, r + " foot " + foot);
  }
  await tap("motion:tall");
  await t.saved((p) => p.motion === "tall", "long strips");
  await tap("motion:full");
  await t.saved((p) => p.motion === "full", "large again");
  await tap("undo");
  await t.saved((p) => p.motion === "tall", "undone");
  await tap("shut");

  // A piece in a theme and layout no longer on offer opens as it was. Both
  // stand first in their lists, only for this piece.
  await tap("back");
  await page.waitForSelector(".home");
  await page.waitForTimeout(1200); // the last save, with its picture
  await page.evaluate(
    () =>
      new Promise((ok, no) => {
        const r = indexedDB.open("stack-app");
        r.onerror = no;
        r.onsuccess = () => {
          const s = r.result
              .transaction("projects", "readwrite")
              .objectStore("projects"),
            all = s.getAll();
          all.onsuccess = () => {
            const p = all.result.sort((a, b) => b.updatedAt - a.updatedAt)[0];
            Object.assign(p, { theme: "cafe", motion: "cascade" });
            s.put(p).onsuccess = () => {
              r.result.close();
              ok();
            };
          };
        };
      }),
  );
  await page.reload();
  await page.waitForSelector(".home");
  await tap("go:library");
  await page.locator('.works [data-a^="open:"]').first().click();
  await t.ready();
  await t.style("theme");
  assert.deepEqual((await names("theme")).slice(0, 2), ["cafe", "classic"]);
  assert.equal((await names("theme")).length, 8);
  await t.style("layout");
  assert.deepEqual((await names("motion")).slice(0, 2), ["cascade", "stack"]);
  await tap("shut");
  await page.waitForSelector(".sheet.low", { state: "detached" });
  await t.style("theme");
  await tap("theme:noir");
  await t.saved((p) => p.theme === "noir" && p.motion === "cascade", "changed");
  assert.equal((await names("theme")).length, 7);
  t.clean();
  await t.browser.close();
  console.log("four-photo templates: PASS");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
