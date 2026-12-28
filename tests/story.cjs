/* The opening story, the first-use tips and how motion behaves. */
const { open, photos, assert } = require("./helpers.cjs");
(async () => {
  const t = await open({ hasTouch: true }),
    { page, tap } = t;
  const url = process.env.STACK_URL || "http://127.0.0.1:3001/";
  // The first screen comes quickly even when nothing on the page is moving.
  for (let i = 0; i < 4; i++) {
    const c = await t.browser.newContext({ reducedMotion: "reduce" }),
      p = await c.newPage(),
      t0 = Date.now();
    await p.goto(url, { waitUntil: "commit" });
    await p.waitForSelector('[data-a="start"]', { timeout: 3000 });
    assert.ok(Date.now() - t0 < 3000, "opens at once");
    await c.close();
  }
  await page.goto(url);
  const look = () =>
      page.evaluate(() => {
        const c = document.querySelector('canvas[data-t="reel"]'),
          s = document.createElement("canvas");
        s.width = s.height = 24;
        const x = s.getContext("2d");
        x.drawImage(c, 0, 0, 24, 24);
        return x.getImageData(0, 0, 24, 24).data.join();
      }),
    line = () => page.locator(".intro .sr[aria-live]").innerText();
  // It plays by itself, can be turned by hand, and ends on the start button.
  await page.waitForSelector(".story");
  const one = await look();
  await page.waitForTimeout(500);
  assert.notEqual(await look(), one, "the story moves");
  await tap("story:1");
  await t.until(
    async () => /템플릿을 고르고/.test(await line()),
    "second scene",
  );
  await tap("story:1");
  await t.until(async () => /날짜/.test(await line()), "third scene");
  await tap("story:-1");
  await t.until(
    async () => /템플릿을 고르고/.test(await line()),
    "back one scene",
  );
  for (let i = 0; i < 4; i++) {
    if (await page.locator('[data-a="start"]').count()) break;
    await tap("story:1");
    await page.waitForTimeout(60);
  }
  await tap("start");

  // Tips come one at a time, beside what they describe, and only once.
  await page.waitForSelector(".tour");
  await tap("tour-next");
  assert.equal(await page.locator(".tour").count(), 0);

  // The guide opens from home and runs from start to end without a jump.
  await tap("help");
  await page.waitForSelector(".page.help");
  const frame = () =>
    page.evaluate(() => {
      const c = document.querySelector('canvas[data-t="lesson"]'),
        s = document.createElement("canvas");
      s.width = 24;
      s.height = 24;
      const x = s.getContext("2d");
      x.drawImage(c, 0, 0, 24, 24);
      return [...x.getImageData(0, 0, 24, 24).data];
    });
  for (let i = 0; i < 4; i++) {
    await page.waitForSelector('[data-a="lesson-again"]', { timeout: 9000 });
    if (i === 3) break;
    const rest = await frame();
    await tap("lesson:1");
    await page.waitForTimeout(20);
    const next = await frame(),
      gap = rest.reduce((v, n, k) => v + Math.abs(n - next[k]), 0) / 2304;
    assert.ok(gap < 14, `guide jumps after page ${i + 1}: ${gap}`);
  }
  await tap("lesson:-1");
  await tap("help-close");
  await page.waitForSelector(".page.home");
  await t.bring(
    await photos(page, [
      ...Array.from({ length: 6 }, (_, i) => `2026:12:24 1${i}:00:00`),
      "2026:12:20 11:00:00",
    ]),
  );
  await page.waitForSelector(".tour");
  for (let i = 0; i < 3; i++) await tap("tour-next");
  assert.equal(await page.locator(".tour").count(), 0);

  // A chosen photo travels from its card into the template.
  // Chosen from the pages of single days.
  await tap("view:flip");
  await tap("unfold");
  await page.waitForTimeout(500);
  await page.locator(".arc[data-p]").click();
  const places = [];
  for (let i = 0; i < 6; i++) {
    const b = await page
      .locator(".flying")
      .boundingBox({ timeout: 60 })
      .catch(() => null);
    if (b) places.push(Math.round(b.y));
    await page.waitForTimeout(30);
  }
  assert.ok(new Set(places).size > 1, "the photo flies: " + places);
  await page.waitForSelector(".flying", { state: "detached" });
  await tap("finish");
  await t.ready();
  await page.waitForSelector(".tour");
  await tap("tour-skip");

  // Enlarging a photo passes through many sizes instead of jumping.
  await page.waitForTimeout(500);
  const frames = await page.evaluate(async () => {
    const c = document.querySelector('canvas[data-t="stage"]'),
      s = document.createElement("canvas");
    s.width = 30;
    s.height = 50;
    const x = s.getContext("2d", { willReadFrequently: true }),
      seen = new Set();
    c.focus();
    c.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
    );
    const end = performance.now() + 450;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      x.drawImage(c, 0, 0, 30, 50);
      seen.add(x.getImageData(0, 0, 30, 50).data.join());
    }
    return seen.size;
  });
  assert.ok(frames >= 6, "steps while enlarging: " + frames);
  // Later launches play only the first scene, then open the templates.
  await page.goto(url + "#home");
  await page.reload();
  await page.waitForSelector('[data-a="enter"]');
  assert.equal(await page.locator(".story").count(), 0);
  await page.waitForSelector(".home", { timeout: 6000 });
  // The slogan and today's date; the date follows when the day changes.
  assert.match(
    await page.locator(".slogan").innerText(),
    /오늘의 순간을 한 장에\s+\d+월 \d+일 [일월화수목금토]요일 · 오늘/,
  );
  assert.equal(
    await page.evaluate(() => {
      const day = document.querySelector("[data-today]"),
        was = day.textContent;
      day.textContent = "어제";
      document.dispatchEvent(new Event("visibilitychange"));
      return day.textContent === was;
    }),
    true,
  );
  await page.reload();
  await tap("enter");
  await page.waitForSelector(".home", { timeout: 1500 });
  t.clean();
  await t.browser.close();
  console.log("story: PASS", JSON.stringify({ zoomSteps: frames }));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
