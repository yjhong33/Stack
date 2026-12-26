// Original small paper decorations; the same paths power picker and export.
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
export function stickerSVG(kind, color = "#e2bb71") {
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${STICKERS[kind].path}" fill="${kind === "smile" ? "none" : color}" fill-rule="evenodd" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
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
