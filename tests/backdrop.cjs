/* A photo behind the prints, and the built-in examples, survive a backup. */
const assert = require("node:assert/strict");
const { open, photos } = require("./helpers.cjs");
(async () => {
  const t = await open({
      hasTouch: true,
      viewport: { width: 393, height: 852 },
    }),
    { page, tap } = t;
  await t.begin();
  await t.template("tall");
  await tap("use:5");
  await tap("sample");
  await page.waitForTimeout(1500);
  await tap("finish");
  await t.ready();
  await tap("sheet:bg");
  await tap("ground:photo");
  await page.setInputFiles("#back-upload", (await photos(page, [""]))[0]);
  const made = await t.saved((p) => p.back && p.clear, "own background");
  await page.waitForTimeout(1200);
  await tap("shut");
  await tap("back");
  await tap("go:settings");
  const saving = page.waitForEvent("download");
  await tap("backup");
  await (await saving).saveAs("review/backdrop-backup.json");
  await page.setInputFiles("#restore", "review/backdrop-backup.json");
  await page.waitForSelector(".library .works");
  const all = await t.stored(),
    copy = all.find((p) => p.id !== made.id);
  assert.equal(all.length, 2);
  assert.ok(copy.back && copy.back !== made.back, "a copy of the photo");
  const kept = await page.evaluate(
    () =>
      new Promise((ok) => {
        indexedDB.open("stack-app").onsuccess = (e) => {
          const q = e.target.result
            .transaction("assets")
            .objectStore("assets")
            .getAllKeys();
          q.onsuccess = () => ok(q.result);
        };
      }),
  );
  for (const id of [copy.back, ...copy.items.map((i) => i.assetId)])
    assert.ok(kept.includes(id), "every photo is stored");
  assert.deepEqual(t.problems, []);
  await t.browser.close();
  console.log("backdrop and backup: PASS");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
