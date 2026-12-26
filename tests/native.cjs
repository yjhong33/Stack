/* The iPhone photo path, with a stand-in for the native bridge.
   This checks the app's own screens only. It says nothing about the Swift
   plugin, real photo permissions, iCloud or HEIC. */
const { open, photos, assert } = require("./helpers.cjs");
(async () => {
  const t = await open({ hasTouch: true, reducedMotion: "reduce" }),
    { page, tap } = t,
    shots = (await photos(page, Array(5).fill(null), [600, 800])).map((f) =>
      f.buffer.toString("base64"),
    );
  await page.addInitScript((data) => {
    const calls = (window.calls = []),
      months = {
        "2026-12": [
          ["a", "2026-12-24", "09:10"],
          ["b", "2026-12-24", "18:30"],
          ["c", "2026-12-20", "11:00"],
        ],
        "2026-10": [["d", "2026-10-03", "08:00"]],
        "": [],
      },
      native = {
        photoStatus: () => ({ status: window.access || "prompt" }),
        requestPhotos: () => ({
          status: (window.access = window.answer || "granted"),
        }),
        listAlbums: () => ({
          albums: [{ id: "trip/L0/040", title: "여행", count: 1, cover: "d" }],
        }),
        listPhotos: ({ month, album }) => {
          const m = month || "2026-12";
          if (album === "gone") return { photos: [], missing: true };
          if (album)
            return {
              photos: (m === "2026-10" ? months[m] : []).map(
                ([id, date, time]) => ({ id, date, time }),
              ),
              older: m > "2026-10" ? "2026-10" : "",
              newer: "",
            };
          return {
            month: m,
            photos: (months[m] || []).map(([id, date, time]) => ({
              id,
              date,
              time,
            })),
            older: m > "2026-10" ? "2026-10" : "",
            newer: m < "2026-12" ? "2026-12" : "",
          };
        },
        photoThumbnail: ({ id }) => ({ data: data["abcde".indexOf(id)] }),
        loadPhoto: async ({ id }) => {
          await new Promise((r) => setTimeout(r, 60));
          if (window.broken === id)
            throw Error("iCloud에서 사진을 내려받지 못했어요.");
          return {
            data: data["abcde".indexOf(id)],
            type: "image/jpeg",
            name: id + ".jpg",
            width: 600,
            height: 800,
            date: "2026-12-24",
            time: "09:10",
          };
        },
        openSettings: () => ({}),
        managePhotos: () => ({}),
      };
    window.webkit = { messageHandlers: { bridge: { postMessage() {} } } };
    window.Capacitor = {
      PluginHeaders: [
        {
          name: "StackAssets",
          methods: Object.keys(native).map((name) => ({
            name,
            rtype: "promise",
          })),
        },
      ],
      nativePromise: async (_, method, options) => {
        calls.push(method);
        return native[method](options || {});
      },
    };
  }, shots);
  await t.begin();
  const calls = () => page.evaluate(() => window.calls);
  assert.ok(
    !(await calls()).some((c) => c !== "photoStatus"),
    "nothing is asked or read before choosing",
  );

  // Refused: explained, with a way on.
  await page.evaluate(() => (window.answer = "denied"));
  await tap("use:0");
  assert.ok(!(await calls()).includes("requestPhotos"));
  await tap("by-date");
  await page.waitForSelector('[data-a="open-settings"]');
  assert.ok(!(await calls()).includes("listPhotos"));
  await page.screenshot({ path: "review/native-denied.png" });

  // Allowed later in settings.
  await page.evaluate(() => {
    window.access = "granted";
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.waitForSelector(".arc");
  // Another album: it opens at its nearest month, and everything comes back.
  assert.match(await page.locator(".album-btn").innerText(), /모든 사진/);
  await tap("albums");
  await page.waitForSelector('[data-a^="album:trip"]');
  await page.screenshot({ path: "review/native-albums.png" });
  await page.locator('[data-a^="album:trip"]').click();
  await t.until(
    async () => /10월 3일/.test(await page.locator(".day h2").innerText()),
    "the album's own month",
  );
  assert.match(await page.locator(".album-btn").innerText(), /여행/);
  await tap("albums");
  await tap("album:");
  await page.locator('[data-i="month"]').fill("2026-12");
  await t.until(
    async () => /24일/.test(await page.locator(".day h2").innerText()),
    "all photos again",
  );
  await tap("view:grid");
  assert.match(await page.locator(".day h2").last().innerText(), /24일/);
  await page.waitForFunction(() =>
    [...document.querySelectorAll(".cell img")].every((i) => i.naturalWidth),
  );
  await page.locator(".cell").nth(1).click();
  await page.locator('[data-i="month"]').fill("2026-11");
  // November is empty and points to the nearest month with photos.
  await page.waitForSelector('[data-a="month:2026-10"]');
  await page.screenshot({ path: "review/native-empty.png" });
  await tap("month:2026-10");
  assert.match(await page.locator(".day h2").innerText(), /3일/);
  await page.locator(".cell").first().click();
  assert.ok(
    !(await calls()).includes("loadPhoto"),
    "originals are read only at the end",
  );

  // One original fails: the choice is kept and the rest can be used.
  await page.evaluate(() => (window.broken = "d"));
  await tap("finish");
  await page.waitForSelector("dialog[open]");
  await page.locator("#dialog-cancel").click();
  assert.match(await page.locator(".count b").innerText(), /^2$/);
  await page.evaluate(() => (window.broken = ""));
  await tap("finish");
  await t.ready();
  const p = await t.saved((p) => p.items.length === 2, "native project");
  assert.equal(p.title, "12월 24일");
  assert.equal((await calls()).filter((c) => c === "loadPhoto").length, 4);

  // Limited access says so and offers to change it.
  await page.evaluate(() => (window.access = "limited"));
  await tap("sheet:photos");
  await tap("add-photos");
  await page.waitForSelector('[data-a="manage"]');
  await page.screenshot({ path: "review/native-limited.png" });
  t.clean();
  await t.browser.close();
  console.log("native path (stand-in bridge): PASS");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
