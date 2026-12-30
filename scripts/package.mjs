import { readFile, readdir, writeFile } from "node:fs/promises";
const data = async (path, type) =>
  `data:${type};base64,${(await readFile(path)).toString("base64")}`;
const photo = await data("dist/assets/sample-sheet.jpg", "image/jpeg");
const drawings = await data("dist/assets/story-sheet.webp", "image/webp");
const fonts = await readdir("dist/assets/fonts");
const icon = await data("dist/assets/icon-192.png", "image/png");
let html = await readFile("dist/index.html", "utf8");
let css = (await readFile("dist/app.css", "utf8")).replaceAll(
  "../assets/sample-sheet.jpg",
  photo,
);
for (const f of fonts.filter((n) => !n.endsWith(".txt")))
  css = css.replaceAll(
    "assets/fonts/" + f,
    await data("dist/assets/fonts/" + f, "font/" + f.split(".").pop()),
  );
const js = (await readFile("dist/app.js", "utf8"))
  .replaceAll("./assets/sample-sheet.jpg", photo)
  .replaceAll("./assets/story-sheet.webp", drawings)
  .replaceAll("</script", "<\\/script");
html = html
  .replace(/<link rel="manifest"[^>]*>/, "")
  .replaceAll("assets/icon-192.png", icon)
  .replace(
    '<link rel="stylesheet" href="app.css">',
    // Functions, because "$&" inside the code would mean something in a string.
    () => "<style>" + css + "</style>",
  )
  .replace(
    '<script type="module" src="app.js"></script>',
    () =>
      '<script>globalThis.STACK_PORTABLE=true;</script><script type="module">' +
      js +
      "</script>",
  );
const licensePaths = [
  ...fonts
    .filter((f) => f.endsWith(".txt"))
    .map((f) => "dist/assets/fonts/" + f),
  "dist/MP4-MUXER-LICENSE.txt",
  "dist/EXIFR-LICENSE.txt",
];
const licenses = (
  await Promise.all(licensePaths.map((p) => readFile(p, "utf8")))
)
  .join("\n\n")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;");
html = html.replace(
  "</body>",
  () =>
    `<template id="stack-licenses"><pre>${licenses}</pre></template></body>`,
);
await writeFile("Stack-app.html", html);
console.log("Stack-app.html packaged:", Buffer.byteLength(html), "bytes");
