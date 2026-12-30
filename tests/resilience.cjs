/* Failures, cancelling, destructive actions, large text and older data. */
const { open, photos, assert } = require("./helpers.cjs");
(async () => {
  const t = await open(),
    { page, tap } = t;
  await t.begin();
  // Storage full: nothing half-saved, the piece stays open, and retry works.
  await page.evaluate(() => {
    const proto = IDBObjectStore.prototype,
      put = proto.put;
    window.restorePut = () => (proto.put = put);
    proto.put = function (...a) {
      if (this.name === "assets")
        throw new DOMException("full", "QuotaExceededError");
      return put.apply(this, a);
    };
  });
  await t.add(await photos(page, [null, null, null]));
  await page.waitForSelector('[data-a="retry-save"]');
  assert.equal((await t.stored()).length, 0);
  await page.evaluate(() => window.restorePut());
  await tap("retry-save");
  await t.saved((p) => p.items.length === 3, "saved after retry");
  await t.until(
    async () => !(await page.locator('[data-a="retry-save"]').count()),
    "notice cleared",
  );

  // Cancel while a video is being made.
  await tap("make:video");
  await tap("cancel");
  await page.waitForSelector('[data-a="make:video"]');
  await t.until(
    async () => !(await page.locator("#app .sheet").count()),
    "cancelled",
  );

  // A bad photo is named; the good one is kept.
  await tap("sheet:photos");
  await tap("add-photos");
  await page.locator("#upload").setInputFiles([
    {
      name: "broken.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("not a picture"),
    },
    (await photos(page, [null]))[0],
  ]);
  await page.waitForSelector("dialog[open]");
  assert.match(
    await page.locator("#dialog-content").innerText(),
    /broken\.jpg/,
  );
  await page.locator("#dialog-ok").click();
  await t.until(
    async () => (await page.locator(".count b").innerText()) !== "3",
    "the good photo goes in",
  );
  await tap("finish");
  await t.saved((p) => p.items.length === 4, "photo added");
  if (await page.locator("#app .sheet").count()) await tap("shut");

  // Bad backups change nothing.
  await tap("back");
  await tap("go:settings");
  const before = JSON.stringify(await t.stored());
  for (const body of [
    "{",
    JSON.stringify({
      format: "stack-backup",
      version: 1,
      assets: [],
      projects: [
        {
          schema: 1,
          items: [{ assetId: "missing" }],
          motion: "scatter",
          theme: "classic",
          ratio: "9:16",
          speed: 1,
        },
      ],
    }),
  ]) {
    await page.locator("#restore").setInputFiles({
      name: "bad.json",
      mimeType: "application/json",
      buffer: Buffer.from(body),
    });
    await page.waitForSelector("dialog[open]");
    await page.locator("#dialog-ok").click();
    assert.equal(JSON.stringify(await t.stored()), before);
  }

  // A piece from before the redesign opens, keeps its old look, and can switch.
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const r = indexedDB.open("stack-app");
        r.onsuccess = () => {
          const store = r.result
              .transaction("projects", "readwrite")
              .objectStore("projects"),
            q = store.getAll();
          q.onsuccess = () => {
            const p = q.result[0];
            delete p.look;
            delete p.thumbnail;
            Object.assign(p, {
              id: "older",
              title: "예전 작업",
              theme: "classic",
              caption: "모두 같은 문구",
              filter: 1,
              updatedAt: Date.now() + 1000,
            });
            store.put(p).onsuccess = () => {
              r.result.close();
              resolve();
            };
          };
        };
      }),
  );
  await tap("go:home");
  await tap("go:library");
  await page.locator('.works [data-a="open:older"]').click();
  await t.ready();
  const old = await t.picture();
  await t.style("theme");
  await tap("new-look");
  assert.notEqual(await t.picture(), old);
  await tap("undo");
  assert.equal(await t.picture(), old, "the old look returns with undo");
  // Editing one caption keeps the shared one on the other photos.
  await tap("sheet:photos");
  await tap("card:0");
  await tap("sheet:text");
  await page.locator('[data-i="caption"]').fill("하나만");
  await tap("shut");
  const older = await t.saved(
    (p) => p.id === "older" && p.items[0].caption === "하나만",
    "older caption",
  );
  assert.ok(older.items.slice(1).every((i) => i.caption === "모두 같은 문구"));
  await tap("whole");
  await tap("back");

  // Rename and delete.
  await tap("go:library");
  await tap("menu:older");
  await tap("rename:older");
  await page.locator("#dialog-input").fill("주말의 기록");
  await page.locator("#dialog-ok").click();
  await t.saved((p) => p.title === "주말의 기록", "renamed");
  await tap("menu:older");
  await tap("delete:older");
  await page.locator("#dialog-cancel").click();
  assert.equal((await t.stored()).length, 2);
  await tap("menu:older");
  await tap("delete:older");
  await page.locator("#dialog-ok").click();
  await t.until(async () => (await t.stored()).length === 1, "deleted");
  await page.locator('.works [data-a^="open:"]').first().click();
  await t.ready();

  // Doubled text on a small phone: controls stay on screen and usable.
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addStyleTag({ content: "html{font-size:200%}" });
  await page.waitForTimeout(300);
  const crowded = [];
  for (const sheet of [
    "",
    "photos",
    "layout",
    "ratio",
    "theme",
    "look",
    "sticker",
    "bg",
  ]) {
    if (["layout", "ratio", "theme", "look"].includes(sheet))
      await t.style(sheet);
    else if (sheet) await tap("sheet:" + sheet);
    await page.waitForTimeout(380);
    const bad = await page.evaluate(() =>
      document.documentElement.scrollWidth > innerWidth
        ? ["page scrolls sideways"]
        : [...document.querySelectorAll("#app button:not(.dim)")]
            .filter(
              (b) =>
                !b.closest(
                  "[inert],.kit-row,.thumbs,.swatches,.strip,.reel,.shelf,.fonts,.chips,.papers",
                ),
            )
            .filter((b) => {
              const r = b.getBoundingClientRect();
              return (
                r.width &&
                (r.left < -1 ||
                  r.right > innerWidth + 1 ||
                  r.bottom > innerHeight + 1)
              );
            })
            .map((b) => b.dataset.a),
    );
    await page.screenshot({ path: `review/large-text-${sheet || "edit"}.png` });
    if (bad.length) crowded.push([sheet || "editor", bad]);
    if (sheet && !["theme", "look"].includes(sheet)) await tap("shut");
    await page.waitForSelector(".sheet.low", { state: "detached" });
  }
  assert.deepEqual(crowded, [], "large text");
  assert.deepEqual(t.problems, []);
  await t.browser.close();
  console.log("resilience: PASS");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
