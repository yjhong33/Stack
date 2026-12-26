import {
  THEMES,
  STYLES,
  clamp,
  cropRect,
  frameAt,
  timeline,
  place,
  isLook2,
  filterFor,
  fontFor,
  captionFor,
  assetIds,
} from "./core.js";
import { applyFilter } from "./filters.js";
import { drawSticker } from "./stickers.js";
import { decode } from "./media.js";

/* One renderer for the live stage, thumbnails, PNG and video. A card is drawn
   once into a tile; scenes place tiles. Everything is in output pixels. */

const makeCanvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
const free = (c) => {
  if (c instanceof HTMLCanvasElement) c.width = c.height = 1;
  else c?.close?.();
};
const rnd = (n) => {
  const v = Math.sin(n * 91.7 + 3.1) * 43758.5453;
  return v - Math.floor(v);
};
let grain;
function texture() {
  if (grain) return grain;
  grain = makeCanvas(96, 96);
  const c = grain.getContext("2d"),
    d = c.createImageData(96, 96);
  let seed = 307;
  for (let i = 0; i < d.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = seed % 256;
    d.data[i + 3] = 32;
  }
  c.putImageData(d, 0, 0);
  return grain;
}
function paper(c, w, h, alpha, unit) {
  c.save();
  c.globalAlpha = alpha;
  c.scale(unit, unit);
  c.fillStyle = c.createPattern(texture(), "repeat");
  c.fillRect(0, 0, w / unit, h / unit);
  c.restore();
}
function specks(c, w, h, color, n, size) {
  c.fillStyle = color;
  for (let i = 0; i < n; i++)
    c.fillRect(rnd(i) * w, rnd(i + 900) * h, size, size);
}

/** Card proportions: height and square photo box, as fractions of the width. */
export function cardShape(p, item, strip = false) {
  if (!isLook2(p))
    return item.frame
      ? { h: 1.24, box: [0.052, 0.052, 0.896], text: 1.138 }
      : { h: 1, box: [0, 0, 1], text: 0 };
  if (strip) return { h: 1.1, box: [0.07, 0.07, 0.86], text: 1.02 };
  if (!item.frame) return { h: 1.24, box: [0, 0.12, 1], text: 0 };
  return {
    paper: { h: 1.24, box: [0.055, 0.055, 0.89], text: 1.09 },
    tape: { h: 1.24, box: [0.055, 0.055, 0.89], text: 1.09 },
    film: { h: 1.24, box: [0.07, 0.125, 0.86], text: 1.068 },
    travel: { h: 1.24, box: [0.075, 0.075, 0.85], text: 1.065 },
    cherry: { h: 1.24, box: [0.075, 0.075, 0.85], text: 1.065 },
    party: { h: 1.24, box: [0.075, 0.075, 0.85], text: 1.065 },
  }[STYLES[p.theme].family];
}
function drawPhoto(c, item, source, x, y, s, radius = 0) {
  c.save();
  c.beginPath();
  if (radius) c.roundRect(x, y, s, s, radius);
  else c.rect(x, y, s, s);
  c.clip();
  c.fillStyle = "#8a8782";
  c.fillRect(x, y, s, s);
  if (source) {
    const r = cropRect(source.width, source.height, s, item.crop);
    c.imageSmoothingQuality = "high";
    c.drawImage(source, x + r.x, y + r.y, r.w, r.h);
  }
  c.restore();
}
function drawCaption(c, p, item, ink, x, y, size, max, min = 0.4) {
  const text = captionFor(p, item);
  if (!text) return;
  const clean = fontFor(p, item) === "clean";
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  let f = size;
  do {
    c.font = clean
      ? `500 ${f * 0.68}px "Apple SD Gothic Neo", "Noto Sans KR", "Noto Sans CJK KR", sans-serif`
      : `${f}px StackHand, cursive`;
    f *= 0.95;
  } while (c.measureText(text).width > max && f > size * min);
  c.fillText(text, x, y, max);
}
function tape(c, w, x, angle, color) {
  c.save();
  c.translate(x, w * 0.045);
  c.rotate(angle);
  c.fillStyle = color;
  c.fillRect(-w * 0.17, -w * 0.045, w * 0.34, w * 0.09);
  c.restore();
}
function base(c, style, w, h) {
  const { family, card } = style;
  c.fillStyle = card;
  if (family === "cherry" || family === "party") {
    // scalloped edge
    const n = 14,
      r = w / n / 2,
      m = Math.round((h - w / n) / (w / n)),
      q = (h - 2 * r) / m;
    c.beginPath();
    c.rect(r * 0.6, r * 0.6, w - r * 1.2, h - r * 1.2);
    for (let i = 0; i < n; i++)
      for (const y of [r, h - r]) {
        c.moveTo(i * 2 * r + 2 * r, y);
        c.arc(i * 2 * r + r, y, r, 0, 7);
      }
    for (let i = 1; i < m; i++)
      for (const x of [r, w - r]) {
        c.moveTo(x + r, r + i * q);
        c.arc(x, r + i * q, r, 0, 7);
      }
    c.fill();
    return;
  }
  c.fillRect(0, 0, w, h);
  if (family === "paper" || family === "tape") {
    specks(c, w, h, "rgba(120,96,60,.13)", 260, Math.max(1, w / 160));
    c.strokeStyle = "rgba(90,70,40,.16)";
    c.lineWidth = w * 0.006;
    c.strokeRect(0, 0, w, h);
  } else if (family === "film") {
    c.fillStyle = "#d8d5cc";
    const n = 8,
      q = w / n;
    for (let i = 0; i < n; i++)
      for (const y of [w * 0.03, h - w * 0.095]) {
        c.beginPath();
        c.roundRect(i * q + q * 0.24, y, q * 0.52, w * 0.065, w * 0.013);
        c.fill();
      }
  } else if (family === "travel") {
    const e = w * 0.036,
      q = w * 0.075;
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h);
    c.rect(e, e, w - 2 * e, h - 2 * e);
    c.clip("evenodd");
    let k = 0;
    for (let x = -h; x < w + h; x += q, k++) {
      if (k % 2) continue;
      c.fillStyle = k % 4 ? "#b4483e" : "#35597a";
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x + q * 0.8, 0);
      c.lineTo(x + q * 0.8 - h * 0.5, h);
      c.lineTo(x - h * 0.5, h);
      c.fill();
    }
    c.restore();
  }
}
/** Draws one card without its stickers. `number` is the 1-based photo order. */
export function drawCard(c, p, item, source, w, { strip, number = 1 } = {}) {
  const shape = cardShape(p, item, strip),
    h = w * shape.h,
    [bx, by, bs] = shape.box;
  if (!isLook2(p)) {
    const t = THEMES[p.theme];
    c.fillStyle = t.frame;
    c.fillRect(0, 0, w, h);
    drawPhoto(c, item, source, w * bx, w * by, w * bs);
    if (!item.frame) return;
    paper(c, w, h, 0.2, w / 480);
    if (p.theme === "archive") {
      c.save();
      c.globalAlpha = 0.7;
      c.fillStyle = "#e6d3a1";
      c.translate(w * 0.5, w * 0.04);
      c.rotate(-0.06);
      c.fillRect(-w * 0.19, -w * 0.035, w * 0.38, w * 0.09);
      c.restore();
    }
    if (p.theme === "travel") {
      c.save();
      c.strokeStyle = t.ink;
      c.globalAlpha = 0.45;
      c.lineWidth = w * 0.003;
      c.setLineDash([w * 0.009, w * 0.009]);
      c.strokeRect(w * 0.035, w * 0.035, w * 0.93, h - w * 0.07);
      c.restore();
    }
    const clean = fontFor(p, item) === "clean";
    drawCaption(
      c,
      p,
      item,
      t.ink,
      w / 2,
      w * shape.text,
      w * (clean ? 0.14 : 0.095),
      w * 0.88,
    );
    return;
  }
  const style = STYLES[p.theme],
    round = ["cherry", "party"].includes(style.family) ? w * 0.043 : 0;
  if (strip) {
    drawPhoto(c, item, source, w * bx, w * by, w * bs, round);
    drawCaption(
      c,
      p,
      item,
      style.ink,
      w / 2,
      w * shape.text,
      w * 0.12,
      w * 0.8,
    );
    return;
  }
  if (!item.frame) {
    drawPhoto(c, item, source, 0, w * by, w);
    return;
  }
  base(c, style, w, h);
  drawPhoto(c, item, source, w * bx, w * by, w * bs, round);
  if (style.family === "film") {
    c.fillStyle = "#e29a3f";
    c.font = `600 ${w * 0.04}px monospace`;
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillText(`${number}A`, w * 0.07, w * 1.06);
    drawCaption(
      c,
      p,
      item,
      style.ink,
      w * 0.54,
      w * shape.text,
      w * 0.125,
      w * 0.72,
    );
  } else
    drawCaption(
      c,
      p,
      item,
      style.ink,
      w / 2,
      w * shape.text,
      w * 0.15,
      w * 0.82,
    );
  if (style.family === "travel")
    tape(c, w, w * 0.5, rnd(number) * 0.18 - 0.09, "rgba(226,205,150,.88)");
  if (style.family === "tape")
    tape(c, w, w * 0.5, rnd(number) * 0.2 - 0.1, "rgba(240,226,184,.86)");
}
function drawGround(c, p, W, H) {
  const u = W / 1080;
  if (!isLook2(p)) {
    c.fillStyle = p.background || THEMES[p.theme].paper;
    c.fillRect(0, 0, W, H);
    paper(c, W, H, 0.13, u);
    return;
  }
  const s = STYLES[p.theme],
    dot = Math.max(1, u * 3);
  c.fillStyle = p.background || s.bg;
  c.fillRect(0, 0, W, H);
  if (s.family === "travel") {
    c.strokeStyle = p.background
      ? "rgba(255,255,255,.12)"
      : "rgba(70,52,28,.17)";
    c.lineWidth = Math.max(0.5, W * 0.0018);
    const q = W / 16;
    c.beginPath();
    for (let x = q / 2; x < W; x += q) {
      c.moveTo(x, 0);
      c.lineTo(x, H);
    }
    for (let y = q / 2; y < H; y += q) {
      c.moveTo(0, y);
      c.lineTo(W, y);
    }
    c.stroke();
  } else if (p.background) specks(c, W, H, "rgba(255,255,255,.08)", 400, dot);
  else if (s.family === "cherry") {
    const n = 9,
      q = W / n;
    for (let i = 0; i < n; i++) {
      const g = c.createLinearGradient(i * q, 0, i * q + q, 0);
      g.addColorStop(0, "rgba(0,0,0,.34)");
      g.addColorStop(0.35, "rgba(255,190,190,.13)");
      g.addColorStop(1, "rgba(0,0,0,.34)");
      c.fillStyle = g;
      c.fillRect(i * q, 0, q + 1, H);
    }
  } else if (s.family === "party") {
    for (let i = 0; i < 70; i++) {
      c.save();
      c.translate(rnd(i) * W, rnd(i + 300) * H);
      c.rotate(rnd(i + 600) * 6);
      c.fillStyle = ["#d9707a", "#e8b04b", "#7fa6c4", "#8fb08a"][i % 4];
      c.fillRect(-W * 0.009, -W * 0.004, W * 0.018, W * 0.008);
      c.restore();
    }
  } else
    specks(
      c,
      W,
      H,
      s.family === "film" || p.theme === "blue"
        ? "rgba(255,255,255,.07)"
        : "rgba(110,86,50,.16)",
      1100,
      dot,
    );
}
function shadow(c, p, w, W) {
  if (isLook2(p)) {
    c.shadowColor = "rgba(20,14,8,.36)";
    c.shadowBlur = w * 0.045;
    c.shadowOffsetY = w * 0.014;
  } else {
    c.shadowColor = "#2b251b45";
    c.shadowBlur = W * 0.012;
    c.shadowOffsetX = W * 0.003;
    c.shadowOffsetY = W * 0.007;
  }
}
function legacyDecoration(c, p, W, H) {
  if (!p.decoration || p.decoration === "none") return;
  c.strokeStyle = isLook2(p) ? STYLES[p.theme].ink : THEMES[p.theme].ink;
  c.lineWidth = Math.max(1.5, W * 0.002);
  for (const [x, y, s] of [
    [0.86, 0.08, 0.026],
    [0.08, 0.65, 0.019],
  ]) {
    const r = W * s;
    c.save();
    c.translate(W * x, H * y);
    c.beginPath();
    if (p.decoration === "heart") {
      c.moveTo(0, r * 0.8);
      c.bezierCurveTo(-r * 2, -r * 0.3, -r, -r * 1.8, 0, -r * 0.6);
      c.bezierCurveTo(r, -r * 1.8, r * 2, -r * 0.3, 0, r * 0.8);
    } else {
      for (let k = 0; k < 10; k++) {
        const t = (k * Math.PI) / 5 - Math.PI / 2,
          rr = k % 2 ? r * 0.4 : r;
        c.lineTo(Math.cos(t) * rr, Math.sin(t) * rr);
      }
      c.closePath();
    }
    c.stroke();
    c.restore();
  }
}
/**
 * Draws a scene at the context's current origin and returns photo positions.
 * `assets` supplies tile(), ground() and images so callers control caching.
 */
export function drawScene(
  c,
  p,
  W,
  H,
  assets,
  { scene = 0, time = Infinity, skip = -1 } = {},
) {
  const groups = timeline(p).groups,
    f = Number.isFinite(time)
      ? frameAt(p, time)
      : { ...groups[clamp(scene, 0, groups.length - 1)], localTime: Infinity },
    hits = [];
  c.drawImage(assets.ground(p, W, H), 0, 0);
  if (!f.count) return hits;
  const items = p.items.slice(f.offset, f.offset + f.count),
    strip = p.motion === "strip",
    look2 = isLook2(p);
  const appear = (j) =>
    Number.isFinite(f.localTime)
      ? clamp((f.localTime * p.speed - j * 0.68) / 0.52, 0, 1)
      : 1;
  if (strip && !look2) {
    const sw = Math.min(W * 0.39, H * 0.16),
      sh = sw * 1.29 * f.count;
    c.save();
    c.fillStyle = THEMES[p.theme].frame;
    c.shadowColor = "#0008";
    c.shadowBlur = W * 0.025;
    c.fillRect(
      W / 2 - sw * 0.57,
      H / 2 - sh / 2 - sw * 0.08,
      sw * 1.14,
      sh + sw * 0.16,
    );
    c.restore();
  }
  if (strip && look2)
    items.forEach((_, j) => {
      const g = place(p, W, H, f.count, j),
        a = appear(j);
      if (!g.strip.first || !a) return;
      const h = g.strip.rows * g.h + g.w * 0.1,
        off = ((g.strip.rows - g.strip.all) / 2) * g.h;
      c.save();
      c.globalAlpha = a;
      c.translate(
        g.strip.cx - Math.sin(g.angle) * off,
        g.strip.cy + Math.cos(g.angle) * off,
      );
      c.rotate(g.angle);
      c.fillStyle = STYLES[p.theme].card;
      shadow(c, p, g.w, W);
      c.fillRect(-g.w / 2, -h / 2 + g.w * 0.03, g.w, h);
      c.restore();
    });
  items.forEach((item, j) => {
    const index = f.offset + j,
      g = place(p, W, H, f.count, j),
      cut = strip && look2,
      h = g.w * cardShape(p, item, cut).h;
    hits.push({ index, x: g.x, y: g.y, w: g.w, h, angle: g.angle });
    const a = appear(j);
    if (!a || index === skip) return;
    const k = Math.pow(1 - a, 3);
    c.save();
    c.globalAlpha = Math.min(1, a * 2);
    c.translate(g.x, g.y - k * H * 0.065);
    c.rotate(g.angle - k * 0.13);
    c.scale(1 + k * 0.07, 1 + k * 0.07);
    if (!cut) shadow(c, p, g.w, W);
    c.drawImage(
      assets.tile(p, item, g.w, { strip: cut, number: index + 1 }),
      -g.w / 2,
      -h / 2,
      g.w,
      h,
    );
    c.shadowColor = "transparent";
    c.translate(-g.w / 2, -h / 2);
    for (const s of item.stickers || [])
      drawSticker(c, s, g.w, h, assets.images);
    c.restore();
  });
  for (const s of p.stickers || []) drawSticker(c, s, W, H, assets.images);
  legacyDecoration(c, p, W, H);
  return hits;
}
/** Small least-recently-used store of canvases, limited by pixel count. */
class Tiles {
  constructor(limit) {
    this.limit = limit;
    this.used = 0;
    this.map = new Map();
  }
  get(key, make) {
    let c = this.map.get(key);
    if (c) this.map.delete(key);
    else {
      c = make();
      this.used += c.width * c.height;
    }
    this.map.set(key, c);
    for (const [k, old] of this.map) {
      if (this.used <= this.limit || k === key) break;
      this.used -= old.width * old.height;
      free(old);
      this.map.delete(k);
    }
    return c;
  }
  clear() {
    for (const c of this.map.values()) free(c);
    this.map.clear();
    this.used = 0;
  }
}
const groundTile = (p, W, H) => {
  const c = makeCanvas(W, H);
  drawGround(c.getContext("2d"), p, c.width, c.height);
  return c;
};
const cardTile = (p, item, source, w, opts) => {
  const c = makeCanvas(w, w * cardShape(p, item, opts.strip).h);
  drawCard(c.getContext("2d"), p, item, source, c.width, opts);
  return c;
};
async function toCanvas(blob, max, filter) {
  const image = await decode(blob, max),
    c = makeCanvas(image.width, image.height);
  c.getContext("2d", { willReadFrequently: !!filter }).drawImage(image, 0, 0);
  free(image);
  return applyFilter(c, filter);
}
const loadFont = () =>
  document.fonts.load("24px StackHand", "가나다 abc").catch(() => {});

/** Live drawing for the editor: photos decode once and stay for the project. */
export function createPreview(getAsset, onReady) {
  const photos = new Map(), // assetId -> canvas (unfiltered, small)
    images = new Map(), // sticker images
    filtered = new Tiles(14e6),
    tiles = new Tiles(16e6),
    grounds = new Tiles(6e6),
    loading = new Map();
  let sharp = null, // one larger photo for the opened card
    fontReady = false,
    closed = false;
  loadFont().then(() => {
    fontReady = true;
    if (!closed) onReady();
  });
  const load = (id, sticker) => {
    if (photos.has(id) || images.has(id)) return null;
    if (!loading.has(id))
      loading.set(
        id,
        (async () => {
          const a = await getAsset(id);
          if (!a?.blob)
            throw Error("사진 원본을 찾을 수 없어요. 백업에서 복원해 주세요.");
          const c = await toCanvas(
            a.displayBlob || a.blob,
            sticker ? 800 : 640,
          );
          if (closed) return free(c);
          (sticker ? images : photos).set(id, c);
          onReady();
        })().finally(() => loading.delete(id)),
      );
    return loading.get(id);
  };
  const source = (p, item) => {
    const big = sharp?.id === item.assetId ? sharp.canvas : null,
      raw = big || photos.get(item.assetId),
      filter = filterFor(p, item);
    if (!raw || !filter) return raw;
    return filtered.get(`${item.assetId}|${!!big}|${filter}`, () => {
      const c = makeCanvas(raw.width, raw.height);
      c.getContext("2d", { willReadFrequently: true }).drawImage(raw, 0, 0);
      return applyFilter(c, filter);
    });
  };
  const api = {
    images,
    ground: (p, W, H) =>
      grounds.get(
        [p.look, p.theme, p.background, Math.round(W), Math.round(H)].join("|"),
        () => groundTile(p, W, H),
      ),
    tile(p, item, w, opts = {}) {
      const src = source(p, item),
        key = [
          item.id,
          item.assetId,
          p.look,
          p.theme,
          Math.round(w),
          opts.strip,
          opts.number,
          item.frame,
          filterFor(p, item),
          fontFor(p, item),
          captionFor(p, item),
          item.crop.zoom,
          item.crop.x,
          item.crop.y,
          src?.width || 0,
          src?.height || 0,
          fontReady,
        ].join("|");
      return tiles.get(key, () => cardTile(p, item, src, w, opts));
    },
    photo(c, p, item, size) {
      drawPhoto(c, item, source(p, item), 0, 0, size);
    },
    size: (id) => {
      const c = photos.get(id);
      return c && { width: c.width, height: c.height };
    },
    /** Loads everything a project shows. Resolves when all photos are ready. */
    prepare(p) {
      const stickers = new Set(
        [...(p.stickers || []), ...p.items.flatMap((i) => i.stickers || [])]
          .map((s) => s.assetId)
          .filter(Boolean),
      );
      return Promise.all(
        assetIds(p)
          .map((id) => load(id, stickers.has(id)))
          .filter(Boolean),
      );
    },
    ready: (p) =>
      fontReady && assetIds(p).every((id) => photos.has(id) || images.has(id)),
    async sharpen(id) {
      if (sharp?.id === id) return;
      if (sharp) free(sharp.canvas);
      sharp = null;
      if (!id) return;
      api.wanted = id;
      const a = await getAsset(id);
      if (!a?.blob) return;
      const canvas = await toCanvas(a.displayBlob || a.blob, 1600);
      if (closed || api.wanted !== id) return free(canvas);
      if (sharp) free(sharp.canvas);
      sharp = { id, canvas };
      onReady();
    },
    reset() {
      for (const m of [photos, images]) {
        for (const c of m.values()) free(c);
        m.clear();
      }
      for (const t of [filtered, tiles, grounds]) t.clear();
      if (sharp) free(sharp.canvas);
      sharp = null;
      api.wanted = null;
    },
    close() {
      closed = true;
      api.reset();
    },
  };
  return api;
}
/** One-shot rendering for files: one original in memory at a time. */
export async function createSession(
  p,
  getAsset,
  { width = 1080, signal } = {},
) {
  await loadFont();
  const tiles = new Map(),
    images = new Map(),
    grounds = new Tiles(2e7),
    cut = p.motion === "strip" && isLook2(p),
    height =
      (width * { "9:16": 16, "4:5": 5, "1:1": 1 }[p.ratio]) /
      { "9:16": 9, "4:5": 4, "1:1": 1 }[p.ratio];
  const close = () => {
    for (const m of [tiles, images]) {
      for (const c of m.values()) free(c);
      m.clear();
    }
    grounds.clear();
  };
  try {
    for (const g of timeline(p).groups)
      for (let j = 0; j < g.count; j++) {
        if (signal?.aborted)
          throw new DOMException("취소했어요.", "AbortError");
        const item = p.items[g.offset + j],
          asset = await getAsset(item.assetId);
        if (!asset?.blob)
          throw Error("사진 원본을 찾을 수 없어요. 백업에서 복원해 주세요.");
        const w = Math.ceil(place(p, width, height, g.count, j).w),
          source = await toCanvas(
            asset.displayBlob || asset.blob,
            Math.min(2400, Math.round(w * 1.5 * item.crop.zoom)),
            filterFor(p, item),
          );
        tiles.set(
          item.id,
          cardTile(p, item, source, w, {
            strip: cut,
            number: g.offset + j + 1,
          }),
        );
        free(source);
      }
    for (const s of [
      ...(p.stickers || []),
      ...p.items.flatMap((i) => i.stickers || []),
    ])
      if (s.assetId && !images.has(s.assetId)) {
        const asset = await getAsset(s.assetId);
        if (!asset?.blob) throw Error("스티커 원본을 찾을 수 없어요.");
        images.set(s.assetId, await toCanvas(asset.blob, 1200));
      }
    const assets = {
      images,
      tile: (_, item) => tiles.get(item.id),
      ground: (q, W, H) => grounds.get("g", () => groundTile(q, W, H)),
    };
    return {
      draw(canvas, time = Infinity, { scene = 0 } = {}) {
        drawScene(
          canvas.getContext("2d"),
          p,
          canvas.width,
          canvas.height,
          assets,
          {
            time,
            scene,
          },
        );
      },
      close,
    };
  } catch (e) {
    close();
    throw e;
  }
}
