import {
  THEMES,
  STYLES,
  clamp,
  cropRect,
  frameAt,
  timeline,
  CLEAR,
  place,
  isLook2,
  isCut,
  RING,
  filterFor,
  fontFor,
  captionFor,
  assetIds,
  cardShape,
  light,
} from "./core.js";
import { fontCSS, fontReady, fontsOf, loadFont } from "./fonts.js";
import { applyFilter } from "./filters.js";
import { drawSticker } from "./stickers.js";
import { decode } from "./media.js";
import { NIGHT } from "./nightArt.js";
export { cardShape };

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

const cardColor = (p, item, number) => {
  const { cards, card } = STYLES[p.theme];
  return (
    item.tint || p.tint || (cards ? cards[(number - 1) % cards.length] : card)
  );
};
/** Writing keeps its theme colour until a card colour makes it hard to read. */
const inkOn = (p, item, card) => {
  const ink = STYLES[p.theme].ink;
  if (Math.abs(light(card) - light(ink)) > 0.42) return ink;
  return light(card) > 0.5 ? "#2b2420" : "#fff6e4";
};
function drawPhoto(c, item, source, x, y, w, h = w, radius = 0) {
  c.save();
  c.beginPath();
  if (radius) c.roundRect(x, y, w, h, radius);
  else c.rect(x, y, w, h);
  c.clip();
  if (item.ghost) {
    c.fillStyle = "rgba(128,122,112,.3)";
    c.fillRect(x, y, w, h);
    c.strokeStyle = "rgba(134,126,114,.95)";
    c.lineWidth = w * 0.018;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x + w * 0.42, y + h / 2);
    c.lineTo(x + w * 0.58, y + h / 2);
    c.moveTo(x + w / 2, y + h / 2 - w * 0.08);
    c.lineTo(x + w / 2, y + h / 2 + w * 0.08);
    c.stroke();
    c.restore();
    return;
  }
  c.fillStyle = "#8a8782";
  c.fillRect(x, y, w, h);
  if (source) {
    const r = cropRect(source.width, source.height, w, item.crop, h);
    c.imageSmoothingQuality = "high";
    c.drawImage(source, x + r.x, y + r.y, r.w, r.h);
  }
  c.restore();
}
function drawCaption(c, p, item, ink, x, y, size, max, min = 0.4) {
  const text = captionFor(p, item);
  if (!text) return;
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  let f = size / 1.3;
  do {
    c.font = fontCSS(fontFor(p, item), f);
    f *= 0.95;
  } while (c.measureText(text).width > max && f > (size / 1.3) * min);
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
/** Small half circles bitten out of the edge, like a postage stamp. */
function perforate(c, w, h) {
  const nx = 11,
    q = w / nx,
    ny = Math.round(h / q),
    qy = h / ny,
    r = q * 0.27;
  c.save();
  c.globalCompositeOperation = "destination-out";
  c.beginPath();
  for (let i = 0; i <= nx; i++)
    for (const y of [0, h]) {
      c.moveTo(i * q + r, y);
      c.arc(i * q, y, r, 0, 7);
    }
  for (let i = 1; i < ny; i++)
    for (const x of [0, w]) {
      c.moveTo(x + r, i * qy);
      c.arc(x, i * qy, r, 0, 7);
    }
  c.fill();
  c.restore();
}
/** Rows of coloured squares around the edge, `q` thick. */
function checks(c, x, y, w, h, q, ink) {
  const odd = (v) => Math.floor(v / q / 2) * 2 + 1,
    nx = odd(w),
    ny = odd(h),
    qx = w / nx,
    qy = h / ny;
  c.fillStyle = "#f3e2cd";
  c.beginPath();
  c.rect(x, y, w, h);
  c.rect(x + q, y + q, w - 2 * q, h - 2 * q);
  c.fill("evenodd");
  c.fillStyle = ink;
  for (let i = 0; i < nx; i += 2)
    for (const v of [y, y + h - q]) c.fillRect(x + i * qx, v, qx, q);
  for (let i = 2; i < ny - 1; i += 2)
    for (const v of [x, x + w - q]) c.fillRect(v, y + i * qy, q, qy);
}
/** What a photo booth prints around the photos: the title or date, and small
    frame marks along the film. */
function printed(c, p, q, u, h, ink) {
  const line = p.line || "",
    write = (font, px, room) => {
      do {
        c.font = fontCSS(font, px);
        px *= 0.95;
      } while (c.measureText(line).width > room && px > u * 0.012);
    },
    wedge = (x, y, r, turn) => {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.beginPath();
      c.moveTo(r, 0);
      c.lineTo(-r * 0.7, -r * 0.8);
      c.lineTo(-r * 0.7, r * 0.8);
      c.fill();
      c.restore();
    },
    mark = (text, x, y, turn = 0) => {
      c.save();
      c.translate(x, y);
      c.rotate(turn);
      c.fillText(text, 0, 0);
      c.restore();
    };
  c.save();
  c.fillStyle = ink;
  c.textBaseline = "middle";
  c.textAlign = "center";
  if (q.twin) {
    // Written up the film edge beside each photo, as on a strip of negatives.
    for (let k = 0; k < 2; k++) {
      const x = k * q.twin,
        edge = x + q.left + q.w + (q.twin - q.left - q.w) / 2;
      for (let i = 0; i < q.rows; i++) {
        const y = q.top + i * (q.h + q.gap);
        wedge(x + q.left / 2, y + q.h * 0.16, u * 0.0085, -Math.PI / 2);
        c.font = fontCSS("clean", u * 0.02);
        mark(String(i + 1), edge, y + q.h * 0.93, -Math.PI / 2);
        if (!line) continue;
        write(p.font, u * 0.026, q.h * 0.66);
        mark(line, edge, y + q.h * 0.45, -Math.PI / 2);
      }
    }
    // Where the two prints are cut apart.
    c.globalAlpha = 0.16;
    c.fillRect(q.twin - u * 0.001, 0, u * 0.002, h);
    c.restore();
    return;
  }
  const wide = u - 2 * q.left;
  if (q.step) {
    const y1 = q.top * 0.5,
      y2 = h - q.foot * 0.45;
    c.font = fontCSS("clean", u * 0.024);
    [0.08, 0.36, 0.64, 0.92].forEach((k, i) => {
      const x = q.left + wide * k;
      wedge(x, y1, u * 0.0095, 0);
      mark(String(i + 1), x + u * 0.027, y1);
      mark(String(i + 1), x + u * 0.027, y2);
      wedge(x, y2, u * 0.0095, 0);
    });
    if (line) {
      write(p.font, u * 0.058, q.w * 0.96);
      c.textAlign = "left";
      c.fillText(line, q.left + q.w + q.gap, q.top + q.step * 0.5);
    }
  } else if (line) {
    write(p.font, u * 0.072, wide);
    c.fillText(line, u / 2, q.top - u * 0.085);
  }
  c.restore();
}
/** The paper that several photos are printed on, with its line of writing. */
function drawSheet(c, p, { cx, cy, u, e, tall, film, full }, angle, W) {
  const card = p.tint || STYLES[p.theme].card,
    ink = inkOn(p, null, card),
    q = e * u,
    h = tall * u;
  c.translate(cx, cy);
  c.rotate(angle);
  c.translate(-u / 2, -h / 2);
  c.save();
  shadow(c, p, u, W);
  c.fillStyle = card;
  c.fillRect(-q, -q, u + 2 * q, h + 2 * q);
  c.restore();
  if (full && !full.twin && STYLES[p.theme].family === "check")
    checks(c, 0, 0, u, h, u * 0.05, STYLES[p.theme].ink);
  if (q) checks(c, -q, -q, u + 2 * q, h + 2 * q, q, STYLES[p.theme].ink);
  paper(c, u, h, 0.16, u / 420);
  if (film) {
    const [w, y, t] = film,
      m = 0.012;
    c.fillStyle = "#15110f";
    c.fillRect(
      ((1 - w) / 2 - m) * u,
      (y - m) * u,
      (w + 2 * m) * u,
      (t + 2 * m) * u,
    );
  }
  if (full) return printed(c, p, full, u, h, ink);
  if (!p.line) return;
  c.fillStyle = ink;
  c.textAlign = "center";
  c.textBaseline = "middle";
  let f = u * (film ? 0.075 : 0.1);
  do {
    c.font = fontCSS(p.font, f);
    f *= 0.95;
  } while (c.measureText(p.line).width > u * 0.8 && f > u * 0.03);
  c.fillText(p.line, u / 2, h - u * (film ? 0.1 : 0.135), u * 0.86);
}
function base(c, style, card, w, h) {
  const { family } = style;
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
  } else if (family === "check") {
    paper(c, w, h, 0.16, w / 420);
    checks(c, 0, 0, w, h, w * RING * 0.9, style.ink);
  } else if (family === "slim" || family === "stamp") {
    specks(c, w, h, "rgba(90,70,40,.06)", 180, Math.max(1, w / 180));
    if (family === "stamp") perforate(c, w, h);
  } else if (family === "postcard") {
    specks(c, w, h, "rgba(90,70,40,.08)", 160, Math.max(1, w / 180));
    c.strokeStyle =
      light(card) > 0.5 ? "rgba(60,50,40,.3)" : "rgba(255,255,255,.4)";
    c.lineWidth = w * 0.004;
    c.beginPath();
    for (const y of [0.655, 0.705]) {
      c.moveTo(w * 0.7, w * y);
      c.lineTo(w * 0.95, w * y);
    }
    c.stroke();
  } else if (family === "film") {
    c.fillStyle = light(card) > 0.5 ? "#2b2420" : "#d8d5cc";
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
    [bx, by, bs, bt] = shape.box;
  if (!isLook2(p)) {
    const t = THEMES[p.theme];
    c.fillStyle = t.frame;
    c.fillRect(0, 0, w, h);
    drawPhoto(c, item, source, w * bx, w * by, w * bs, w * bt);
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
    { family } = style,
    card = cardColor(p, item, number),
    ink = inkOn(p, item, strip ? p.tint || style.card : card),
    round = ["cherry", "party"].includes(family)
      ? w * 0.043
      : family === "slim" || family === "postcard"
        ? w * 0.012
        : 0;
  if (strip) {
    drawPhoto(c, item, source, w * bx, w * by, w * bs, w * bt, round);
    if (shape.text)
      drawCaption(c, p, item, ink, w / 2, w * shape.text, w * 0.12, w * 0.8);
    return;
  }
  if (!item.frame || family === "bare") {
    drawPhoto(c, item, source, w * bx, w * by, w * bs, w * bt, w * 0.014);
    return;
  }
  base(c, style, card, w, h);
  drawPhoto(c, item, source, w * bx, w * by, w * bs, w * bt, round);
  if (family === "stamp") {
    c.strokeStyle = ink;
    c.globalAlpha = 0.5;
    c.lineWidth = w * 0.005;
    c.strokeRect(w * 0.085, w * 0.085, w * 0.83, h - w * 0.17);
    c.globalAlpha = 1;
  }
  if (family === "film") {
    c.fillStyle = "#e29a3f";
    c.font = `600 ${w * 0.04}px monospace`;
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.fillText(`${number}A`, w * 0.07, w * 1.06);
    drawCaption(c, p, item, ink, w * 0.54, w * shape.text, w * 0.125, w * 0.72);
  } else if (family === "postcard")
    drawCaption(c, p, item, ink, w * 0.37, w * shape.text, w * 0.085, w * 0.6);
  else
    drawCaption(
      c,
      p,
      item,
      ink,
      w / 2,
      w * shape.text,
      w * (family === "slim" ? 0.125 : family === "stamp" ? 0.1 : 0.15),
      w * (family === "stamp" ? 0.74 : 0.84),
    );
  if (family === "travel")
    tape(c, w, w * 0.5, rnd(number) * 0.18 - 0.09, "rgba(226,205,150,.88)");
  if (family === "tape")
    tape(c, w, w * 0.5, rnd(number) * 0.2 - 0.1, "rgba(240,226,184,.86)");
}
/** Light through a window with leaves in front, laid over the page colour.
    It is drawn very small and enlarged, which softens it on every browser. */
function sun(c, bg, W, H) {
  const small = document.createElement("canvas"),
    w = (small.width = 72),
    h = (small.height = Math.max(24, Math.round((72 * H) / W))),
    s = small.getContext("2d"),
    pale = light(bg) > 0.8,
    dark = light(bg) < 0.35,
    k = Math.max(w, h * 0.8) / 72;
  s.fillStyle = bg;
  s.fillRect(0, 0, w, h);
  // The room falls off into shade away from the window.
  const fall = s.createLinearGradient(w, 0, 0, h);
  fall.addColorStop(0, `rgba(255,240,214,${dark ? 0.1 : 0.22})`);
  fall.addColorStop(0.45, "rgba(255,240,214,0)");
  fall.addColorStop(1, `rgba(24,20,34,${pale ? 0.1 : dark ? 0.34 : 0.2})`);
  s.fillStyle = fall;
  s.fillRect(0, 0, w, h);
  s.save();
  s.translate(w * 0.56, h * 0.42);
  s.transform(1, 0.2, -0.46, 1, 0, 0);
  s.scale(k, k);
  s.fillStyle = `rgba(255,238,206,${pale ? 0.75 : dark ? 0.2 : 0.42})`;
  for (let x = 0; x < 2; x++)
    for (let y = 0; y < 3; y++) s.fillRect(-25 + x * 27, -44 + y * 31, 24, 28);
  s.restore();
  s.strokeStyle = s.fillStyle = `rgba(30,26,40,${pale ? 0.07 : 0.13})`;
  for (const [x, y, a, n] of [
    [w * 1.02, h * 0.02, 2.5, 7],
    [w * 0.98, h * 0.3, 2.9, 6],
  ]) {
    s.save();
    s.translate(x, y);
    s.rotate(a);
    s.scale(k, k);
    s.lineWidth = 1;
    s.beginPath();
    s.moveTo(0, 0);
    s.lineTo(n * 7, 0);
    s.stroke();
    for (let i = 1; i < n; i++)
      for (const d of [-1, 1]) {
        s.beginPath();
        s.ellipse(i * 7, d * 5, 6.4, 2.1, d * 0.8, 0, 7);
        s.fill();
      }
    s.restore();
  }
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = "high";
  // Twice: once to a middle size, so the enlargement shows no squares.
  const mid = document.createElement("canvas");
  mid.width = w * 5;
  mid.height = h * 5;
  const m = mid.getContext("2d");
  m.imageSmoothingQuality = "high";
  m.drawImage(small, 0, 0, mid.width, mid.height);
  c.drawImage(mid, 0, 0, W, H);
  specks(c, W, H, "rgba(255,255,255,.09)", 900, Math.max(0.6, W / 700));
  specks(c, W, H, "rgba(40,30,30,.05)", 900, Math.max(0.6, W / 700));
}
/** Patterned papers. The page colour stays the one people picked. */
function pattern(c, id, bg, W, H) {
  const pale = light(bg) > 0.8,
    soft = pale ? "rgba(120,90,60,.13)" : "rgba(255,255,255,.2)";
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  if (id === "sun") sun(c, bg, W, H);
  else if (NIGHT[id]) NIGHT[id](c, W, H);
  else if (id === "stripe") {
    const q = W / 13;
    c.fillStyle = pale ? "rgba(190,150,110,.28)" : "rgba(255,252,244,.82)";
    for (let i = 0; i < 13; i += 2) c.fillRect(i * q, 0, q, H);
  } else if (id === "check") {
    const q = W / 14;
    c.fillStyle = "#fff8ec";
    c.fillRect(0, 0, W, H);
    c.fillStyle = pale ? "#d9c3a2" : bg;
    c.globalAlpha = 0.5;
    for (let x = 0; x < W; x += q * 2) c.fillRect(x, 0, q, H);
    for (let y = 0; y < H; y += q * 2) c.fillRect(0, y, W, q);
    c.globalAlpha = 1;
  } else if (id === "tile") {
    const n = 6,
      q = W / n,
      ink = pale ? "#b98a62" : bg;
    c.fillStyle = "#f8f4e8";
    c.fillRect(0, 0, W, H);
    c.fillStyle = c.strokeStyle = ink;
    for (let y = 0; y < H / q; y++)
      for (let x = 0; x < n; x++) {
        c.save();
        c.translate((x + 0.5) * q, (y + 0.5) * q);
        c.scale(q / 100, q / 100);
        for (let k = 0; k < 4; k++) {
          c.rotate(Math.PI / 2);
          c.beginPath(); // corner fan, leaf, and the ring between tiles
          c.moveTo(50, 50);
          c.arc(50, 50, 19, Math.PI, Math.PI * 1.5);
          c.fill();
          c.beginPath();
          c.arc(50, 50, 27, Math.PI, Math.PI * 1.5);
          c.lineWidth = 3;
          c.stroke();
          c.beginPath();
          c.moveTo(0, -4);
          c.bezierCurveTo(16, -14, 13, -32, 0, -44);
          c.bezierCurveTo(-13, -32, -16, -14, 0, -4);
          c.fill();
        }
        c.fillStyle = "#f2c14e";
        c.beginPath();
        c.arc(0, 0, 7, 0, 7);
        c.fill();
        c.fillStyle = ink;
        c.globalAlpha = 0.28;
        c.lineWidth = 1;
        c.strokeRect(-50, -50, 100, 100);
        c.restore();
      }
  } else if (id === "dot") {
    const q = W / 11;
    c.fillStyle = pale ? "rgba(190,120,90,.35)" : "rgba(255,252,244,.78)";
    c.beginPath();
    for (let y = 0, r = 0; y < H + q; y += q * 0.86, r++)
      for (let x = r % 2 ? q / 2 : 0; x < W + q; x += q) {
        c.moveTo(x + q * 0.16, y);
        c.arc(x, y, q * 0.16, 0, 7);
      }
    c.fill();
  } else if (id === "grid") {
    const q = W / 18;
    c.strokeStyle = pale ? "rgba(70,90,130,.24)" : "rgba(255,255,255,.24)";
    c.lineWidth = Math.max(0.5, W * 0.0016);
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
  } else specks(c, W, H, soft, 700, Math.max(1, W / 360));
}
/** One's own photo behind everything, soft and a little darker. */
function behind(c, source, W, H) {
  const w = 96,
    h = Math.round((w * H) / W),
    small = makeCanvas(w, h),
    mid = makeCanvas(w * 4, h * 4),
    k = Math.max(w / source.width, h / source.height),
    s = small.getContext("2d"),
    m = mid.getContext("2d");
  for (const x of [s, m, c]) x.imageSmoothingQuality = "high";
  s.drawImage(
    source,
    (w - source.width * k) / 2,
    (h - source.height * k) / 2,
    source.width * k,
    source.height * k,
  );
  m.drawImage(small, 0, 0, mid.width, mid.height);
  c.drawImage(mid, 0, 0, W, H);
  c.fillStyle = "rgba(24,20,26,.2)";
  c.fillRect(0, 0, W, H);
  free(small);
  free(mid);
}
function drawGround(c, p, W, H, source) {
  const u = W / 1080;
  if (!isLook2(p)) {
    c.fillStyle = p.background || THEMES[p.theme].paper;
    c.fillRect(0, 0, W, H);
    paper(c, W, H, 0.13, u);
    return;
  }
  const s = STYLES[p.theme],
    dot = Math.max(1, u * 3),
    paperId = p.pattern || s.pattern;
  if (paperId === "photo" && source) return behind(c, source, W, H);
  if (paperId) return pattern(c, paperId, p.background || s.bg, W, H);
  c.fillStyle = p.background || s.bg;
  c.fillRect(0, 0, W, H);
  if (s.family === "travel") {
    c.strokeStyle = p.background
      ? light(p.background) > 0.6
        ? "rgba(70,52,28,.17)"
        : "rgba(255,255,255,.12)"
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
let fading = null; // the scene on its way out
/**
 * Draws a scene at the context's current origin and returns photo positions.
 * `assets` supplies tile(), ground() and images so callers control caching.
 * `glide` moves photos from earlier places; `lift` carries one under a finger.
 */
export function drawScene(
  c,
  p,
  W,
  H,
  assets,
  { scene = 0, time = Infinity, skip = -1, glide = null, lift = null } = {},
) {
  const groups = timeline(p).groups,
    f = Number.isFinite(time)
      ? frameAt(p, time)
      : { ...groups[clamp(scene, 0, groups.length - 1)], localTime: Infinity },
    hits = [];
  c.drawImage(assets.ground(p, W, H), 0, 0);
  if (!f.count) return hits;
  // The scene before fades out first, and the last one at the very end. So
  // nothing vanishes in one frame, and a repeating video has no seam.
  const at = groups.findIndex((g) => g.offset === f.offset),
    moving = Number.isFinite(f.localTime),
    left = moving ? (f.duration - f.localTime) * p.speed : Infinity,
    ending = at === groups.length - 1 && left < CLEAR,
    fade = ending
      ? 1 - left / CLEAR
      : moving && at
        ? (f.localTime * p.speed) / CLEAR
        : 1;
  if (fade < 1) {
    const m = c.getTransform(),
      k = Math.hypot(m.a, m.b) || 1,
      w = Math.round(W * k),
      h = Math.round(H * k);
    fading ||= makeCanvas(w, h);
    if (fading.width !== w) fading.width = w;
    if (fading.height !== h) fading.height = h;
    const x = fading.getContext("2d");
    x.setTransform(w / W, 0, 0, h / H, 0, 0);
    drawScene(x, p, W, H, assets, { scene: ending ? at : at - 1 });
    c.save();
    c.globalAlpha = 1 - fade * fade * (3 - 2 * fade);
    c.drawImage(fading, 0, 0, W, H);
    c.restore();
  }
  const items = p.items.slice(f.offset, f.offset + f.count),
    strip = p.motion === "strip",
    look2 = isLook2(p);
  const appear = (j) =>
    ending
      ? 0
      : moving
        ? clamp(
            (f.localTime * p.speed - (at ? CLEAR : 0) - j * 0.68) / 0.52,
            0,
            1,
          )
        : 1;
  if (strip && !look2 && !ending) {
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
      c.fillStyle = p.tint || STYLES[p.theme].card;
      shadow(c, p, g.w, W);
      c.fillRect(-g.w / 2, -h / 2 + g.w * 0.03, g.w, h);
      c.restore();
    });
  const cut = isCut(p),
    first = place(p, W, H, f.count, 0);
  // A page that is all paper is there from the start.
  if (first.sheet && (appear(0) || first.sheet.full)) {
    c.save();
    c.globalAlpha = first.sheet.full ? 1 : Math.min(1, appear(0) * 1.6);
    drawSheet(c, p, first.sheet, first.angle, W);
    c.restore();
  }
  const drawItem = (item, j) => {
    const index = f.offset + j,
      g = place(p, W, H, f.count, j),
      h = g.w * cardShape(p, item, cut).h;
    hits.push({
      index,
      x: g.x,
      y: g.y,
      w: g.w,
      h,
      angle: g.angle,
      twin: g.twin || 0,
    });
    const a = appear(j);
    if (!a || index === skip) return;
    const k = Math.pow(1 - a, 3);
    // The strip that is printed twice shows every photo twice.
    for (const dx of g.twin ? [0, g.twin] : [0]) {
      c.save();
      c.globalAlpha = Math.min(1, a * 2);
      let { x, y, angle } = g,
        size = 1 + k * 0.07;
      if (glide) {
        const q = glide.from.get(item.id),
          t = glide.k;
        if (q) {
          x = q.x * W + (x - q.x * W) * t;
          y = q.y * H + (y - q.y * H) * t;
          angle = q.angle + (angle - q.angle) * t;
          size = (q.w * W + (g.w - q.w * W) * t) / g.w;
        } else {
          size = 0.6 + 0.4 * t;
          c.globalAlpha = clamp(t * 1.6, 0, 1);
        }
      }
      if (lift?.index === index) {
        x += lift.dx * W;
        y += lift.dy * H;
        angle *= 1 - lift.k;
        size *= 1 + 0.1 * lift.k;
      } else if (lift?.over === index) size *= 1 - 0.07 * lift.k;
      if (item.ghost) c.globalAlpha *= 0.62;
      c.translate(x + dx, y - k * H * 0.065);
      c.rotate(angle - k * 0.13);
      c.scale(size, size);
      const tile = assets.tile(p, item, g.w, {
          strip: cut,
          number: index + 1,
          shade: !cut,
        }),
        edge = tile.edge || 0;
      c.drawImage(
        tile,
        -g.w / 2 - edge * g.w,
        -h / 2 - edge * g.w,
        g.w * (1 + 2 * edge),
        h + 2 * edge * g.w,
      );
      c.translate(-g.w / 2, -h / 2);
      for (const s of item.stickers || [])
        drawSticker(c, s, g.w, h, assets.images);
      c.restore();
    }
  };
  items.forEach((item, j) => {
    if (lift?.index !== f.offset + j) drawItem(item, j);
  });
  if (lift && items[lift.index - f.offset]) {
    drawItem(items[lift.index - f.offset], lift.index - f.offset);
    hits.sort((m, n) => m.index - n.index);
  }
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
const groundTile = (p, W, H, source) => {
  const c = makeCanvas(W, H);
  drawGround(c.getContext("2d"), p, c.width, c.height, source);
  return c;
};
const EDGE = 0.09; // room for the shadow around a card, by card width
const cardTile = (p, item, source, w, opts) => {
  const c = makeCanvas(w, w * cardShape(p, item, opts.strip).h);
  drawCard(c.getContext("2d"), p, item, source, c.width, opts);
  if (!opts.shade) return c;
  // The shadow is drawn once with the card, so moving cards stays cheap.
  const e = Math.round(c.width * EDGE),
    s = makeCanvas(c.width + 2 * e, c.height + 2 * e),
    x = s.getContext("2d");
  shadow(x, p, c.width, c.width * 2.4);
  x.drawImage(c, e, e);
  free(c);
  s.edge = e / (s.width - 2 * e);
  return s;
};
async function toCanvas(blob, max, filter) {
  const image = await decode(blob, max),
    c = makeCanvas(image.width, image.height);
  c.getContext("2d", { willReadFrequently: !!filter }).drawImage(image, 0, 0);
  free(image);
  return applyFilter(c, filter);
}
/** Live drawing for the editor: photos decode once and stay for the project. */
export function createPreview(getAsset, onReady) {
  const photos = new Map(), // assetId -> canvas (unfiltered, small)
    images = new Map(), // sticker images
    filtered = new Tiles(14e6),
    tiles = new Tiles(16e6),
    grounds = new Tiles(6e6),
    loading = new Map();
  let sharp = null, // one larger photo for the opened card
    closed = false;
  const letters = (p) => {
    const missing = fontsOf(p).filter((id) => !fontReady(id));
    if (missing.length)
      Promise.all(missing.map(loadFont)).then(() => !closed && onReady());
    return !missing.length;
  };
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
    letters,
    ground(p, W, H) {
      const id = p.pattern === "photo" && p.items[0]?.assetId,
        source = id && photos.get(id);
      return grounds.get(
        [
          source ? id : "",
          p.look,
          p.theme,
          p.background,
          p.pattern,
          Math.round(W),
          Math.round(H),
        ].join("|"),
        () => groundTile(p, W, H, source),
      );
    },
    tile(p, item, w, opts = {}) {
      const src = source(p, item),
        key = [
          item.id,
          item.assetId,
          p.look,
          p.theme,
          Math.round(w),
          opts.strip && cardShape(p, item, true).h.toFixed(3),
          opts.shade,
          opts.number,
          item.ghost,
          item.tint || p.tint,
          item.frame,
          filterFor(p, item),
          fontFor(p, item),
          captionFor(p, item),
          item.crop.zoom,
          item.crop.x,
          item.crop.y,
          src?.width || 0,
          src?.height || 0,
          fontReady(fontFor(p, item)),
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
      letters(p);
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
      letters(p) && assetIds(p).every((id) => photos.has(id) || images.has(id)),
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
    reset(keep = []) {
      for (const m of [photos, images])
        for (const [id, c] of [...m])
          if (!keep.includes(id)) {
            free(c);
            m.delete(id);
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
  await Promise.all(fontsOf(p).map(loadFont));
  const tiles = new Map(),
    images = new Map(),
    grounds = new Tiles(2e7),
    cut = isCut(p),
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
            shade: !cut,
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
    let back = null;
    if (p.pattern === "photo") {
      const asset = await getAsset(p.items[0].assetId);
      back = await toCanvas(asset.displayBlob || asset.blob, 640);
    }
    const assets = {
      images,
      tile: (_, item) => tiles.get(item.id),
      ground: (q, W, H) => grounds.get("g", () => groundTile(q, W, H, back)),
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
