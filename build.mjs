import { build } from "esbuild";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  mkdir,
  copyFile,
  cp,
  writeFile,
  readFile,
  readdir,
} from "node:fs/promises";
await mkdir("dist", { recursive: true });
await build({
  entryPoints: ["src/app.js"],
  outfile: "dist/app.js",
  bundle: true,
  minify: true,
  format: "esm",
  target: ["safari17", "chrome110"],
  legalComments: "eof",
});
await copyFile("src/index.html", "dist/index.html");
await copyFile("src/app.css", "dist/app.css");
await cp("assets", "dist/assets", { recursive: true });
await writeFile(
  "dist/manifest.webmanifest",
  JSON.stringify(
    {
      id: "./",
      name: "Stack - 오늘의 순간을 한 장에",
      short_name: "Stack",
      lang: "ko",
      start_url: "./",
      scope: "./",
      display: "standalone",
      background_color: "#151719",
      theme_color: "#151719",
      icons: [
        {
          src: "assets/icon-192.png",
          sizes: "192x192",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "assets/icon-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "any",
        },
        {
          src: "assets/icon-maskable.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    null,
    2,
  ),
);
for (const [name, path] of [
  ["MP4-MUXER-LICENSE.txt", "mp4-muxer/LICENSE"],
  ["EXIFR-LICENSE.txt", "exifr/LICENSE"],
])
  await copyFile("node_modules/" + path, "dist/" + name);
const packageJSON = JSON.parse(await readFile("package.json", "utf8"));
const version = process.env.STACK_BUILD_ID || packageJSON.version;
const fonts = (await readdir("assets/fonts"))
  .filter((f) => !f.endsWith(".txt"))
  .sort();
const letters = await Promise.all(
  fonts.map((f) => readFile("assets/fonts/" + f)),
);
const digest = createHash("sha256")
  .update(await readFile("dist/app.js"))
  .update(await readFile("dist/app.css"))
  .update(await readFile("assets/sample-sheet.jpg"))
  .update(await readFile("assets/story-sheet.webp"))
  .update(Buffer.concat(letters))
  .update(await readFile("assets/icon.svg"))
  .digest("hex")
  .slice(0, 12);
const cache = `stack-v${version}-${digest}`;
let source = null;
try {
  source = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
} catch {}
await writeFile(
  "dist/build-info.json",
  JSON.stringify({ version, assets: digest, source }, null, 2),
);
await writeFile(
  "dist/sw.js",
  `const CACHE=${JSON.stringify(cache)};const SHELL=['./','./index.html','./app.js','./app.css','./manifest.webmanifest','./assets/sample-sheet.jpg','./assets/story-sheet.webp',${fonts.map((f) => `'./assets/fonts/${f}',`).join("")}'./assets/icon-192.png','./assets/icon-512.png','./assets/icon-maskable.png'];self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL))));self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('stack-v')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).catch(()=>e.request.mode==='navigate'?caches.match('./index.html'):Response.error())))});`,
);
await writeFile(
  "dist/_headers",
  `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: no-referrer\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n  Content-Security-Policy: default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'\n/app.js\n  Cache-Control: no-cache\n/app.css\n  Cache-Control: no-cache\n/sw.js\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n`,
);
console.log("Stack web build ready:", version);
