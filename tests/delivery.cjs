/* The single-file version (npm run package) opens and works without the rest. */
process.env.STACK_URL ||= "http://127.0.0.1:3000/Stack-app.html";
const { open, assert } = require("./helpers.cjs");
(async () => {
  const t = await open();
  await t.begin();
  await t.sample();
  await t.tap("sheet:theme");
  await t.tap("theme:cherry");
  await t.tap("shut");
  await t.saved((p) => p.theme === "cherry", "saved");
  t.clean();
  await t.browser.close();
  console.log("Standalone file: PASS");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
