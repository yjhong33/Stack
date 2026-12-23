import { readFile, writeFile } from "node:fs/promises";
const data = async (path, type) =>
  `data:${type};base64,${(await readFile(path)).toString("base64")}`;
const photo = await data("dist/assets/sample-sheet.png", "image/png");
const font = await data(
  "dist/assets/fonts/NanumPenScript-Regular.ttf",
  "font/ttf",
);
const icon = await data("dist/assets/icon-192.png", "image/png");
let html = await readFile("dist/index.html", "utf8");
const css = (await readFile("dist/app.css", "utf8"))
  .replaceAll("../assets/sample-sheet.png", photo)
  .replaceAll("assets/fonts/NanumPenScript-Regular.ttf", font);
const js = (await readFile("dist/app.js", "utf8"))
  .replaceAll("./assets/sample-sheet.png", photo)
  .replaceAll("</script", "<\\/script");
html = html
  .replace(/<link rel="manifest"[^>]*>/, "")
  .replaceAll("assets/icon-192.png", icon)
  .replace(
    '<link rel="stylesheet" href="app.css">',
    "<style>" + css + "</style>",
  )
  .replace(
    '<script type="module" src="app.js"></script>',
    '<script>globalThis.STACK_PORTABLE=true;</script><script type="module">' +
      js +
      "</script>",
  );
const licensePaths = [
  "dist/assets/fonts/OFL.txt",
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
  `<template id="stack-licenses"><pre>${licenses}</pre></template></body>`,
);
await writeFile("Stack-app.html", html);
console.log("Stack-app.html packaged:", Buffer.byteLength(html), "bytes");
