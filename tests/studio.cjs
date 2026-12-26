/* Choosing by date, card editing by finger, buttons and keys, and stickers. */
const { open, photos, assert } = require("./helpers.cjs");
(async () => {
  const t = await open({ hasTouch: true, reducedMotion: "reduce" }),
    { page, tap } = t;
  await t.begin();
  await t.add(
    await photos(page, [
      ...Array.from({ length: 6 }, (_, i) => `2026:12:24 1${i}:00:00`),
      "2026:12:20 09:00:00",
      "2026:11:02 09:00:00",
      null,
    ]),
  );
  await t.saved((p) => p.items.length === 9, "imported");
  await tap("back");

  /* ---- by date ---- */
  await tap("new");
  await tap("by-date");
  assert.match(await page.locator(".day h2").innerText(), /12월 24일/);
  const cell = page.locator(".cell");
  assert.equal(await cell.count(), 6);
  await cell.nth(2).click();
  await cell.nth(0).click();
  assert.equal(await page.locator(".cell .n").count(), 2);
  assert.equal(
    await cell.nth(2).locator(".n").innerText(),
    "1",
    "badge shows the order",
  );
  // Sweeping down picks a run of photos.
  const cdp = await t.context.newCDPSession(page),
    touch = (type, ...pts) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: pts.map(([x, y], id) => ({ x, y, id })),
      }),
    mid = async (l) => {
      const b = await l.boundingBox();
      return [b.x + b.width / 2, b.y + b.height / 2];
    };
  const path = [];
  for (const n of [1, 4, 5]) path.push(await mid(cell.nth(n)));
  await touch("touchStart", path[0]);
  for (let k = 1; k < path.length; k++)
    for (let i = 1; i <= 6; i++)
      await touch(
        "touchMove",
        path[k].map((v, c) => path[k - 1][c] + ((v - path[k - 1][c]) * i) / 6),
      );
  await touch("touchEnd");
  await t.until(
    async () => (await page.locator(".cell .n").count()) === 5,
    "sweep selection",
  );
  // Holding a photo shows it large without choosing it.
  await touch("touchStart", await mid(cell.nth(3)));
  await page.waitForSelector(".peek img");
  await touch("touchEnd");
  await tap("unpeek");
  assert.equal(await page.locator(".cell .n").count(), 5);
  // Change the order without dragging.
  await tap("tray-pick:1");
  await tap("tray:-1");
  assert.equal(await cell.nth(0).locator(".n").innerText(), "1");
  await tap("tray-pick:0");
  // Another month keeps the choice; undated photos are apart and not guessed.
  await tap("month-step:-1");
  assert.match(await page.locator(".day h2").innerText(), /11월 2일/);
  await page.locator(".bars button").last().click();
  assert.match(await page.locator(".day h2").innerText(), /날짜 없음/);
  await tap("view:flip");
  await tap("view:grid");
  assert.match(await page.locator('[data-a="finish"]').innerText(), /5장/);
  await tap("finish");
  await t.ready();
  let p = await t.saved((p) => p.items.length === 5, "picked project");

  /* ---- one card ---- */
  const canvas = page.locator('canvas[data-t="stage"]'),
    box = await canvas.boundingBox();
  await page.touchscreen.tap(
    box.x + box.width * 0.28,
    box.y + box.height * 0.2,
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
  if (await page.locator(".sheet").count()) await tap("shut");

  /* ---- stickers ---- */
  await tap("sheet:sticker");
  await tap("sticker-add:cherry");
  await tap("sheet:adjust");
  for (const x of ["scale:1.12", "scale:1.12"])
    await page.locator('[data-a^="scale:"]').last().click();
  await page.locator('[data-a^="turn:"]').last().click();
  await page.locator('[data-a^="nudge:"]').first().click();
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
  await tap("sticker-remove");
  await t.saved((p) => p.items[k]?.stickers?.length === 2, "sticker removed");

  /* ---- a single picture fits its screen, upright and sideways ---- */
  await tap("whole");
  await tap("make:image");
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
    assert.ok(image.y + image.height <= row.y + 1 && image.width > 60, width);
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
    await page.locator(".sheet").count(),
    0,
    "back closes the sheet first",
  );
  await page.waitForSelector(".edit");
  await tap("sheet:theme");
  assert.equal(
    await page.evaluate(() => document.activeElement.tagName),
    "H2",
    "focus moves into the sheet",
  );
  await page.keyboard.press("Escape");
  assert.equal(await page.locator(".sheet").count(), 0);
  assert.equal(
    await page.evaluate(() => document.activeElement.dataset.a),
    "sheet:theme",
    "focus returns",
  );
  t.clean();
  await t.browser.close();
  console.log("studio: PASS");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
