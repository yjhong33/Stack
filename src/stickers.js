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
export function drawSticker(ctx, s, W, H, images) {
  ctx.save();
  ctx.translate(s.x * W, s.y * H);
  ctx.rotate(s.rotation || 0);
  const size = s.size * W,
    image = images?.get(s.assetId);
  if (image) {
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
