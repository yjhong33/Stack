import { FONTS, fontCSS } from "./fonts.js";
import { DECOR } from "./decorArt.js";
import { EURO, drawEuro } from "./euroArt.js";
import { LA } from "./laArt.js";
const CUT = { ...LA, ...EURO }; // die-cut stickers, drawn the same way
// First drawing set. Kept so stickers in existing projects look the same.
export const STICKERS = {
  star: {
    name: "별",
    path: "M50 5 61 36 95 37 68 58 78 91 50 72 22 91 32 58 5 37 39 36Z",
  },
  heart: { name: "하트", path: "M50 88C-20 42 14-9 50 27 86-9 120 42 50 88Z" },
  sparkle: {
    name: "반짝임",
    path: "M50 4Q53 46 96 50 53 54 50 96 46 54 4 50 46 46 50 4Z",
  },
  flower: {
    name: "꽃",
    path: "M50 35C16-15 0 36 34 48-10 67 32 105 48 66 67 111 108 70 66 50 109 27 64-9 50 35Z M51 44A8 8 0 1 0 51 60A8 8 0 1 0 51 44Z",
  },
  tape: {
    name: "종이 테이프",
    path: "M5 28 17 22 23 28 30 22 37 28 44 22 51 28 58 22 65 28 72 22 79 28 95 22 95 77 83 72 76 78 69 72 62 78 55 72 48 78 41 72 34 78 27 72 20 78 5 72Z",
  },
  moon: { name: "달", path: "M74 8A44 44 0 1 0 92 73C42 85 20 33 74 8Z" },
  smile: {
    name: "스마일",
    path: "M50 5A45 45 0 1 0 50 95A45 45 0 1 0 50 5M28 39A3 3 0 1 0 34 39A3 3 0 1 0 28 39M66 39A3 3 0 1 0 72 39A3 3 0 1 0 66 39M27 60Q50 86 73 60",
  },
  bow: {
    name: "리본",
    path: "M46 46C-8-15-5 93 46 54L29 90 49 78 53 57 72 91 76 73 58 51C111-8 111 97 55 47Z",
  },
};
// Second drawing set: flat fill, dark outline, one gloss dot.
const OUT = "#1d1a26";
export const ART = {
  heart: {
    name: "하트",
    d: "M50 86C-14 44 14 0 50 30 86 0 114 44 50 86Z",
    c: "#ff4d6d",
    g: [29, 36],
  },
  star: {
    name: "별",
    d: "M50 8 62 37 93 39 69 59 77 90 50 73 23 90 31 59 7 39 38 37Z",
    c: "#ffd23f",
    g: [44, 36],
  },
  flower: {
    name: "꽃",
    d: "M50 33C34-4 2 26 32 46-4 58 22 98 47 68 60 106 98 78 67 54 104 42 76 4 50 33Z",
    c: "#ff8fb7",
    d2: "M50 41A10 10 0 1 0 50 61A10 10 0 1 0 50 41Z",
    c2: "#ffd23f",
    g: [30, 32],
  },
  smile: {
    name: "스마일",
    d: "M50 10A40 40 0 1 0 50 90A40 40 0 1 0 50 10Z",
    c: "#ffd23f",
    l: "M37 40v7M63 40v7M32 60Q50 78 68 60",
    g: [31, 27],
  },
  bow: {
    name: "리본",
    d: "M44 45C10 12 4 32 8 50 4 70 14 86 44 57L34 88 50 74 66 88 56 57C86 86 96 70 92 50 96 32 90 12 56 45Z",
    c: "#ff4d6d",
    d2: "M42 42h16v18h-16Z",
    c2: "#ff8fb7",
    g: [20, 38],
  },
  sparkle: {
    name: "반짝임",
    d: "M50 6Q55 45 94 50 55 55 50 94 45 55 6 50 45 45 50 6Z",
    c: "#7aa8ff",
    g: [44, 44],
  },
  cherry: {
    name: "체리",
    d: "M30 54A17 17 0 1 0 30 88A17 17 0 1 0 30 54ZM70 58A16 16 0 1 0 70 90A16 16 0 1 0 70 58Z",
    c: "#ff4d6d",
    d2: "M56 16Q76 2 90 16 74 30 56 16Z",
    c2: "#2ec98a",
    l: "M30 54Q34 26 56 16 70 32 70 58",
    g: [23, 64],
  },
  cloud: {
    name: "구름",
    d: "M26 76C0 76 2 46 24 46 26 20 62 18 67 40 96 36 100 76 74 76Z",
    c: "#7aa8ff",
    g: [36, 42],
  },
  bolt: {
    name: "번개",
    d: "M58 6 20 56h24L36 94 80 40H54Z",
    c: "#ffd23f",
    g: [48, 32],
  },
  moon: {
    name: "달",
    d: "M66 10A42 42 0 1 0 90 70C46 78 38 36 66 10Z",
    c: "#ffd23f",
    g: [28, 42],
  },
  leaf: {
    name: "잎",
    d: "M16 84C8 34 40 10 88 14 92 62 66 92 16 84Z",
    c: "#2ec98a",
    l: "M20 80 62 40",
    g: [34, 38],
  },
  tape: {
    name: "테이프",
    d: "M4 36 10 42 4 48 10 54 4 60H96L90 54 96 48 90 42 96 36Z",
    c: "#ff8fb7",
    d2: "M26 36h9l-8 24h-9ZM50 36h9l-8 24h-9ZM74 36h9l-8 24h-9Z",
    c2: "#ffffff",
    bare: true,
  },
};
export function artSVG(kind) {
  const a = ART[kind];
  return `<svg class="art" viewBox="0 0 100 100" aria-hidden="true" stroke="${OUT}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="${a.d}" fill="${a.c}"/>${a.d2 ? `<path d="${a.d2}" fill="${a.c2}" ${a.bare ? 'stroke="none"' : ""}/>` : ""}${a.l ? `<path d="${a.l}" fill="none"/>` : ""}</svg>`;
}
function drawArt(ctx, a, color) {
  ctx.strokeStyle = OUT;
  ctx.lineWidth = 3.5;
  ctx.lineJoin = ctx.lineCap = "round";
  const body = new Path2D(a.d);
  ctx.fillStyle = color || a.c;
  ctx.fill(body);
  if (a.d2) {
    const second = new Path2D(a.d2);
    ctx.fillStyle = a.c2;
    ctx.fill(second);
    if (!a.bare) ctx.stroke(second);
  }
  ctx.stroke(body);
  if (a.l) ctx.stroke(new Path2D(a.l));
  if (a.g) {
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.ellipse(a.g[0], a.g[1], 4.5, 3, -0.6, 0, 7);
    ctx.fill();
  }
}
/* ---- the shelf ---- */
export const TEXT_STYLES = {
  plain: "글씨만",
  outline: "스티커",
  tape: "테이프",
  bubble: "말풍선",
  mark: "형광펜",
  neon: "네온",
  note: "메모지",
  heart: "하트",
};
/** Every sticker people can add, by shelf. Ids are what a project stores. */
export const SHELVES = {
  euro: { name: "유럽", ids: Object.keys(EURO) },
  cute: { name: "귀여운", ids: Object.keys(DECOR).map((k) => "d-" + k) },
  basic: { name: "기본", ids: Object.keys(ART) },
  la: { name: "LA", ids: Object.keys(LA) },
};
export const stickerName = (id) =>
  CUT[id]?.name || DECOR[id.slice(2)]?.name || ART[id]?.name || "스티커";
export const known = (kind) =>
  typeof kind === "string" &&
  (Object.hasOwn(ART, kind) ||
    Object.hasOwn(CUT, kind) ||
    (kind.startsWith("d-") && Object.hasOwn(DECOR, kind.slice(2))));

/* ---- lettering ---- */
let ruler;
/** Notes and hearts break their line between words to stay in shape. */
function wrap({ text, style }) {
  const max = { note: 16, heart: 5 }[style],
    out = [];
  for (const line of text.split("\n")) {
    if (!max) {
      out.push(line);
      continue;
    }
    let now = "";
    for (const word of line.split(" ")) {
      if (now && now.length + word.length >= max) {
        out.push(now);
        now = word;
      } else now += (now ? " " : "") + word;
    }
    out.push(now);
  }
  return out;
}
const scrap = (t, px, style) => {
  if (style === "note") return { w: t.w + px * 1.5, h: t.h + px * 1.1 };
  const w = Math.max(px * 3.6, t.w * 1.55, t.h * 1.9);
  return { w, h: w * 1.02 };
};
/** A piece of coloured paper cut by hand and held by a strip of tape. */
function drawScrap(c, t, px, style) {
  const { w, h } = scrap(t, px, style),
    note = style === "note",
    shape = note
      ? [-50, -46, 49, -50, 50, 47, -48, 50]
      : [
          -48, -22, -44, -39, -30, -49, -14, -46, 1, -28, 16, -46, 32, -48, 46,
          -36, 49, -17, 40, 6, 21, 29, -3, 50, -26, 26, -41, 4,
        ],
    cut = (dx, dy) => {
      c.beginPath();
      for (let i = 0; i < shape.length; i += 2)
        c.lineTo((shape[i] / 100) * w + dx, (shape[i + 1] / 100) * h + dy);
      c.closePath();
      c.fill();
    };
  for (const k of [0.09, 0.05]) {
    c.fillStyle = "rgba(20,14,10,.12)";
    cut(px * k * 0.5, px * k);
  }
  c.fillStyle = note ? "#dcec84" : "#e4532f";
  cut(0, 0);
  c.save();
  c.translate(note ? -w * 0.06 : w * 0.41, -h * (note ? 0.52 : 0.4));
  c.rotate(note ? -0.05 : 1.1);
  c.fillStyle = note ? "rgba(206,150,205,.9)" : "rgba(233,139,184,.92)";
  const a = px * (note ? 1.5 : 0.62),
    b = px * (note ? 0.34 : 0.3);
  c.beginPath();
  for (let k = 0; k <= 6; k++)
    c.lineTo(-a + (k % 2 ? px * 0.05 : 0), -b + (2 * b * k) / 6);
  for (let k = 6; k >= 0; k--)
    c.lineTo(a - (k % 2 ? px * 0.05 : 0), -b + (2 * b * k) / 6);
  c.fill();
  c.restore();
}
function lines(s, px) {
  ruler ||= document.createElement("canvas").getContext("2d");
  ruler.font = fontCSS(s.font, px);
  const list = wrap(s).slice(0, 4),
    widths = list.map((t) => ruler.measureText(t).width);
  return {
    list,
    widths,
    lh: px * 1.16,
    w: Math.max(px * 0.5, ...widths),
    h: list.length * px * 1.16,
  };
}
/** Unrotated size of a sticker on a page or card of width W. */
export function stickerBox(s, W, images) {
  const size = s.size * W;
  if (s.kind === "text") {
    const t = lines(s, size);
    if (s.style === "note" || s.style === "heart")
      return scrap(t, size, s.style);
    const pad = { bubble: [1.1, 0.9], tape: [1.1, 0.4], mark: [0.4, 0.1] }[
      s.style
    ] || [0.2, 0];
    return { w: t.w + size * pad[0], h: t.h + size * pad[1] };
  }
  const image = images?.get(s.assetId);
  if (image) return { w: size, h: (size * image.height) / image.width };
  const d = String(s.kind).startsWith("d-") && DECOR[s.kind.slice(2)];
  return { w: size, h: size * (d?.h || 1) };
}
const TAPES = ["#f3c9c4", "#f4dfa0", "#c9dcc0", "#c5d4ec"];
function drawText(c, s, px) {
  const t = lines(s, px),
    light = s.color.toLowerCase() === "#ffffff",
    top = -t.h / 2;
  if (s.style === "note" || s.style === "heart") drawScrap(c, t, px, s.style);
  if (s.style === "bubble") {
    const w = t.w + px * 1.1,
      h = t.h + px * 0.5,
      y = -h / 2 - px * 0.12;
    c.fillStyle = light ? "#2b2420" : "#fffdf8";
    c.beginPath();
    c.roundRect(-w / 2, y, w, h, Math.min(h * 0.45, px * 0.8));
    c.moveTo(-w * 0.24, y + h - 1);
    c.lineTo(-w * 0.3, y + h + px * 0.36);
    c.lineTo(-w * 0.08, y + h - 1);
    c.fill();
  } else if (s.style === "tape") {
    const w = t.w + px * 1.1,
      h = t.h + px * 0.3,
      z = h * 0.08,
      n = [...s.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    c.fillStyle = TAPES[n % 4];
    c.globalAlpha = 0.92;
    c.beginPath();
    for (let k = 0; k <= 6; k++)
      c.lineTo(-w / 2 + (k % 2 ? z : 0), -h / 2 + (h * k) / 6);
    for (let k = 6; k >= 0; k--)
      c.lineTo(w / 2 - (k % 2 ? z : 0), -h / 2 + (h * k) / 6);
    c.fill();
    c.globalAlpha = 1;
  } else if (s.style === "mark") {
    c.fillStyle = s.color === "#f6c945" ? "#f3a6b4" : "#f9e07a";
    t.list.forEach((_, i) => {
      const w = t.widths[i] + px * 0.36;
      c.beginPath();
      c.roundRect(
        -w / 2,
        top + i * t.lh + t.lh * 0.44,
        w,
        t.lh * 0.46,
        px * 0.1,
      );
      c.fill();
    });
  }
  c.font = fontCSS(s.font, px);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  t.list.forEach((line, i) => {
    const y =
      top + i * t.lh + t.lh * 0.54 - (s.style === "heart" ? px * 0.25 : 0);
    if (s.style === "outline") {
      c.lineWidth = px * 0.24;
      c.strokeStyle = light ? "#2b2420" : "#ffffff";
      c.strokeText(line, 0, y);
    }
    if (s.style === "neon") {
      // Glow made of strokes, so it keeps its size at any scale.
      c.strokeStyle = s.color;
      for (let k = 0; k < 9; k++) {
        c.globalAlpha = 0.035 + (k / 8) ** 3 * 0.42;
        c.lineWidth = px * (0.72 - k * 0.076);
        c.strokeText(line, 0, y);
      }
      c.globalAlpha = 1;
      c.fillStyle = "#fff6ee";
      c.fillText(line, 0, y);
      return;
    }
    c.fillStyle = s.color;
    c.fillText(line, 0, y);
  });
}
/** A sticker by itself, centred in a square, for the shelf. */
export function drawShelf(c, id, size) {
  c.translate(size / 2, size / 2);
  if (id.startsWith("d-")) return DECOR[id.slice(2)].draw(c, size * 0.92);
  c.scale((size * 0.92) / 100, (size * 0.92) / 100);
  c.translate(-50, -50);
  if (CUT[id]) drawEuro(c, CUT[id]);
  else drawArt(c, ART[id]);
}
export function drawSticker(ctx, s, W, H, images) {
  ctx.save();
  ctx.translate(s.x * W, s.y * H);
  ctx.rotate(s.rotation || 0);
  const size = s.size * W,
    image = images?.get(s.assetId);
  if (s.kind === "text") drawText(ctx, s, size);
  else if (String(s.kind).startsWith("d-"))
    DECOR[s.kind.slice(2)]?.draw(ctx, size);
  else if (CUT[s.kind]) {
    ctx.scale(size / 100, size / 100);
    ctx.translate(-50, -50);
    drawEuro(ctx, CUT[s.kind]);
  } else if (image) {
    const h = (size * image.height) / image.width;
    ctx.drawImage(image, -size / 2, -h / 2, size, h);
  } else if (ART[s.kind] && (s.art === 2 || !STICKERS[s.kind])) {
    ctx.scale(size / 100, size / 100);
    ctx.translate(-50, -50);
    drawArt(ctx, ART[s.kind], s.color);
  } else if (STICKERS[s.kind]) {
    ctx.scale(size / 100, size / 100);
    ctx.translate(-50, -50);
    ctx.fillStyle = ctx.strokeStyle = s.color || "#342e29";
    ctx.lineWidth = 3;
    ctx.lineJoin = ctx.lineCap = "round";
    const path = new Path2D(STICKERS[s.kind].path);
    if (s.kind !== "smile") ctx.fill(path, "evenodd");
    ctx.stroke(path);
  }
  ctx.restore();
}
