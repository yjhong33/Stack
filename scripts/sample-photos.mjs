/* Draws the six example pictures (assets/sample-sheet.png) in code:
   node scripts/sample-photos.mjs   (needs Playwright) */
import { build } from "esbuild";
import { writeFile } from "node:fs/promises";
import { chromium } from "playwright";
const { outputFiles } = await build({
  stdin: {
    contents: `
import { palm, stars, towers, streets } from "./src/nightArt.js";
const R = (n) => { const v = Math.sin(n * 127.1 + 3.3) * 43758.5453; return v - Math.floor(v); };
const Q = 1024;
const sky = (c, y0, y1, stops) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach(([a, k]) => g.addColorStop(a, k)); c.fillStyle = g; c.fillRect(0, y0, Q, y1 - y0 + 1); };
const glow = (c, x, y, r, color, a = 1) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, color + "00"); c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
const bokeh = (c, n, y0, y1, r0, r1, colors, seed, a = 0.4) => { c.save(); c.globalCompositeOperation = "lighter"; for (let i = 0; i < n; i++) { const r = r0 + R(i + seed) * (r1 - r0); c.globalAlpha = a * (0.35 + R(i + seed + 9) * 0.65); c.fillStyle = colors[i % colors.length]; c.beginPath(); c.arc(R(i + seed + 30) * Q, y0 + R(i + seed + 60) * (y1 - y0), r, 0, 7); c.fill(); } c.restore(); };
const tube = (c, path, color, w = 9) => { const p = new Path2D(path); c.save(); c.lineCap = c.lineJoin = "round"; c.strokeStyle = color; for (let k = 0; k < 8; k++) { c.globalAlpha = 0.03 + (k / 7) ** 3 * 0.55; c.lineWidth = w * (6.5 - k * 0.72); c.stroke(p); } c.globalAlpha = 1; c.strokeStyle = "#fff3ea"; c.lineWidth = w * 0.62; c.stroke(p); c.restore(); };
const sign = (c, text, font, x, y, color, rot = 0) => { c.save(); c.translate(x, y); c.rotate(rot); c.font = font; c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"; const px = parseFloat(font.match(/([\\d.]+)px/)[1]); c.strokeStyle = color; for (let k = 0; k < 9; k++) { c.globalAlpha = 0.035 + (k / 8) ** 3 * 0.45; c.lineWidth = px * (0.7 - k * 0.074); c.strokeText(text, 0, 0); } c.globalAlpha = 1; c.fillStyle = "#fff4ec"; c.fillText(text, 0, 0); c.restore(); };
const P = (c, color, d) => { c.fillStyle = color; c.fill(new Path2D(d)); };
const scenes = [
  // a street of palms after sunset
  (c) => {
    sky(c, 0, Q, [[0, "#1b1748"], [0.35, "#6a2a78"], [0.6, "#e0527c"], [0.78, "#ff9a5e"], [0.9, "#ffd08a"], [1, "#ffb070"]]);
    stars(c, Q, 330, 40, 1.1);
    glow(c, 560, 800, 420, "#ffd48a", 0.55);
    P(c, "#4a1d4d", "M0 850C180 790 300 830 470 815S800 770 1024 830V1024H0Z");
    P(c, "#120a20", "M0 900H1024V1024H0Z");
    P(c, "#2a1734", "M430 895H590L940 1024H60Z");
    for (let i = 0; i < 5; i++) { const t = (i / 5) ** 1.6; P(c, "#ffcf7a", "M" + (508 - t * 6) + " " + (900 + t * 124) + "h" + (4 + t * 12) + "l" + t * 3 + " " + (6 + t * 22) + "h-" + (4 + t * 18) + "Z"); }
    [[478, 0.17], [438, 0.27], [382, 0.4], [296, 0.58], [150, 0.84], [566, 0.21], [668, 0.36], [900, 0.7]].forEach(([x, h], i) => palm(c, x, 905 + h * 60, Q * h, (i % 2 ? 1 : -1) * 0.02, i * 7 + 2, "#130a22"));
    for (const [x, y, s] of [[470, 893, 1], [492, 890, 0.7]]) { glow(c, x, y, 24 * s, "#fff0c0", 0.9); glow(c, x + 17 * s, y, 24 * s, "#fff0c0", 0.9); }
    glow(c, 538, 893, 17, "#ff4a4a", 0.95); glow(c, 552, 893, 17, "#ff4a4a", 0.95);
  },
  // the grid of lights from the hills
  (c) => {
    sky(c, 0, 400, [[0, "#0a0b26"], [0.5, "#2a1d56"], [0.82, "#96406f"], [1, "#ff9560"]]);
    stars(c, Q, 230, 60, 1.1);
    towers(c, Q, 402, 190, "#150d2a", 0.55);
    streets(c, Q, 400, Q);
    glow(c, 545, 410, 560, "#ffa04e", 0.5);
    for (let i = 0; i < 90; i++) { const t = R(i) ** 1.6; glow(c, 1024 * R(i + 40), 412 + t * 470, 9 + t * 26, i % 6 ? "#ffb95e" : i % 4 ? "#ff5d6f" : "#a9ecff", 0.75); }
    P(c, "#080512", "M0 850C120 800 220 880 360 900S620 980 760 940 940 860 1024 880V1024H0Z");
    palm(c, 120, 1000, 640, 0.03, 4, "#080512"); palm(c, 215, 1010, 420, -0.03, 11, "#080512"); palm(c, 940, 1010, 500, -0.02, 23, "#080512");
  },
  // a motel sign
  (c) => {
    sky(c, 0, Q, [[0, "#0d0c2a"], [0.55, "#33195a"], [0.85, "#8a2f68"], [1, "#d8566a"]]);
    stars(c, Q, 600, 70, 1.1);
    palm(c, 860, 1040, 800, -0.02, 6, "#0b0718"); palm(c, 960, 1040, 560, 0.01, 15, "#0b0718");
    P(c, "#1a1030", "M330 560h46v464h-46ZM560 560h46v464h-46Z");
    P(c, "#134a56", "M120 330Q120 300 150 300H800Q830 300 830 330V560Q830 590 800 590H150Q120 590 120 560Z");
    P(c, "#241245", "M210 640H730V740H210Z");
    tube(c, "M145 325H805V565H145Z", "#2fd6cc", 7);
    sign(c, "MOTEL", "400 178px StackNeon", 475, 452, "#ff3f7f");
    sign(c, "vacancy", "400 92px StackTail", 470, 690, "#ffa23d");
    tube(c, "M475 70L503 150 588 153 520 204 545 285 475 236 405 285 430 204 362 153 447 150Z", "#ffb63d", 9);
    glow(c, 475, 440, 620, "#ff3f7f", 0.24); glow(c, 475, 170, 330, "#ffb63d", 0.25);
  },
  // the open car, seen from behind
  (c) => {
    sky(c, 0, 620, [[0, "#171343"], [0.45, "#7b2d80"], [0.75, "#f0607c"], [1, "#ffb86e"]]);
    stars(c, Q, 240, 36, 1.1);
    c.fillStyle = "#ffe0a0"; c.beginPath(); c.arc(512, 548, 104, 0, 7); c.fill(); glow(c, 512, 548, 420, "#ffb46a", 0.7);
    P(c, "#4b1c52", "M0 600C140 560 260 580 380 596S700 560 1024 604V680H0Z");
    sky(c, 620, Q, [[0, "#472046"], [0.4, "#1f1234"], [1, "#0e0a1c"]]);
    P(c, "#ffcf7a", "M500 640h24l10 60h-44ZM486 740h52l22 110h-96Z");
    palm(c, 90, 700, 610, 0.03, 2, "#150b26"); palm(c, 210, 670, 380, -0.02, 9, "#1d0f30"); palm(c, 935, 700, 660, -0.03, 14, "#150b26"); palm(c, 805, 668, 400, 0.02, 20, "#1d0f30");
    P(c, "#0a0716", "M190 915H834L800 975H224Z");
    P(c, "#7a1238", "M330 640C400 622 624 622 694 640L730 720H294Z");
    P(c, "#ffc9a0", "M352 652C420 638 604 638 672 652L692 706H332Z");
    P(c, "#c23a68", "M356 706V690Q356 676 374 676H486Q504 676 504 690V706ZM520 706V690Q520 676 538 676H650Q668 676 668 690V706Z"); P(c, "#8f2450", "M404 676v-20q0-8 8-8h36q8 0 8 8v20ZM568 676v-20q0-8 8-8h36q8 0 8 8v20Z");
    P(c, "#ff4f86", "M170 760Q176 712 260 706H764Q848 712 854 760L866 880Q866 912 830 914H194Q158 912 158 880Z");
    P(c, "#ff8fb0", "M200 742Q210 722 270 720H754Q814 722 824 742Z");
    P(c, "#d92f68", "M160 850H864V882Q862 912 830 914H194Q162 912 160 882Z");
    P(c, "#fff0dc", "M150 862H874V882H150ZM440 786H584V842H440Z");
    c.fillStyle = "#3a1b66"; c.font = "400 44px StackTail"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("Stack", 512, 815);
    P(c, "#ff2f45", "M190 772H330V820H196ZM694 772H834L828 820H694Z");
    for (const x of [262, 762]) { glow(c, x, 796, 210, "#ff3048", 0.85); }
    P(c, "#140b20", "M200 912h110v52q0 20-20 20h-70q-20 0-20-20ZM714 912h110v52q0 20-20 20h-70q-20 0-20-20Z");
  },
  // the pier and its wheel
  (c) => {
    sky(c, 0, 640, [[0, "#0c1036"], [0.5, "#3a2070"], [0.85, "#b8477c"], [1, "#ff9a6c"]]);
    stars(c, Q, 380, 60, 1.1);
    const wheel = (k) => { const X = 640, Y = 372, r = 236; c.save(); if (k < 0) { c.translate(0, 1290); c.scale(1, -1); c.globalAlpha = 0.42; }
      c.strokeStyle = "#241040"; c.lineWidth = 16; c.beginPath(); c.moveTo(X, Y); c.lineTo(X - 130, 640); c.moveTo(X, Y); c.lineTo(X + 130, 640); c.stroke();
      c.lineWidth = 5; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; c.strokeStyle = ["#ff5d8f", "#ffc05a", "#45d3cb"][i % 3]; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r); c.stroke(); }
      for (const [q, w, col] of [[r, 9, "#ff5d8f"], [r * 0.82, 5, "#ffc05a"], [r * 0.4, 5, "#45d3cb"]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(X, Y, q, 0, 7); c.stroke(); }
      for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + 0.2, x = X + Math.cos(a) * r, y = Y + Math.sin(a) * r; c.fillStyle = ["#ffd98a", "#ff8fb0", "#8ff0e8"][i % 3]; c.beginPath(); c.roundRect(x - 15, y, 30, 30, 9); c.fill(); }
      c.fillStyle = "#1a0d30"; c.fillRect(0, 624, Q, 22); for (let x = 30; x < Q; x += 74) c.fillRect(x, 640, 9, 60);
      P(c, "#2a1450", "M60 624V520L150 470L240 520V624ZM290 624V556H430V624Z"); for (let i = 0; i < 46; i++) { c.fillStyle = i % 4 ? "#ffd48a" : "#ff8fb0"; c.beginPath(); c.arc(12 + i * 22.6, 616, 4.6, 0, 7); c.fill(); }
      c.fillStyle = "#ffcf86"; for (let i = 0; i < 4; i++) c.fillRect(82 + i * 38, 548, 24, 42); for (let i = 0; i < 3; i++) c.fillRect(304 + i * 42, 574, 28, 32); c.restore(); };
    sky(c, 640, Q, [[0, "#93406f"], [0.35, "#33205c"], [1, "#0b0a22"]]);
    wheel(1); c.save(); c.beginPath(); c.rect(0, 660, Q, 364); c.clip(); c.filter = "blur(5px)"; wheel(-1); c.filter = "none"; c.restore();
    for (let i = 0; i < 120; i++) { const t = R(i) ** 1.4; c.globalAlpha = 0.12 + R(i + 5) * 0.25; c.fillStyle = i % 3 ? "#120b2c" : "#ffb07a"; c.fillRect(R(i + 9) * Q - 60, 668 + t * 350, 40 + t * 190, 1.5 + t * 5); } c.globalAlpha = 1;
    glow(c, 640, 372, 420, "#ff5d8f", 0.4); glow(c, 200, 600, 260, "#ffb45a", 0.35);
  },
  // the counter of a diner
  (c) => {
    sky(c, 0, Q, [[0, "#1a0f3a"], [0.6, "#3c1650"], [1, "#160b24"]]);
    bokeh(c, 34, 60, 560, 22, 62, ["#ff5d8f", "#ffb454", "#45d3cb", "#8f7bff"], 3, 0.34);
    sign(c, "Diner", "400 230px StackTail", 520, 250, "#ff3f7f", -0.06);
    tube(c, "M250 392Q520 350 800 372", "#2fd6cc", 8);
    P(c, "#d9446c", "M0 720H1024V760H0Z"); P(c, "#f6e6d4", "M0 746H1024V772H0Z"); P(c, "#8a2350", "M0 772H1024V1024H0Z");
    for (let i = 0; i < 16; i++) P(c, i % 2 ? "#f6e6d4" : "#1a1030", "M" + i * 64 + " 806h64v46h-64Z" + "M" + ((i * 64 + 64) % 1024) + " 852h64v46h-64Z");
    P(c, "#8f7bb8", "M300 742H470L452 724H318Z");
    P(c, "#ffb0c8", "M296 500H474L446 726H324Z"); P(c, "#ffd3e0", "M318 512H346L356 716H338Z"); P(c, "#e88aa8", "M424 512H456L432 716H414Z");
    P(c, "#45d3cb", "M424 330L442 334 412 500H394Z"); P(c, "#fff6e8", "M282 506C266 462 314 450 326 454 330 402 398 396 412 430 454 414 504 460 488 506Z"); P(c, "#e8354f", "M362 398a28 28 0 1 1 56 0a28 28 0 1 1-56 0Z"); P(c, "#ffb0b8", "M374 388a7 7 0 1 1 14 0a7 7 0 1 1-14 0Z");
    P(c, "#efe4f4", "M540 742H880L846 726H574Z");
    P(c, "#e79a45", "M590 640C590 560 650 536 712 536S834 560 834 640Z"); P(c, "#58b85e", "M580 646Q600 672 624 652T672 654 720 654 768 654 816 652L844 646V634H580Z"); P(c, "#5d2b1f", "M586 660H838V690H586Z"); P(c, "#ffc83d", "M590 658H832L786 690 748 662Z"); P(c, "#e79a45", "M588 692H836Q836 728 806 728H618Q588 728 588 692Z");
    P(c, "#ffe6bd", "M650 572l16-6 2 6-16 6ZM706 556h16v6h-16ZM762 574l14 8-3 6-14-8ZM690 592h16v6h-16ZM738 594l15 5-2 6-15-5Z");
    glow(c, 520, 250, 620, "#ff3f7f", 0.3); glow(c, 720, 640, 260, "#ffb454", 0.16);
  },
];
globalThis.draw = async () => {
  await Promise.all([document.fonts.load("400 24px StackTail"), document.fonts.load("400 24px StackNeon")]);
  const out = document.createElement("canvas"); out.width = 1536; out.height = 1024; const o = out.getContext("2d"); o.imageSmoothingQuality = "high";
  scenes.forEach((fn, i) => {
    const a = document.createElement("canvas"); a.width = a.height = Q; const c = a.getContext("2d"); fn(c); c.globalAlpha = 1;
    // light spills, corners fall off, blacks lift: a small camera at night
    const b = document.createElement("canvas"); b.width = b.height = Q; const d = b.getContext("2d"); d.filter = "blur(26px) brightness(1.1)"; d.drawImage(a, 0, 0);
    c.save(); c.globalCompositeOperation = "screen"; c.globalAlpha = 0.42; c.drawImage(b, 0, 0); c.restore();
    const v = c.createRadialGradient(Q / 2, Q / 2, Q * 0.38, Q / 2, Q / 2, Q * 0.76); v.addColorStop(0, "rgba(6,3,16,0)"); v.addColorStop(1, "rgba(6,3,16,.5)"); c.fillStyle = v; c.fillRect(0, 0, Q, Q);
    c.fillStyle = "rgba(90,50,110,.09)"; c.fillRect(0, 0, Q, Q);
    const x = (i % 3) * 512, y = Math.floor(i / 3) * 512; o.drawImage(a, x, y, 512, 512);
  });
  const px = o.getImageData(0, 0, 1536, 1024), q = px.data; let s = 71;
  for (let i = 0; i < q.length; i += 4) { s = (s * 16807) % 2147483647; const n = ((s % 1000) / 1000 - 0.5) * 11; q[i] += n; q[i + 1] += n; q[i + 2] += n; }
  o.putImageData(px, 0, 0);
  return out.toDataURL("image/png").split(",")[1];
};`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "iife",
});
const { readFile } = await import("node:fs/promises"),
  font = async (family, file) =>
    `@font-face{font-family:${family};src:url(data:font/woff2;base64,${(await readFile("assets/fonts/" + file)).toString("base64")})}`;
const browser = await chromium.launch(
    process.env.CHROMIUM_PATH
      ? { executablePath: process.env.CHROMIUM_PATH }
      : {},
  ),
  page = await browser.newPage();
await page.setContent(
  `<style>${await font("StackTail", "tail.woff2")}${await font("StackNeon", "neon.woff2")}</style>`,
);
await page.addScriptTag({ content: outputFiles[0].text });
await writeFile(
  "assets/sample-sheet.png",
  Buffer.from(await page.evaluate(() => globalThis.draw()), "base64"),
);
await browser.close();
