const { chromium } = require("playwright");
const fs = require("fs");
const { execFileSync } = require("child_process");
(async () => {
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    args: ["--no-sandbox"],
  });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    acceptDownloads: true,
  });
  const page = await context.newPage(),
    errors = [],
    outbound = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => {
    if (
      !r.url().startsWith("http://127.0.0.1:3001") &&
      !r.url().startsWith("blob:") &&
      !r.url().startsWith("data:")
    )
      outbound.push(r.url());
  });
  const click = async (a) => {
    await page.locator(`[data-a="${a}"]`).last().click();
    await page.waitForTimeout(100);
  };
  const ready = () =>
    page.waitForSelector('#preview[data-ready="true"]', { timeout: 20000 });
  await page.goto("http://127.0.0.1:3001");
  await ready();
  await page.screenshot({ path: "review/stack-app-onboarding.png" });
  await click("intro-done");
  await ready();
  await page.screenshot({ path: "review/stack-app-home-empty.png" });
  await click("sample");
  await ready();
  await click("go:editor");
  await ready();
  await click("motion:stack");
  await ready();
  await click("undo");
  await ready();
  await click("redo");
  await ready();
  await click("go:photos");
  await ready();
  await click("go:crop");
  await page.waitForSelector("#crop-canvas");
  await page.locator("#crop-canvas").focus();
  await page.keyboard.press("+");
  await page.keyboard.press("+");
  await page.keyboard.press("ArrowRight");
  await page.screenshot({ path: "review/stack-app-crop.png" });
  await click("apply-crop");
  await ready();
  await click("go:caption");
  await page.locator("#caption-input").fill("우리의 느긋한 오후");
  await click("caption-scope:all");
  await click("apply-caption");
  await ready();
  await click("go:editor");
  await click("go:themes");
  await click("theme:travel");
  await click("go:editor");
  await ready();
  await click("go:decoration");
  await click("sticker-add:heart");
  await click("go:editor");
  await ready();
  await click("ratio");
  await page.locator('[data-choice="4:5"]').click();
  await ready();
  await click("speed");
  await page.locator('[data-choice="1.5"]').click();
  await ready();
  await page.screenshot({ path: "review/stack-app-editor.png" });
  await click("export-image");
  await page.waitForSelector('[data-a="download"]', { timeout: 30000 });
  const pd = page.waitForEvent("download");
  await click("download");
  await (await pd).saveAs("review/stack-app.png");
  await click("go:editor");
  await ready();
  await click("go:export");
  await page.locator("#quality").selectOption("720");
  await page.waitForFunction(
    () => !document.querySelector("#export-video")?.disabled,
  );
  const format = await page.locator("#video-format").textContent();
  await page.screenshot({ path: "review/stack-app-export.png" });
  await click("export-video");
  await page.waitForSelector('[data-a="download"]', { timeout: 90000 });
  const vd = page.waitForEvent("download");
  await click("download");
  const downloaded = await vd;
  const videoPath = "review/stack-app." + (format === "MP4" ? "mp4" : "webm");
  await downloaded.saveAs(videoPath);
  await page.screenshot({ path: "review/stack-app-result.png" });
  execFileSync("ffmpeg", ["-v", "error", "-i", videoPath, "-f", "null", "-"]);
  const videoInfo = JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-count_frames",
      "-show_entries",
      "stream=codec_name,width,height,r_frame_rate,nb_read_frames",
      "-show_entries",
      "format=duration,size",
      "-of",
      "json",
      videoPath,
    ]),
  );
  await click("go:home");
  await click("go:library");
  await page.waitForSelector(".library-item");
  await page.screenshot({ path: "review/stack-app-library.png" });
  const projectCount = await page.locator(".library-item").count();
  if (projectCount !== 1)
    throw Error("unexpected project count " + projectCount);
  await page.reload();
  await page.waitForSelector(".library-item");
  await page.locator(".library-item-button").first().click();
  await ready();
  await click("go:caption");
  if (
    (await page.locator("#caption-input").inputValue()) !== "우리의 느긋한 오후"
  )
    throw Error("caption lost on reload");
  await click("go:photos");
  await click("go:editor");
  await click("go:home");
  await click("go:settings");
  const bd = page.waitForEvent("download");
  await click("backup");
  await (await bd).saveAs("review/stack-backup.json");
  await page.locator("#restore").setInputFiles("review/stack-backup.json");
  await page.waitForSelector(".library-item");
  if ((await page.locator(".library-item").count()) !== 2)
    throw Error("restore did not create an independent copy");
  await click("go:home");
  await click("new");
  await page.locator("#upload").setInputFiles("review/stack-app.png");
  await page.waitForSelector(".photo-choice.chosen");
  await click("create");
  await ready();
  await click("frame");
  await click("go:editor");
  await ready();
  await click("go:home");
  await click("go:library");
  await page.waitForFunction(
    () => document.querySelectorAll(".library-item").length === 3,
  );
  await page.locator(".library-item-button").first().click();
  await ready();
  const layouts = [];
  for (const [w, h] of [
    [320, 640],
    [375, 812],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width: w, height: h });
    for (const route of [
      "editor",
      "photos",
      "themes",
      "caption",
      "decoration",
      "export",
      "home",
      "library",
      "settings",
      "privacy",
    ]) {
      await page.goto("http://127.0.0.1:3001/#" + route);
      await page.waitForTimeout(60);
      const metric = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        route: location.hash,
        buttons: [...document.querySelectorAll(".bottom button")].map((e) => {
          const r = e.getBoundingClientRect();
          return {
            action: e.dataset.a,
            bottom: r.bottom,
            height: r.height,
            width: r.width,
          };
        }),
      }));
      layouts.push({ w, h, screen: route, ...metric });
    }
    await page.goto("http://127.0.0.1:3001/#editor");
    await ready();
    await page.screenshot({ path: `review/stack-app-${w}.png` });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await click("play");
  if (
    !(await page
      .locator("#toast")
      .textContent()
      .then((t) => t.includes("모션")))
  )
    throw Error("reduced motion not respected");
  await page.goto("http://127.0.0.1:3001/#home");
  await ready();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(600);
  await context.setOffline(true);
  await page.reload();
  await ready();
  if (!(await page.locator('[data-a="new"]').count()))
    throw Error("offline shell missing");
  await context.setOffline(false);
  fs.writeFileSync(
    "review/app-results.json",
    JSON.stringify(
      {
        errors,
        outbound,
        format,
        videoInfo,
        projectCount,
        layouts,
        offline: true,
        backupRestore: true,
        photoImport: true,
        reducedMotion: true,
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({
      errors,
      outbound,
      format,
      videoInfo,
      layoutProblems: layouts.filter((x) => x.overflow),
      offline: "PASS",
      backupRestore: "PASS",
      photoImport: "PASS",
    }),
  );
  await browser.close();
  if (errors.length || outbound.length || layouts.some((x) => x.overflow))
    process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
