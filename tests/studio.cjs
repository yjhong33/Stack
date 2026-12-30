/* Choosing by date, card editing by finger, buttons and keys, and stickers. */
const { open, photos, assert } = require("./helpers.cjs");
(async () => {
  const t = await open({ hasTouch: true, reducedMotion: "reduce" }),
    { page, tap } = t;
  await t.begin();
  await t.bring(
    await photos(page, [
      ...Array.from({ length: 6 }, (_, i) => `2026:12:24 1${i}:00:00`),
      "2026:12:20 09:00:00",
      "2026:11:02 09:00:00",
      null,
    ]),
  );
  await t.tap("view:flip");

  /* ---- by date ---- */
  const cdp = await t.context.newCDPSession(page),
    touch = (type, ...pts) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: pts.map(([x, y], id) => ({ x, y, id })),
      }),
    mid = async (l) => {
      const b = await l.boundingBox();
      return [b.x + b.width / 2, b.y + b.height / 2];
    },
    swipe = async ([x, y], dx, dy) => {
      await touch("touchStart", [x, y]);
      for (let i = 1; i <= 6; i++) {
        await touch("touchMove", [x + (dx * i) / 6, y + (dy * i) / 6]);
        await page.waitForTimeout(16);
      }
      await touch("touchEnd");
      await page.waitForTimeout(80);
    },
    day = () => page.locator(".day h2").first().innerText(),
    count = async () => Number(await page.locator(".count b").innerText()),
    front = page.locator(".arc[data-p]");
  assert.match(await day(), /24일/);
  await swipe(await mid(front), 60, 0);
  assert.match(await day(), /20일/, "a swipe turns the day");
  await swipe(await mid(front), -60, 0);
  assert.match(await day(), /24일/);
  await swipe(await mid(front), 0, -120); // opens the day
  await tap("fold");
  await tap("unfold");
  await swipe(await mid(front), 0, -140); // throws the photo in
  assert.equal(await count(), 1, "up puts the photo in the template");
  await swipe(await mid(front), 0, -140);
  assert.equal(await count(), 2, "the next photo is already at hand");
  await swipe(await mid(front), 0, 120);
  assert.equal(await page.locator('[data-a="unfold"]').count(), 1);
  // Tapping a place in the template takes that photo out again.
  await page.locator(".spot-btn").first().click();
  assert.equal(await count(), 1);
  await page.locator(".spot-btn").first().click();
  assert.equal(await count(), 0);

  // The graph and the arrows reach a day too.
  const bars = await page.locator(".bars").boundingBox(),
    onDay = (d) =>
      page.touchscreen.tap(bars.x + (bars.width * (d - 0.5)) / 32, bars.y + 30);
  await onDay(20);
  assert.match(await day(), /20일/, "the graph stands for the whole month");
  // A finger drawn along the graph passes every day under it.
  const seen = [];
  await touch("touchStart", [bars.x + (bars.width * 19.5) / 32, bars.y + 30]);
  for (const d of [20.5, 21.5, 22.6, 23.5, 31.5]) {
    await touch("touchMove", [bars.x + (bars.width * d) / 32, bars.y + 30]);
    await page.waitForTimeout(40);
    seen.push(await day());
  }
  assert.equal(new Set(seen).size, 3, "days follow the finger: " + seen);
  await touch("touchMove", [bars.x + (bars.width * 19.5) / 32, bars.y + 30]);
  await touch("touchEnd");
  assert.match(await day(), /20일/);
  await tap("day-step:1");
  assert.match(await day(), /24일/);
  await tap("unfold");
  assert.match(await page.locator(".hours").innerText(), /낮 12시/);
  const hours = await page.locator(".hours").boundingBox();
  await page.touchscreen.tap(
    hours.x + hours.width * (0.02 + (0.96 * 15) / 24),
    hours.y + 20,
  );
  assert.match(await page.locator(".arc.here em").innerText(), /오후 3:00/);
  await tap("fold");

  await tap("view:grid");
  const cell = page.locator(".cell");
  assert.equal(await cell.count(), 6, "one day at a time");
  for (let i = 0; i < 4; i++) await cell.nth(i).click();
  assert.equal(await page.locator(".cell .n").count(), 4);
  // Sideways turns the day here as well.
  await swipe(await mid(cell.nth(1)), 120, 0);
  assert.match(await day(), /20일/);
  await swipe(await mid(cell.first()), -120, 0);
  assert.match(await day(), /24일/);
  assert.equal(await page.locator(".cell .n").count(), 4);
  // Holding a photo shows it large without choosing it.
  await touch("touchStart", await mid(cell.nth(2)));
  await page.waitForSelector(".peek img");
  await touch("touchEnd");
  await tap("unpeek");
  assert.equal(await page.locator(".cell .n").count(), 4);
  // Another month keeps the choice; undated photos are apart and not guessed.
  await tap("day-step:-1");
  await tap("day-step:-1");
  assert.match(await day(), /2일/);
  assert.match(await page.locator(".month").innerText(), /11월/);
  await cell.first().click();
  assert.equal(await count(), 5);
  await tap("day-step:1");
  assert.match(await day(), /날짜 없음/);
  await tap("view:flip");
  await tap("finish");
  await t.ready();
  let p = await t.saved((p) => p.items.length === 5, "picked project");

  /* ---- the page itself ---- */
  const canvas = page.locator('canvas[data-t="stage"]'),
    box = await canvas.boundingBox();
  const ground = p.background;
  await page.touchscreen.tap(
    box.x + box.width * 0.15,
    box.y + box.height * 0.6,
  );
  await t.saved(
    (p) => p.items.length === 5 && p.background !== ground,
    "a tap on the background changes its colour",
  );
  await page.waitForSelector(".tones");
  // Lifting a photo to the bottom takes it out; undo brings it back.
  const lift = [box.x + box.width * 0.28, box.y + box.height * 0.28];
  await touch("touchStart", lift);
  await page.waitForSelector(".bin");
  const bin = await mid(page.locator(".bin"));
  for (let i = 1; i <= 6; i++) {
    await touch(
      "touchMove",
      lift.map((v, c) => v + ((bin[c] - v) * i) / 6),
    );
    await page.waitForTimeout(16);
  }
  await touch("touchEnd");
  await t.saved((p) => p.items.length === 4, "dropped into the bin");
  await tap("undo");
  await t.saved((p) => p.items.length === 5, "undo returns the photo");
  // Card colour, for the whole piece.
  await t.style("theme");
  await tap("tints");
  await page.locator('.kit-row [data-a^="tint:"]').nth(3).click();
  await t.saved((p) => p.tint, "card colour");
  await tap("tints");
  // Another paper comes in its own colour; "photos only" takes the paper away.
  await tap("theme:gelato");
  await t.saved((p) => p.theme === "gelato" && !p.tint, "paper as pictured");
  await tap("frame:0");
  await t.saved((p) => p.items.every((i) => !i.frame), "photos only");
  await tap("theme:classic");
  await t.saved((p) => p.items.every((i) => i.frame), "paper is back");
  // The rows under the piece change it at once, without a sheet.
  await tap("kit:bg");
  await tap("no-ground");
  await t.saved((p) => p.pattern === "none", "no background");
  await tap("paint:#1f2c44");
  await t.saved(
    (p) => p.background === "#1f2c44" && p.pattern !== "none",
    "a colour brings the background back",
  );
  assert.equal(await page.locator("#app .sheet").count(), 0);
  await tap("own-ground");
  await t.saved((p) => p.pattern === "photo", "own photo behind");
  await page.waitForSelector(".sheet .backs");
  await tap("shut");
  await page.waitForSelector(".sheet", { state: "detached" });
  await tap("undo");
  await t.saved((p) => p.background === "#1f2c44", "colour again");
  await tap("kit:sticker");
  await tap("stick:e-croissant");
  await t.saved((p) => p.stickers.at(-1)?.kind === "e-croissant", "sticker");
  await tap("sticker-remove");
  await t.saved((p) => !p.stickers.length, "and removed");
  await tap("make:image");
  await page.waitForSelector(".shots img");
  await tap("shut");
  await page.waitForSelector(".sheet", { state: "detached" });
  // The bar on top of a sheet pulls it down.
  await tap("sheet:photos");
  await page.waitForTimeout(500);
  const [gx, gy] = await mid(page.locator(".grip"));
  await swipe([gx, gy], 0, 170);
  await t.until(
    async () => !(await page.locator("#app .sheet").count()),
    "pulled down to close",
  );

  /* ---- one card ---- */
  await page.touchscreen.tap(
    box.x + box.width * 0.28,
    box.y + box.height * 0.28,
  );
  await page.waitForSelector('[data-a="whole"]');
  const cx = box.x + box.width / 2,
    cy = box.y + box.height * 0.42;
  await touch("touchStart", [cx - 40, cy], [cx + 40, cy]);
  for (let i = 1; i <= 6; i++)
    await touch("touchMove", [cx - 40 - i * 8, cy], [cx + 40 + i * 8, cy]);
  await touch("touchEnd");
  p = await t.saved(
    (p) => p.items.length === 5 && p.items.some((i) => i.crop.zoom > 1.4),
    "pinch zoom",
  );
  const k = p.items.findIndex((i) => i.crop.zoom > 1.4);
  assert.equal(
    p.items.filter((i) => i.crop.zoom > 1).length,
    1,
    "only this photo moves",
  );
  // Keys and buttons do the same as fingers.
  const x0 = p.items[k].crop.x;
  await canvas.focus();
  await page.keyboard.press("ArrowRight");
  await t.saved(
    (p) => p.items.length === 5 && p.items[k].crop.x !== x0,
    "arrow key moves the photo",
  );

  /* ---- filter and frame scope ---- */
  await tap("sheet:look");
  await tap("look:mono");
  p = await t.saved(
    (p) => p.items.length === 5 && p.items[k].filter === "mono",
    "filter",
  );
  assert.equal(p.items.filter((i) => i.filter === "mono").length, 1);
  await tap("apply-all");
  await t.saved(
    (p) => p.items.length === 5 && p.items.every((i) => i.filter === "mono"),
    "filter for all",
  );
  await page.locator('#toast [data-a="undo"]').click();
  await t.saved(
    (p) =>
      p.items.length === 5 &&
      p.items.filter((i) => i.filter === "mono").length === 1,
    "undo from the message",
  );
  if (await page.locator("#app .sheet").count()) await tap("shut");

  /* ---- stickers ---- */
  await tap("sheet:sticker");
  await tap("shelf:basic");
  await tap("sticker-add:cherry");
  await tap("sheet:adjust");
  for (const x of ["scale:1.12", "scale:1.12"])
    await page.locator('[data-a^="scale:"]').last().click();
  await page.locator('[data-a^="turn:"]').last().click();
  await tap("shut");
  p = await t.saved(
    (p) => p.items[k]?.stickers?.[0]?.size > 0.25,
    "sticker adjusted",
  );
  assert.equal(p.items[k].stickers[0].kind, "cherry");
  const png = Buffer.from(
    await page.evaluate(() => {
      const c = document.createElement("canvas");
      c.width = c.height = 200;
      const x = c.getContext("2d");
      x.fillStyle = "#0af";
      x.arc(100, 100, 80, 0, 7);
      x.fill();
      return c.toDataURL("image/png").split(",")[1];
    }),
    "base64",
  );
  await page.keyboard.press("Escape");
  await tap("sheet:sticker");
  await page
    .locator("#sticker-upload")
    .setInputFiles({ name: "me.png", mimeType: "image/png", buffer: png });
  p = await t.saved((p) => p.items[k]?.stickers?.length === 2, "own sticker");
  assert.ok(p.items[k].stickers[1].assetId);
  // Pasting an image works too.
  await page.evaluate((data) => {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0)),
      d = new DataTransfer();
    d.items.add(new File([bytes], "paste.png", { type: "image/png" }));
    document.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: d,
        bubbles: true,
        cancelable: true,
      }),
    );
  }, png.toString("base64"));
  await t.saved((p) => p.items[k]?.stickers?.length === 3, "pasted sticker");
  await tap("sheet:adjust");
  await page.locator('.sheet [data-a="sticker-remove"]').click();
  await t.saved((p) => p.items[k]?.stickers?.length === 2, "sticker removed");

  /* ---- a single picture fits its screen, upright and sideways ---- */
  await tap("whole");
  // Words are stickers too: written, restyled and coloured.
  await tap("words");
  await page.locator('.sheet [data-i="words"]').fill("Ciao");
  await page.locator('[data-a^="words-font:"]').nth(3).click();
  await page.locator('[data-a^="words-style:"]').nth(2).click();
  await tap("shut");
  await t.saved(
    (p) =>
      p.items.length === 5 &&
      p.stickers.some((s) => s.kind === "text" && s.text === "Ciao"),
    "words",
  );
  await tap("make:video");
  await tap("kind:image");
  await page.waitForSelector(".shots img");
  for (const [width, height] of [
    [390, 844],
    [844, 390],
    [320, 568],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(150);
    const [image, row] = await Promise.all([
      page.locator(".shots img").boundingBox(),
      page.locator(".out-row").boundingBox(),
    ]);
    assert.ok(
      (image.y + image.height <= row.y + 1 || image.x + image.width <= row.x) &&
        image.y + image.height <= height &&
        image.width > 60,
      width + JSON.stringify([image, row]),
    );
  }
  await tap("shut");

  /* ---- order, removing, back button ---- */
  await tap("sheet:photos");
  await tap("photo:0");
  const ids = (await t.stored())[0].items.map((i) => i.id);
  await tap("move:1");
  await t.saved(
    (p) => p.items.length === 5 && p.items[1].id === ids[0],
    "moved by button",
  );
  await page.goBack();
  assert.equal(
    await page.locator("#app .sheet").count(),
    0,
    "back closes the sheet first",
  );
  await page.waitForSelector(".edit");
  await tap("style");
  assert.equal(
    await page.evaluate(() => document.activeElement.tagName),
    "H2",
    "focus moves into the sheet",
  );
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#app .sheet").count(), 0);
  assert.equal(
    await page.evaluate(() => document.activeElement.dataset.a),
    "style",
    "focus returns",
  );
  t.clean();
  await t.browser.close();
  console.log("studio: PASS");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
