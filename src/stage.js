import { S, app } from "./state.js";
import {
  STYLES,
  RATIOS,
  clamp,
  cropRect,
  isLook2,
  timeline,
  sceneOf,
} from "./core.js";
import { cardShape, drawScene } from "./render.js";
import { drawSticker } from "./stickers.js";

/* The live canvas: what you see is drawn by the same code as saved files, and
   photos, captions and stickers are edited directly on it. */

const ACCENT = "#9ab5cd";
export const THEME_IDS = Object.keys(STYLES);
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const ease = (t) => 1 - Math.pow(1 - t, 3.2);
const ratio = (p) => RATIOS[p.ratio][0] / RATIOS[p.ratio][1];
const isCut = (p) => p.motion === "strip" && isLook2(p);

let hits = [],
  z = 0, // 0 whole piece, 1 opened card
  zi = -1,
  dx = 0,
  g = null,
  touching = false,
  raf = 0,
  flyRaf = 0,
  playRaf = 0,
  introRaf = 0,
  time = Infinity,
  loopTime = 0,
  introTime = 0,
  gesture = 0;
const pointers = new Map();
let preview;
export const setPreview = (p) => (preview = p);

/* ---- geometry (CSS pixels) ---- */
const rect = (W, H) => {
  const r = ratio(S.p),
    w = Math.min(W - 56, (H - 16) * r);
  return { w, h: w / r, x: (W - w) / 2, y: (H - w / r) / 2 };
};
const cardBox = (W, H, i = S.focus) => {
  const shape = cardShape(S.p, S.p.items[i], isCut(S.p)),
    w = Math.min(W * 0.86, (H * 0.95) / shape.h, 460),
    h = w * shape.h;
  return { w, h, x: (W - w) / 2, y: (H - h) / 2, shape };
};
const base = (W, H) => (S.focus >= 0 ? cardBox(W, H) : rect(W, H));
export const stickers = (p = S.p) =>
  S.focus >= 0 ? (p.items[S.focus].stickers ||= []) : (p.stickers ||= []);
export const selected = () => S.p && stickers().find((s) => s.id === S.sel);
const selBox = (W, H) => {
  const q = S.route === "edit" && selected();
  if (!q) return null;
  const B = base(W, H);
  return {
    q,
    cx: B.x + q.x * B.w,
    cy: B.y + q.y * B.h,
    b: Math.max(24, q.size * B.w * 0.56),
    r: q.rotation || 0,
  };
};
/** The neighbours a sideways swipe leads to: themes or scenes. */
function pane(k) {
  if (S.sheet === "theme") {
    const id = THEME_IDS[THEME_IDS.indexOf(S.p.theme) + k];
    return id ? [k ? { ...S.p, theme: id } : S.p, S.scene] : null;
  }
  const n = S.scene + k;
  return n >= 0 && n < timeline(S.p).groups.length ? [S.p, n] : null;
}
/* ---- painting ---- */
const ring = (c, x, y, w, h, u) => {
  c.strokeStyle = "rgba(21,23,25,.8)";
  c.lineWidth = 4 * u;
  c.strokeRect(x, y, w, h);
  c.strokeStyle = ACCENT;
  c.lineWidth = 2 * u;
  c.strokeRect(x, y, w, h);
};
function stage(c, W, H, u) {
  const R = rect(W, H),
    px = (n) => n * u;
  for (const k of [-1, 1, 0]) {
    const q = pane(k);
    if (!q || (S.focus >= 0 && k)) continue;
    c.save();
    c.translate(px(R.x + k * (R.w + 12) + dx), px(R.y));
    c.beginPath();
    c.roundRect(0, 0, px(R.w), px(R.h), px(6));
    c.clip();
    const h = drawScene(c, q[0], px(R.w), px(R.h), preview, {
      scene: q[1],
      time: k || !S.playing ? Infinity : time,
      skip: k || !z ? -1 : zi,
    });
    if (k) {
      c.fillStyle = "rgba(21,23,25,.45)";
      c.fillRect(0, 0, px(R.w), px(R.h));
    } else
      hits = h.map((v) => ({
        ...v,
        x: v.x / u,
        y: v.y / u,
        w: v.w / u,
        h: v.h / u,
      }));
    c.restore();
  }
  if (S.sheet === "bg")
    ring(c, px(R.x + 1), px(R.y + 1), px(R.w - 2), px(R.h - 2), u);
  const item = S.p.items[zi];
  if (z > 0 && item) {
    c.fillStyle = `rgba(21,23,25,${0.86 * z})`;
    c.fillRect(0, 0, px(W), px(H));
    const G = cardBox(W, H, zi),
      cut = isCut(S.p),
      from = hits.find((v) => v.index === zi) || {
        x: R.w / 2,
        y: R.h / 2,
        w: R.w * 0.4,
        angle: 0,
      },
      mix = (a, b) => a + (b - a) * z,
      w = px(mix(from.w, G.w)),
      h = w * G.shape.h;
    c.save();
    c.translate(
      px(mix(R.x + from.x, G.x + G.w / 2)),
      px(mix(R.y + from.y, G.y + G.h / 2)),
    );
    c.rotate(from.angle * (1 - z));
    c.translate(-w / 2, -h / 2);
    if (cut) {
      c.fillStyle = STYLES[S.p.theme].card;
      c.fillRect(0, 0, w, h);
    }
    c.drawImage(
      preview.tile(S.p, item, px(G.w), { strip: cut, number: zi + 1 }),
      0,
      0,
      w,
      h,
    );
    for (const s of item.stickers || [])
      drawSticker(c, s, w, h, preview.images);
    if (touching && z === 1) {
      const [bx, by, bs] = G.shape.box.map((n) => n * w);
      c.strokeStyle = "rgba(255,255,255,.6)";
      c.lineWidth = u;
      c.beginPath();
      for (const n of [1, 2]) {
        c.moveTo(bx + (bs * n) / 3, by);
        c.lineTo(bx + (bs * n) / 3, by + bs);
        c.moveTo(bx, by + (bs * n) / 3);
        c.lineTo(bx + bs, by + (bs * n) / 3);
      }
      c.stroke();
    }
    if (S.sheet === "text" && G.shape.text) {
      const top = (G.shape.box[1] + G.shape.box[2]) * w + px(4);
      ring(c, w * 0.07, top, w * 0.86, Math.min(h - top - px(6), w * 0.2), u);
    }
    c.restore();
  }
  const b = selBox(W, H);
  if (!b) return;
  c.save();
  c.scale(u, u);
  c.translate(b.cx, b.cy);
  c.rotate(b.r);
  ring(c, -b.b, -b.b, b.b * 2, b.b * 2, 1);
  for (const q of [-1, 1]) {
    const x = q * b.b;
    c.fillStyle = "#fff";
    c.shadowColor = "rgba(0,0,0,.4)";
    c.shadowBlur = 5 * u;
    c.beginPath();
    c.arc(x, x, 13, 0, 7);
    c.fill();
    c.shadowColor = "transparent";
    c.strokeStyle = "#1d1a26";
    c.lineWidth = 2;
    c.lineCap = "round";
    c.stroke(
      new Path2D(
        q < 0
          ? `M${x - 4} ${x - 4}l8 8M${x + 4} ${x - 4}l-8 8`
          : `M${x - 5} ${x - 5}l10 10M${x - 5} ${x - 1}v-4h4M${x + 5} ${x + 1}v4h-4`,
      ),
    );
  }
  c.restore();
}
const CUTS = [0, 0.4, 0.85, 1.15, 1.35, 1.45, 1.55, 1.65, 1.75];
/** Opening reel: example photos flick past, then settle into three pieces. */
function reel(c, W, H, k) {
  const t = S.introDone ? 9 : introTime,
    p = S.sample,
    n = p.items.length;
  c.fillStyle = "#151719";
  c.fillRect(0, 0, W, H);
  if (t < 1.85) {
    const at = CUTS.filter((v) => v <= t).length - 1,
      side = Math.max(W, H);
    c.translate((W - side) / 2, (H - side) / 2);
    preview.photo(c, p, p.items[(at * 5 + 4) % n], side);
    return;
  }
  const u = t - 1.85,
    room = H - 200 * k, // the title and button sit below
    w = Math.min(W * 0.62, H * 0.36, (room * 9) / 16),
    h = (w * 16) / 9,
    fan = ease(clamp((u - 1.5) / 0.6, 0, 1));
  [
    ["noir", "strip", -1],
    ["travel", "scatter", 1],
    ["cherry", "scatter", 0],
  ].forEach(([theme, motion, side], i) => {
    if (i > u / 0.5) return;
    const a = side * fan,
      s = 1 - Math.abs(a) * 0.1;
    c.save();
    c.translate(
      W / 2 + a * w * 0.47,
      Math.min(H * 0.42, room / 2 + 8 * k) + Math.abs(a) * w * 0.1,
    );
    c.rotate(a * 0.16);
    c.scale(s, s);
    c.shadowColor = "rgba(0,0,0,.5)";
    c.shadowBlur = w * 0.11;
    c.shadowOffsetY = w * 0.05;
    c.fillStyle = "#000";
    c.fillRect(-w / 2, -h / 2, w, h);
    c.shadowColor = "transparent";
    c.translate(-w / 2, -h / 2);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    drawScene(c, { ...p, theme, motion }, w, h, preview);
    c.restore();
  });
}
/** A few photos are enough to tell looks apart in a small picture. */
const sampleOf = (p, change) => {
  const start = timeline(p).groups[S.scene]?.offset || 0;
  return {
    ...p,
    stickers: [],
    ...change,
    items: p.items.slice(start, start + 6),
  };
};
function mini(c, kind, a, W, H) {
  const p = S.p,
    item = p?.items[Math.max(0, S.focus)];
  if (kind === "demo") drawScene(c, S.sample, W, H, preview);
  else if (kind === "item") p.items[a] && preview.photo(c, p, p.items[a], W);
  else if (kind === "look") preview.photo(c, p, { ...item, filter: a }, W);
  else if (kind === "layout")
    drawScene(c, sampleOf(p, { motion: a }), W, H, preview);
  else if (kind === "theme")
    drawScene(c, sampleOf(p, { theme: a }), W, H, preview);
  else if (kind === "frame") {
    const q = { ...item, frame: a === "1", stickers: [] },
      shape = cardShape(p, q),
      w = Math.min(W * 0.8, (H * 0.9) / shape.h);
    c.drawImage(preview.ground(p, W, H), 0, 0);
    c.drawImage(
      preview.tile(p, q, w, { number: Math.max(0, S.focus) + 1 }),
      (W - w) / 2,
      (H - w * shape.h) / 2,
    );
  }
}
let revision = 0;
export function paint() {
  revision++;
  schedule();
}
function schedule() {
  raf ||= requestAnimationFrame(() => {
    raf = 0;
    draw();
  });
}
function draw() {
  if (!preview) return;
  const k = Math.min(3, Math.max(1, devicePixelRatio || 1));
  for (const cv of document.querySelectorAll("canvas[data-t]")) {
    const [kind, arg] = cv.dataset.t.split("|"),
      live = ["stage", "reel", "loop"].includes(kind);
    if (!live && (g || S.playing || flyRaf)) continue;
    const W = Math.round(cv.clientWidth * k),
      H = Math.round(cv.clientHeight * k);
    if (!W || !H || (!S.p && ["stage", "loop"].includes(kind)) || !S.sample)
      continue;
    const sig = `${revision}|${cv.dataset.t}|${W}|${H}`;
    if (!live && cv.sig === sig) continue;
    cv.sig = sig;
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    const c = cv.getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    if (kind === "stage") stage(c, cv.clientWidth, cv.clientHeight, k);
    else if (kind === "reel") reel(c, W, H, k);
    else if (kind === "loop")
      drawScene(c, S.p, W, H, preview, { time: loopTime });
    else mini(c, kind, arg, W, H);
    c.restore();
    if (kind === "stage") cv.dataset.ready = String(preview.ready(S.p));
  }
}
/* ---- motion ---- */
export function showIntro() {
  cancelAnimationFrame(introRaf);
  S.introDone = still();
  app.render();
  if (S.introDone) return;
  const t0 = performance.now(),
    step = (n) => {
      if (S.route !== "intro" || S.introDone) return;
      introTime = Math.max(0, (n - t0) / 1000);
      if (introTime > 4.1) {
        S.introDone = true;
        app.render();
        return;
      }
      schedule();
      introRaf = requestAnimationFrame(step);
    };
  introTime = 0;
  introRaf = requestAnimationFrame(step);
}
export function stop() {
  cancelAnimationFrame(playRaf);
  S.playing = false;
  time = Infinity;
}
export function play() {
  if (S.playing) {
    stop();
    app.render();
    return;
  }
  Object.assign(S, { playing: true, sheet: "", sel: null, scene: 0 });
  const t0 = performance.now(),
    step = (n) => {
      if (!S.playing || S.route !== "edit") return;
      const t = timeline(S.p);
      time = Math.max(0, (n - t0) / 1000);
      if (time >= t.duration) {
        stop();
        app.render();
        return;
      }
      const scene = Math.max(
        0,
        t.groups.findLastIndex((v) => v.start <= time),
      );
      if (scene !== S.scene) {
        S.scene = scene;
        app.render();
      }
      schedule();
      playRaf = requestAnimationFrame(step);
    };
  time = 0;
  app.render();
  playRaf = requestAnimationFrame(step);
}
/** Repeats the piece inside the save sheet while a file is being made. */
export function loop() {
  cancelAnimationFrame(playRaf);
  if (still()) loopTime = Infinity;
  const t0 = performance.now(),
    step = (n) => {
      if (!document.querySelector('canvas[data-t="loop"]')) return;
      loopTime = Math.max(0, ((n - t0) / 1000) % timeline(S.p).duration);
      schedule();
      playRaf = requestAnimationFrame(step);
    };
  if (!still()) playRaf = requestAnimationFrame(step);
  else schedule();
}
function fly(to) {
  cancelAnimationFrame(flyRaf);
  flyRaf = 0;
  if (still()) {
    z = to;
    paint();
    return;
  }
  const from = z,
    t0 = performance.now(),
    step = (n) => {
      const t = clamp((n - t0) / 440, 0, 1);
      z = from + (to - from) * ease(t);
      flyRaf = t < 1 ? requestAnimationFrame(step) : 0;
      if (flyRaf) schedule();
      else paint();
    };
  flyRaf = requestAnimationFrame(step);
}
export function openCard(i, sheet = "") {
  const was = S.focus;
  stop();
  Object.assign(S, { focus: i, sheet, sel: null, scene: sceneOf(S.p, i) });
  if (S.coach) app.seenCoach();
  zi = i;
  if (was < 0) {
    z = 0.001;
    fly(1);
  } else z = 1;
  preview.sharpen(S.p.items[i].assetId).catch(() => {});
  app.render();
}
export function closeCard() {
  Object.assign(S, { focus: -1, sheet: "", sel: null });
  fly(0);
  preview.sharpen(null);
  app.render();
}
/** Forgets zoom and gestures when another piece opens or a card disappears. */
export function reset() {
  stop();
  cancelAnimationFrame(flyRaf);
  flyRaf = 0;
  g = null;
  pointers.clear();
  dx = 0;
  z = S.focus >= 0 ? 1 : 0;
  zi = S.focus;
}
export function step(k) {
  if (!pane(k)) return;
  if (S.sheet === "theme")
    app.edit((p) => (p.theme = THEME_IDS[THEME_IDS.indexOf(p.theme) + k]));
  else {
    stop();
    S.scene += k;
    app.render();
  }
}
/* ---- fingers ---- */
const point = (e, el) => {
  const r = el.getBoundingClientRect();
  return {
    x: e.clientX - r.left,
    y: e.clientY - r.top,
    W: el.clientWidth,
    H: el.clientHeight,
  };
};
function hit({ x, y, W, H }) {
  const B = base(W, H),
    b = selBox(W, H);
  if (b)
    for (const q of [-1, 1]) {
      const hx = b.cx + q * b.b * (Math.cos(b.r) - Math.sin(b.r)),
        hy = b.cy + q * b.b * (Math.sin(b.r) + Math.cos(b.r));
      if (Math.hypot(x - hx, y - hy) < 24)
        return { zone: q < 0 ? "remove" : "turn", b };
    }
  const s = [...stickers()]
    .reverse()
    .find(
      (q) =>
        Math.hypot(x - B.x - q.x * B.w, y - B.y - q.y * B.h) <
        Math.max(24, (q.size * B.w) / 2),
    );
  if (s) return { zone: "sticker", id: s.id, from: { ...s } };
  const lx = x - B.x,
    ly = y - B.y,
    out = lx < 0 || lx > B.w || ly < 0 || ly > B.h;
  if (S.focus >= 0) {
    const [, by, bs] = B.shape.box;
    return { zone: out ? "out" : ly > (by + bs) * B.w ? "text" : "photo" };
  }
  if (out) return { zone: lx < 0 ? "prev" : lx > B.w ? "next" : "out" };
  for (const c of [...hits].reverse()) {
    const ax = lx - c.x,
      ay = ly - c.y,
      px = ax * Math.cos(c.angle) + ay * Math.sin(c.angle),
      py = -ax * Math.sin(c.angle) + ay * Math.cos(c.angle);
    if (Math.abs(px) < c.w / 2 && Math.abs(py) < c.h / 2) {
      const shape = cardShape(S.p, S.p.items[c.index], isCut(S.p));
      return {
        zone:
          shape.text && py + c.h / 2 > (shape.box[1] + shape.box[2]) * c.w
            ? "text"
            : "photo",
        card: c.index,
      };
    }
  }
  return { zone: "ground" };
}
const snap = (r) => {
  const n = (Math.round(r / (Math.PI / 2)) * Math.PI) / 2,
    v = Math.abs(r - n) < 0.07 ? n : r;
  return Math.atan2(Math.sin(v), Math.cos(v));
};
export const tune = (fn, opts) =>
  app.edit((p) => {
    const q = stickers(p).find((v) => v.id === S.sel);
    if (!q) return;
    fn(q);
    q.x = clamp(q.x, 0, 1);
    q.y = clamp(q.y, 0, 1);
    q.size = clamp(q.size, 0.05, 0.65);
    q.rotation = snap(q.rotation);
  }, opts);
/** Moves or zooms the opened photo and keeps it covering its frame. */
export const reframe = (fn, opts) =>
  app.edit((p) => {
    const item = p.items[S.focus],
      a = S.assets.get(item.assetId) || preview.size(item.assetId),
      next = { ...item.crop };
    fn(next);
    item.crop = cropRect(a?.width || 1, a?.height || 1, 1, next).crop;
  }, opts);
const live = () => ({ key: "gesture" + gesture, quiet: true });
export function down(e, el) {
  if (S.busy) return;
  if (S.playing) {
    stop();
    app.render();
  }
  const p = point(e, el);
  try {
    el.setPointerCapture(e.pointerId);
  } catch {}
  el.focus({ preventScroll: true });
  pointers.set(e.pointerId, p);
  gesture++;
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()],
      q = selected();
    g = {
      two: true,
      moved: true,
      d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      r: Math.atan2(b.y - a.y, b.x - a.x),
      from: q && { ...q },
      crop: S.focus >= 0 && { ...S.p.items[S.focus].crop },
    };
    dx = 0;
    return;
  }
  const h = hit(p);
  g = {
    ...h,
    p,
    moved: false,
    crop: S.focus >= 0 && { ...S.p.items[S.focus].crop },
  };
  touching = S.focus >= 0 && h.zone === "photo";
  if (h.zone === "sticker" && S.sel !== h.id) {
    S.sel = h.id;
    if (S.sheet !== "adjust") S.sheet = "";
    app.render();
  } else schedule();
}
export function move(e, el) {
  if (!g || !pointers.has(e.pointerId)) return;
  const p = point(e, el);
  pointers.set(e.pointerId, p);
  if (g.two) {
    if (pointers.size < 2) return;
    const [a, b] = [...pointers.values()],
      k = Math.hypot(a.x - b.x, a.y - b.y) / g.d,
      r = Math.atan2(b.y - a.y, b.x - a.x) - g.r;
    if (g.from)
      tune((q) => {
        q.size = g.from.size * k;
        q.rotation = g.from.rotation + r;
      }, live());
    else if (g.crop)
      reframe((c) => (c.zoom = clamp(g.crop.zoom * k, 1, 5)), live());
    return;
  }
  const mx = p.x - g.p.x,
    my = p.y - g.p.y;
  if (!g.moved && Math.hypot(mx, my) < 7) return;
  g.moved = true;
  const B = base(p.W, p.H);
  if (g.zone === "turn") {
    const { b } = g,
      a0 = Math.atan2(g.p.y - b.cy, g.p.x - b.cx),
      a1 = Math.atan2(p.y - b.cy, p.x - b.cx),
      k =
        Math.hypot(p.x - b.cx, p.y - b.cy) /
        Math.hypot(g.p.x - b.cx, g.p.y - b.cy);
    g.q ||= { ...b.q };
    tune((q) => {
      q.size = g.q.size * k;
      q.rotation = g.q.rotation + a1 - a0;
    }, live());
  } else if (g.zone === "sticker")
    tune((q) => {
      q.x = g.from.x + mx / B.w;
      q.y = g.from.y + my / B.h;
    }, live());
  else if (S.focus >= 0 && g.zone === "photo") {
    const s = B.shape.box[2] * B.w;
    reframe((c) => {
      c.x = g.crop.x + mx / s;
      c.y = g.crop.y + my / s;
    }, live());
  } else if (S.focus < 0) {
    dx = pane(mx < 0 ? 1 : -1) ? mx : mx * 0.2;
    schedule();
  }
}
export function up(e) {
  if (!pointers.delete(e.pointerId) || pointers.size) return;
  const was = g,
    slid = dx;
  g = null;
  touching = false;
  dx = 0;
  if (!was) return;
  if (was.moved || e.type === "pointercancel") {
    if (Math.abs(slid) > 48 && e.type !== "pointercancel")
      step(slid < 0 ? 1 : -1);
    app.render();
    return;
  }
  if (was.zone === "remove") return app.dropSticker();
  if (was.zone === "sticker" || was.zone === "turn") return schedule();
  if (S.sel) {
    S.sel = null;
    S.sheet = "";
    app.render();
    return;
  }
  if (S.focus >= 0) {
    if (was.zone === "out") closeCard();
    else app.open(was.zone === "text" ? "text" : "adjust");
    return;
  }
  if (was.zone === "prev" || was.zone === "next")
    return step(was.zone === "next" ? 1 : -1);
  if (was.zone === "ground") app.open("bg");
  else if (was.card >= 0) openCard(was.card, was.zone === "text" ? "text" : "");
  else if (S.sheet) app.shut();
}
export function wheel(e) {
  const k = e.deltaY < 0 ? 1.06 : 0.94,
    opts = { key: "wheel" + (S.sel || S.focus) };
  if (S.sel) tune((q) => (q.size *= k), opts);
  else if (S.focus >= 0)
    reframe((c) => (c.zoom = clamp(c.zoom * k, 1, 5)), opts);
  else return;
  e.preventDefault();
}
export function key(e) {
  const v = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key],
    zoom = e.key === "+" || e.key === "=" ? 1.1 : e.key === "-" ? 0.9 : 0,
    del = e.key === "Delete" || e.key === "Backspace";
  if (
    e.metaKey ||
    e.ctrlKey ||
    !(v || zoom || del || ["Enter", " "].includes(e.key))
  )
    return;
  e.preventDefault();
  if (S.sel) {
    const opts = { key: "keys" + S.sel };
    if (v) tune((q) => ((q.x += v[0] * 0.02), (q.y += v[1] * 0.02)), opts);
    else if (zoom) tune((q) => (q.size *= zoom), opts);
    else if (del) app.dropSticker();
    else {
      S.sel = null;
      app.render();
    }
  } else if (S.focus >= 0) {
    const opts = { key: "keys" + S.focus };
    if (v) reframe((c) => ((c.x += v[0] * 0.05), (c.y += v[1] * 0.05)), opts);
    else if (zoom) reframe((c) => (c.zoom = clamp(c.zoom * zoom, 1, 5)), opts);
    else if (del) app.removePhoto(S.focus);
    else app.open("text");
  } else if (v?.[0]) step(v[0]);
  else if (!v && !zoom && !del) openCard(hits[0]?.index || 0);
}
/** Picture for the home screen and library, from what is already on screen. */
export function snapshot(p) {
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = Math.round(480 / ratio(p));
  drawScene(c.getContext("2d"), p, c.width, c.height, preview);
  return c;
}
