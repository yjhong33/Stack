/* The iPhone photo path, with a stand-in for the native bridge.
   This checks the app's own screens only. It says nothing about the Swift
   plugin, real photo permissions, iCloud or HEIC. */
const { open, photos, assert, BASE } = require("./helpers.cjs");
(async () => {
  const t = await open({ hasTouch: true, reducedMotion: "reduce" }),
    { page, tap } = t,
    shots = (await photos(page, Array(5).fill(null), [600, 800])).map((f) =>
      f.buffer.toString("base64"),
    );
  // A keyboard as iOS has it: what is in view shrinks, and the page may slide
  // up under the status bar, whatever the page itself asks for.
  await page.addInitScript(() => {
    const vv = new EventTarget();
    Object.assign(vv, { scale: 1, offsetTop: 0, height: innerHeight });
    Object.defineProperty(window, "visualViewport", { value: vv });
    window.keyboard = (height, offsetTop) => {
      Object.assign(vv, { height: innerHeight - height, offsetTop });
      vv.dispatchEvent(new Event("resize"));
      vv.dispatchEvent(new Event("scroll"));
    };
  });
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
    window.felt = [];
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
        {
          name: "Haptics",
          methods: ["impact", "selectionStart", "selectionChanged"].map(
            (name) => ({ name, rtype: "promise" }),
          ),
        },
      ],
      nativePromise: async (plugin, method, options) => {
        if (plugin === "Haptics") return void window.felt.push(method);
        calls.push(method);
        return native[method](options || {});
      },
    };
  }, shots);
  // The story taps as each of its five photos lands.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(BASE);
  const taps = (kind) =>
    page.evaluate((k) => window.felt.filter((v) => v === k).length, kind);
  await t.until(async () => (await taps("impact")) === 5, "a tap per photo");
  await page.emulateMedia({ reducedMotion: "reduce" });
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
  await page.waitForSelector(".cell");
  await tap("view:flip");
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
  // Swiping to another day ticks once for each day passed.
  const swipe = async (dx) => {
      const b = await page.locator(".flip").boundingBox(),
        x = b.x + b.width / 2,
        y = b.y + b.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y, { steps: 8 });
      await page.mouse.up();
      await page.waitForTimeout(700);
    },
    ticks = await taps("selectionChanged"),
    day = await page.locator(".day h2").innerText();
  await swipe(90);
  assert.notEqual(await page.locator(".day h2").innerText(), day);
  assert.equal(await taps("selectionChanged"), ticks + 1, "a tick per day");
  await swipe(-90);
  assert.equal(await page.locator(".day h2").innerText(), day);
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

  // Writing under a photo: heading, field and fonts all stay in view above the
  // keyboard, whether or not iOS slides the page, and all of it comes back.
  await tap("sheet:photos");
  await tap("card:0");
  await tap("sheet:text");
  const inView = () =>
    page.evaluate(() => {
      const { offsetTop: from, height } = visualViewport,
        box = (q) => document.querySelector(q).getBoundingClientRect();
      return {
        head: Math.round(box(".sheet h2").top - from),
        field: Math.round(box('[data-i="caption"]').top - from),
        fonts: Math.round(from + height - box(".sheet .fonts").bottom),
      };
    });
  await page.waitForTimeout(600);
  const early = await page.evaluate(
    () =>
      innerHeight -
      document.querySelector(".sheet .fonts").getBoundingClientRect().bottom,
  );
  assert.ok(early > 300, "room is made before the keyboard comes: " + early);
  const seen = [];
  for (const slid of [0, 361, 120]) {
    await page.evaluate((v) => window.keyboard(361, v), slid);
    await page.waitForTimeout(650);
    const v = await inView();
    seen.push(v);
    assert.ok(v.head > 60 && v.field > v.head, "in view: " + JSON.stringify(v));
    assert.ok(v.fonts >= 0 && v.fonts < 60, "no gap: " + JSON.stringify(v));
  }
  assert.deepEqual(seen[1], seen[0]);
  await page.screenshot({ path: "review/native-typing.png" });
  await page.keyboard.press("Enter");
  await page.evaluate(() => window.keyboard(0, 0));
  await page.waitForTimeout(1000);
  assert.deepEqual(
    await page.evaluate(() => {
      const r = document.querySelector("#app").getBoundingClientRect();
      return [r.top, r.bottom - innerHeight];
    }),
    [0, 0],
  );

  if (await page.locator('[data-a="whole"]:visible').count())
    await tap("whole");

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
