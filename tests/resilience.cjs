const { chromium } = require("playwright");
const fs = require("fs");
(async () => {
  const b = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined),
    args: ["--no-sandbox"],
  });
  const p = await b.newPage({
    viewport: { width: 375, height: 812 },
    acceptDownloads: true,
  });
  let errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const click = async (a) => {
    await p.locator(`[data-a="${a}"]`).last().click();
    await p.waitForTimeout(100);
  };
  const ready = () => p.waitForSelector("#preview[data-ready=true]");
  const count = () =>
    p.evaluate(
      () =>
        new Promise((res, rej) => {
          const q = indexedDB.open("stack-app");
          q.onsuccess = () => {
            const d = q.result;
            const r = d.transaction("projects").objectStore("projects").count();
            r.onsuccess = () => {
              res(r.result);
              d.close();
            };
            r.onerror = () => rej(r.error);
          };
        }),
    );
  await p.goto("http://127.0.0.1:3001/#home");
  await ready();
  await p.evaluate(() => {
    const proto = IDBObjectStore.prototype;
    const put = proto.put;
    window.restorePut = () => (proto.put = put);
    proto.put = function (...args) {
      if (this.name === "assets")
        throw new DOMException(
          "storage quota simulation",
          "QuotaExceededError",
        );
      return put.apply(this, args);
    };
  });
  await click("sample");
  await p.waitForSelector("dialog[open]");
  if ((await count()) !== 0)
    throw Error("atomic save failed: project retained");
  await p.locator("#dialog-ok").click();
  await p.evaluate(() => window.restorePut());
  await click("sample");
  await p.waitForURL("**/#photos");
  await click("go:editor");
  await ready();
  if ((await count()) !== 1) throw Error("retry failed");
  await click("go:export");
  await p.waitForFunction(
    () => !document.querySelector("#export-video").disabled,
  );
  await click("export-video");
  const cancel = p.locator('[data-a="cancel-busy"]');
  if (await cancel.count()) {
    await cancel.click();
    await p.waitForSelector("#export-video");
  } else throw Error("missing cancel state");
  await click("go:editor");
  await ready();
  await click("go:home");
  await click("go:settings");
  await p.locator("#restore").setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from(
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
    ),
  });
  await p.waitForSelector("dialog[open]");
  if ((await count()) !== 1) throw Error("bad restore modified projects");
  await p.locator("#dialog-ok").click();
  await click("go:home");
  await click("go:library");
  await p.waitForSelector(".library-item");
  await p.locator('[data-a^="rename:"]').click();
  await p.locator("#dialog-input").fill("주말의 기록");
  await p.locator("#dialog-ok").click();
  await p.waitForFunction(
    () =>
      document.querySelector(".library-meta h3")?.textContent === "주말의 기록",
  );
  await p.locator('[data-a^="delete:"]').click();
  await p.locator("#dialog-ok").click();
  await p.waitForFunction(() => !document.querySelector(".library-item"));
  if ((await count()) !== 0) throw Error("delete failed");
  await click("go:home");
  await ready();
  await click("sample");
  await p.waitForURL("**/#photos");
  await click("go:editor");
  await ready();
  await click("go:photos");
  await click("go:crop");
  const canvas = p.locator("#crop-canvas");
  await p.waitForTimeout(150);
  const bounds = await canvas.boundingBox();
  const cdp = await p.context().newCDPSession(p);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [
      { x: bounds.x + 80, y: bounds.y + 100, id: 0 },
      { x: bounds.x + 180, y: bounds.y + 100, id: 1 },
    ],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [
      { x: bounds.x + 80, y: bounds.y + 100, id: 0 },
      { x: bounds.x + 230, y: bounds.y + 100, id: 1 },
    ],
  });
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await click("apply-crop");
  await ready();
  await click("go:caption");
  await p.addStyleTag({
    content:
      "html{font-size:200%}button,textarea,select{font-size:1rem!important}",
  });
  if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth))
    throw Error("large text overflows");
  fs.writeFileSync(
    "review/resilience-results.json",
    JSON.stringify(
      {
        errors,
        atomicStorageRollback: true,
        retry: true,
        cancelExport: true,
        invalidBackupRollback: true,
        renameAndDelete: true,
        largeTextNoHorizontalOverflow: true,
      },
      null,
      2,
    ),
  );
  console.log(
    JSON.stringify({
      errors,
      atomicStorageRollback: "PASS",
      retry: "PASS",
      cancelExport: "PASS",
      invalidBackupRollback: "PASS",
      renameAndDelete: "PASS",
      largeTextNoHorizontalOverflow: "PASS",
    }),
  );
  await b.close();
  if (errors.length) process.exit(1);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
