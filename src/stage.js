import { S, app } from "./state.js";
import {
  STYLES,
  pageOf,
  isTrim,
  THEMES,
  THEMES_SHOWN,
  cardShape,
  clamp,
  cropRect,
  isLook2,
  isCut,
  hasLine,
  timeline,
  place,
  createProject,
  playEnd,
  sceneOf,
} from "./core.js";
import { drawScene } from "./render.js";
import { drawShelf, drawSticker, stickerBox } from "./stickers.js";
import { TEMPLATES, dress, example } from "./templates.js";
import { isSample } from "./media.js";
import { Spring, Speed, calm } from "./motion.js";
import { SCENES, END, BEATS, sceneAt, drawStory } from "./story.js";
import { buzz } from "./platform.js";
import * as pick from "./picker.js";

/* The live canvas: what you see is drawn by the same code as saved files, and
   photos, captions and stickers are edited directly on it. */

const ACCENT = "#9ab5cd";
/** The themes on offer, and the piece's own if that is an older one. */
export const themesFor = (p) =>
  !isLook2(p)
    ? Object.keys(THEMES)
    : THEMES_SHOWN.includes(p.theme)
      ? THEMES_SHOWN
      : [p.theme, ...THEMES_SHOWN];
const ratio = (p) => pageOf(p)[0] / pageOf(p)[1];
const mix = (a, b, k) => a + (b - a) * k;

let hits = [],
  g = null,
  touching = false,
  raf = 0,
  playRaf = 0,
  introRaf = 0,
  time = Infinity,
  loopTime = 0,
  introTime = 0,
  gesture = 0,
  lift = null;
const pointers = new Map(),
  soon = () => schedule();
const zoom = new Spring(0, soon, { response: 0.44, damping: 0.84 }), // 1 opened
  page = new Spring(0, soon, { response: 0.42, damping: 0.88, eps: 0.3 }), // px
  turn = new Spring(0, soon, { response: 0.42, damping: 0.88, eps: 0.3 }),
  glide = new Spring(1, soon, { response: 0.56, damping: 0.76 }),
  blend = new Spring(1, soon, { response: 0.5, damping: 1 }),
  raise = new Spring(0, soon, { response: 0.32, damping: 0.72 });
let zi = -1,
  preview;
export const setPreview = (p) => (preview = p);

/* ---- geometry (CSS pixels) ---- */
const rect = (W, H) => {
  const r = ratio(S.p),
    w = Math.min(W - 24, (H - 12) * r);
  return { w, h: w / r, x: (W - w) / 2, y: (H - w / r) / 2 };
};
const cardBox = (W, H, i = S.focus) => {
  const shape = cardShape(S.p, S.p.items[i], isCut(S.p)),
    w = Math.min(W * 0.86, (H * 0.94) / shape.h, 520),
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
  const B = base(W, H),
    s = stickerBox(q, B.w, preview.images);
  return {
    q,
    cx: B.x + q.x * B.w,
    cy: B.y + q.y * B.h,
    bw: Math.max(22, s.w / 2 + 7),
    bh: Math.max(22, s.h / 2 + 7),
    r: q.rotation || 0,
  };
};
/** The neighbours a sideways swipe leads to: themes or scenes. */
function pane(k) {
  if (S.sheet === "theme") {
    const list = themesFor(S.p),
      id = list[list.indexOf(S.p.theme) + k];
    return id ? [k ? { ...S.p, theme: id } : S.p, S.scene] : null;
  }
  const n = S.scene + k;
  return n >= 0 && n < timeline(S.p).groups.length ? [S.p, n] : null;
}
/* ---- smooth changes ----
   When photos are added, removed, swapped or rearranged they travel to their
   new places. When colours change, the new picture spreads over the old one. */
let seen = null, // where every photo was last drawn
  shape = "",
  tone = "",
  move = null,
  old = null,
  spot = null;
const shapeOf = (p) =>
  [
    p.id,
    p.motion,
    pageOf(p).join("/"),
    p.seed,
    p.tilt,
    p.head,
    S.scene,
    ...p.items.map((i) => i.id),
  ].join();
const toneOf = (p) =>
  [
    p.id,
    p.look,
    p.theme,
    p.background,
    p.pattern,
    p.back,
    p.clear,
    p.tint,
    S.scene,
    ...p.items.map((i) => [i.tint, i.filter, i.frame].join("/")),
  ].join();
const sizeOf = (R) => [R.w, R.h].map(Math.round).join();
let lastSize = "",
  shownRect = null;
const copy = (cv) => {
  const c = document.createElement("canvas");
  c.width = cv.width;
  c.height = cv.height;
  c.getContext("2d").drawImage(cv, 0, 0);
  return c;
};
/** Notices what changed since the last picture and starts the matching move. */
function notice(cv, W, H) {
  const a = shapeOf(S.p),
    b = toneOf(S.p),
    R = rect(W, H),
    size = sizeOf(R),
    same = seen?.id === S.p.id && !calm() && S.focus < 0 && zoom.value === 0;
  if (same && !S.playing && (a !== shape || size !== lastSize)) {
    // Earlier places, measured on the page as it is now.
    const from = new Map();
    for (const [id, q] of seen.places)
      from.set(id, {
        x: (seen.rect.x + q.x * seen.rect.w - R.x) / R.w,
        y: (seen.rect.y + q.y * seen.rect.h - R.y) / R.h,
        w: (q.w * seen.rect.w) / R.w,
        angle: q.angle,
      });
    // Only the room changed: the whole page grows or shrinks as one.
    const whole = a === shape;
    move = {
      from: whole ? null : from,
      rect: size === lastSize ? null : shownRect,
      whole,
    };
    glide.set(0).to(1);
  }
  if (same && b !== tone && !(a !== shape) && size === lastSize) {
    old = copy(cv);
    spot ||= null;
    blend.set(0).to(1);
  }
  shape = a;
  tone = b;
  lastSize = size;
}
/** The piece grows out of a picture of itself on the screen before. */
export function arrive(r) {
  const cv = document.querySelector('canvas[data-t="stage"]');
  if (!cv || !r || calm()) return;
  const b = cv.getBoundingClientRect();
  settle();
  lastSize = sizeOf(rect(cv.clientWidth, cv.clientHeight));
  move = {
    whole: true,
    rect: { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height },
  };
  glide.set(0).to(1);
}
/** Skip the next change: the finger already showed it. */
const settle = () => {
  shape = shapeOf(S.p);
  tone = toneOf(S.p);
};
/* ---- painting ---- */
const ring = (c, x, y, w, h, u, r = 8) => {
  for (const [color, line] of [
    ["rgba(20,16,14,.55)", 3.6],
    ["#fff", 1.8],
  ]) {
    c.strokeStyle = color;
    c.lineWidth = line * u;
    c.beginPath();
    c.roundRect(x, y, w, h, r * u);
    c.stroke();
  }
};
function piece(c, W, H, u) {
  const goal = rect(W, H),
    t = glide.value,
    from = glide.moving && move?.rect,
    R = from
      ? Object.fromEntries(
          Object.keys(goal).map((k) => [k, mix(from[k], goal[k], t)]),
        )
      : goal,
    px = (n) => n * u;
  shownRect = R;
  for (const k of [-1, 1, 0]) {
    if (k && !page.value) continue;
    const q = pane(k);
    if (!q || (S.focus >= 0 && k)) continue;
    c.save();
    c.translate(px(R.x + k * (goal.w + 16) + page.value), px(R.y));
    c.shadowColor = "rgba(0,0,0,.45)";
    c.shadowBlur = px(11);
    c.shadowOffsetY = px(2);
    c.fillStyle =
      q[0].background ||
      (isLook2(q[0]) ? STYLES : THEMES)[q[0].theme].bg ||
      "#ddd";
    c.beginPath();
    c.roundRect(0, 0, px(R.w), px(R.h), px(isTrim(q[0]) ? 2 : 14));
    c.fill();
    c.shadowColor = "transparent";
    c.clip();
    if (move?.whole && from) c.scale(R.w / goal.w, R.h / goal.h);
    else c.translate(px((R.w - goal.w) / 2), px((R.h - goal.h) / 2));
    const moving = !k && glide.moving && move,
      h = drawScene(c, q[0], px(goal.w), px(goal.h), preview, {
        scene: q[1],
        time: k || !S.playing ? Infinity : time,
        skip: k || !zoom.value ? -1 : zi,
        glide: moving?.from ? { from: move.from, k: t } : null,
        lift: k ? null : lift && { ...lift, k: raise.value },
      });
    if (!k)
      hits = h.map((v) => ({
        ...v,
        x: v.x / u,
        y: v.y / u,
        w: v.w / u,
        h: v.h / u,
      }));
    c.restore();
  }
  // The old picture stays outside a circle that grows from the finger.
  if (blend.moving && old) {
    c.save();
    c.beginPath();
    c.roundRect(px(R.x), px(R.y), px(R.w), px(R.h), px(14));
    c.clip();
    if (spot) {
      const far = Math.hypot(R.w, R.h);
      c.beginPath();
      c.rect(0, 0, px(W), px(H));
      c.arc(px(spot.x), px(spot.y), px(far * blend.value), 0, 7);
      c.clip("evenodd");
    } else c.globalAlpha = 1 - clamp(blend.value, 0, 1);
    c.drawImage(old, 0, 0, px(W), px(H));
    c.restore();
  } else if (old) {
    old = null;
    spot = null;
  }
  if (!S.playing && !page.value)
    seen = {
      id: S.p.id,
      rect: goal,
      places: new Map(
        hits.map((v) => {
          const now = lift?.index === v.index ? lift : null;
          return [
            S.p.items[v.index]?.id,
            {
              x: v.x / goal.w + (now ? now.dx : 0),
              y: v.y / goal.h + (now ? now.dy : 0),
              w: v.w / goal.w,
              angle: now ? 0 : v.angle,
            },
          ];
        }),
      ),
    };
}
/* While a card is open the page behind it is one still, softened picture. */
let under = null,
  soft = null,
  underKey = "";
function backdrop(W, H, u) {
  const key = [W, H, u, revision, zi, S.scene].join();
  if (key === underKey && under) return;
  if (zoom.moving && under && under.width === Math.round(W * u)) return;
  underKey = key;
  under ||= document.createElement("canvas");
  under.width = Math.round(W * u);
  under.height = Math.round(H * u);
  piece(under.getContext("2d"), W, H, u);
  soft ||= document.createElement("canvas");
  soft.width = Math.max(1, Math.round(W / 9));
  soft.height = Math.max(1, Math.round(H / 9));
  const s = soft.getContext("2d");
  s.imageSmoothingQuality = "high";
  s.drawImage(under, 0, 0, soft.width, soft.height);
}
function oneCard(c, W, H, u, i, shift, k) {
  const px = (n) => n * u,
    item = S.p.items[i];
  if (!item) return;
  const G = cardBox(W, H, i),
    cut = isCut(S.p),
    R = rect(W, H),
    from = hits.find((v) => v.index === i) || {
      x: R.w / 2,
      y: R.h / 2,
      w: R.w * 0.4,
      angle: 0,
    },
    w = px(mix(from.w, G.w, k)),
    h = w * G.shape.h;
  c.save();
  c.translate(
    px(mix(R.x + from.x, G.x + G.w / 2, k) + shift),
    px(mix(R.y + from.y, G.y + G.h / 2, k)),
  );
  c.rotate(from.angle * (1 - k));
  c.translate(-w / 2, -h / 2);
  if (cut && !hasLine(S.p)) {
    c.fillStyle = S.p.tint || STYLES[S.p.theme].card;
    c.fillRect(0, 0, w, h);
  }
  const tile = preview.tile(S.p, item, px(G.w), {
      strip: cut,
      number: i + 1,
      shade: !cut,
    }),
    e = (tile.edge || 0) * w;
  c.drawImage(tile, -e, -e, w + 2 * e, h + 2 * e);
  for (const s of item.stickers || []) drawSticker(c, s, w, h, preview.images);
  if (touching && !shift && zoom.value > 0.98) {
    const [bx, by, bw, bh] = G.shape.box.map((n) => n * w);
    c.strokeStyle = "rgba(255,255,255,.55)";
    c.lineWidth = u;
    c.beginPath();
    for (const n of [1, 2]) {
      c.moveTo(bx + (bw * n) / 3, by);
      c.lineTo(bx + (bw * n) / 3, by + bh);
      c.moveTo(bx, by + (bh * n) / 3);
      c.lineTo(bx + bw, by + (bh * n) / 3);
    }
    c.stroke();
  }
  c.restore();
}
function stage(c, W, H, u) {
  const k = zoom.value,
    px = (n) => n * u;
  if (k && S.p.items[zi]) {
    backdrop(W, H, u);
    const a = clamp(k, 0, 1),
      s = 1 - 0.07 * a;
    c.save();
    c.translate(px(W / 2), px(H / 2));
    c.scale(s, s);
    c.translate(-px(W / 2), -px(H / 2));
    c.drawImage(under, 0, 0, px(W), px(H));
    c.globalAlpha = a;
    c.drawImage(soft, 0, 0, px(W), px(H));
    c.globalAlpha = a * 0.62;
    c.fillStyle = "#0e1012";
    c.fillRect(-px(W), -px(H), px(W * 3), px(H * 3));
    c.restore();
    if (turn.value)
      for (const n of [-1, 1])
        oneCard(c, W, H, u, zi + n, turn.value + n * W, 1);
    oneCard(c, W, H, u, zi, turn.value, k);
  } else piece(c, W, H, u);
  const b = selBox(W, H);
  if (!b) return;
  c.save();
  c.scale(u, u);
  c.translate(b.cx, b.cy);
  c.rotate(b.r);
  ring(c, -b.bw, -b.bh, b.bw * 2, b.bh * 2, 1);
  for (const q of [-1, 1]) {
    const x = q * b.bw,
      y = q * b.bh;
    c.fillStyle = q < 0 ? "#fff" : ACCENT;
    c.shadowColor = "rgba(0,0,0,.35)";
    c.shadowBlur = 6 * u;
    c.beginPath();
    c.arc(x, y, 14, 0, 7);
    c.fill();
    c.shadowColor = "transparent";
    c.strokeStyle = "#221c19";
    c.lineWidth = 2;
    c.lineCap = "round";
    c.stroke(
      new Path2D(
        q < 0
          ? `M${x - 4} ${y - 4}l8 8M${x + 4} ${y - 4}l-8 8`
          : `M${x - 5} ${y - 5}l10 10M${x - 5} ${y - 1}v-4h4M${x + 5} ${y + 1}v4h-4`,
      ),
    );
  }
  c.restore();
}
/* ---- template pictures ---- */
const demos = new Map();
export function demo(id) {
  if (!demos.has(id)) {
    const all = [...S.assets.values()].filter(isSample);
    if (!all.length) return null;
    demos.set(id, example(id, all));
  }
  return demos.get(id);
}
let showId = "",
  showTime = Infinity,
  showRaf = 0;
/** Plays a template once: its photos land one after another. */
export function present(id) {
  cancelAnimationFrame(showRaf);
  showId = id;
  showTime = Infinity;
  if (calm() || !demo(id)) return refresh();
  const t0 = performance.now(),
    end = Math.min(timeline(demo(id)).groups[0].duration, playEnd(demo(id))),
    run = (n) => {
      if (S.route !== "home" || showId !== id || document.hidden) {
        showTime = Infinity;
        return;
      }
      const t = (n - t0) / 1000;
      showTime = t * 1.35 > end ? Infinity : Math.max(0, t * 1.35);
      schedule();
      if (showTime !== Infinity) showRaf = requestAnimationFrame(run);
    };
  showRaf = requestAnimationFrame(run);
}
/** Opening story, played like the ones people know from social apps. */
const reel = (c, W, H, k) => {
  const { paddingTop, paddingBottom } = getComputedStyle(
      document.querySelector("#app"),
    ),
    // Room for the button opens only as the last scene comes in.
    end = S.introDone ? 1 : clamp((introTime - SCENES[4]) / 0.5, 0, 1),
    room = 24 + 60 * end * end * (3 - 2 * end);
  drawStory(c, W, H, S.introDone ? END : introTime, preview, demo, {
    // Below the status bar and progress marks, above the button at the end.
    head: (parseFloat(paddingTop) + 26) * k,
    foot: (parseFloat(paddingBottom) + room) * k,
  });
};
/** A light tap as each photo lands in the story. */
let beatAt = 0;
function felt(t) {
  if (t > beatAt && t - beatAt < 0.2 && BEATS.some((b) => b > beatAt && b <= t))
    buzz("light");
  beatAt = t;
}
/* The guide plays one scene per page and rests on its last picture. The next
   scene starts from that same picture, so nothing jumps. */
let lessonTime = 0,
  lessonRaf = 0;
const lesson = (c, W, H) =>
  drawStory(c, W, H, lessonTime, preview, demo, {
    foot: H * -0.12, // where the text would be
    quiet: true,
  });
export function showLesson() {
  cancelAnimationFrame(lessonRaf);
  const from = SCENES[S.lesson + 1],
    to = (SCENES[S.lesson + 2] ?? END) - 0.02,
    t0 = performance.now(),
    step = (n) => {
      if (S.route !== "help") return;
      lessonTime = clamp(from + Math.max(0, n - t0) / 1000, from, to);
      if (lessonTime >= to) {
        S.lessonDone = true;
        return app.render();
      }
      felt(lessonTime);
      schedule();
      lessonRaf = requestAnimationFrame(step);
    };
  S.lessonDone = calm();
  lessonTime = S.lessonDone ? to : from;
  app.render();
  if (!S.lessonDone) lessonRaf = requestAnimationFrame(step);
}
/** A few photos are enough to tell looks apart in a small picture. */
const sampleOf = (p, change) => {
  const start = timeline(p).groups[S.scene]?.offset || 0;
  return {
    ...p,
    stickers: [],
    head: 0,
    ...change,
    items: p.items.slice(start, start + 6),
  };
};
/** A template in its tile. Paper shorter than the tile lies in the middle, so
    that every tile is as high as the next and the paper keeps its shape. */
function sampleCard(c, p, W, H, opts) {
  const h = W / ratio(p);
  if (h > H * 0.98) return drawScene(c, p, W, H, preview, opts);
  const k = 0.92;
  c.translate((W * (1 - k)) / 2, (H - h * k) / 2);
  drawScene(c, p, W * k, h * k, preview, opts);
}
const wires = new Map();
/** A layout as blank prints, so that it reads as an arrangement and nothing
    else. */
function wire(c, motion, n, W, H) {
  const id = motion + n;
  if (!wires.has(id))
    wires.set(
      id,
      createProject(
        Array.from({ length: n }, () => ({ id: "" })),
        { motion },
      ),
    );
  const p = wires.get(id),
    box = (x, y, w, h, fill) => {
      c.fillStyle = fill;
      c.fillRect(x, y, w, h);
    };
  for (let i = 0; i < n; i++) {
    const g = place(p, W, H, n, i),
      q = g.sheet,
      paper = (h) => {
        c.shadowColor = "rgba(0,0,0,.45)";
        c.shadowBlur = W * 0.03;
        box(-g.w / 2, -g.h / 2, g.w, h, "#efece4");
        c.shadowColor = "transparent";
      };
    if (q && !i) {
      c.save();
      c.translate(q.cx, q.cy);
      c.rotate(g.angle);
      box(-q.u / 2, (-q.tall * q.u) / 2, q.u, q.tall * q.u, "#efece4");
      c.restore();
    }
    c.save();
    c.translate(g.x, g.y);
    c.rotate(g.angle);
    if (q) {
      box(-g.w / 2, -g.h / 2, g.w, g.h, "#8ea5b6");
    } else {
      paper(g.h);
      const e = g.w * 0.07;
      box(e - g.w / 2, e - g.h / 2, g.w - 2 * e, g.w - 2 * e, "#8ea5b6");
    }
    c.restore();
  }
}
/** One print on one paper: only the paper differs from its neighbours. */
function paper(c, theme, W, H) {
  const p = S.p,
    one = {
      ...p,
      theme: theme || p.theme,
      motion: "stack",
      tilt: 0,
      items: [{ ...p.items[0], frame: !!theme, caption: "" }],
    };
  delete one.tint;
  delete one.items[0].tint;
  const { h } = cardShape(one, one.items[0]),
    w = Math.min(W * 0.84, (H * 0.88) / h);
  // Light enough for black paper, dark enough for white.
  c.fillStyle = "#6d7a85";
  c.fillRect(0, 0, W, H);
  c.translate(W / 2, H / 2);
  const t = preview.tile(one, one.items[0], Math.round(w), {
      strip: false,
      number: 1,
      shade: true,
    }),
    e = (t.edge || 0) * w;
  c.drawImage(t, -w / 2 - e, (-h * w) / 2 - e, w + 2 * e, h * w + 2 * e);
}
function mini(c, kind, a, W, H) {
  const p = S.p,
    item = p?.items[Math.max(0, S.focus)];
  if (kind === "tpl") sampleCard(c, demo(a), W, H);
  else if (kind === "wire") {
    const [motion, n] = a.split("|");
    wire(c, motion, Number(n), W, H);
  } else if (kind === "print") paper(c, a, W, H);
  else if (kind === "art") drawShelf(c, a, W);
  else if (kind === "item") {
    const i = p.items.find((v) => v.id === a);
    if (i) preview.photo(c, p, i, W);
  } else if (kind === "look") preview.photo(c, p, { ...item, filter: a }, W);
  else if (kind === "layout")
    drawScene(c, sampleOf(p, { motion: a }), W, H, preview);
  else if (kind === "ratio")
    drawScene(c, sampleOf(p, { ratio: a }), W, H, preview);
  else if (kind === "theme")
    drawScene(c, sampleOf(p, { theme: a }), W, H, preview);
  else if (kind === "dress") {
    const q = structuredClone(sampleOf(p, {}));
    dress(q, a);
    q.stickers = [];
    drawScene(c, q, W, H, preview);
  } else if (kind === "back")
    c.drawImage(
      preview.ground({ ...p, pattern: "photo", back: a }, W * 2, H * 2),
      0,
      0,
      W,
      H,
    );
  else if (kind === "paper")
    c.drawImage(
      preview.ground({ ...p, pattern: a, motion: "scatter" }, W * 2, H * 2),
      0,
      0,
    );
}
let revision = 0;
/** Something in the piece changed: every small picture is drawn again. */
export function paint() {
  revision++;
  schedule();
}
/** Only the layout changed: pictures that are still right stay as they are. */
export const refresh = () => schedule();
function schedule() {
  raf ||= requestAnimationFrame(() => {
    raf = 0;
    draw();
  });
}
const FIXED = ["tpl", "art", "wire"]; // independent of the open piece
let loaded = 0;
export const fresh = () => {
  loaded++;
  paint();
};
function draw() {
  if (!preview || !S.sample) return;
  const k = Math.min(3, Math.max(1, devicePixelRatio || 1)),
    busy =
      g ||
      S.playing ||
      zoom.moving ||
      glide.moving ||
      page.moving ||
      turn.moving;
  let quota = 2,
    waiting = false;
  for (const cv of document.querySelectorAll("canvas[data-t]")) {
    const [kind, ...rest] = cv.dataset.t.split("|"),
      arg = rest.join("|"),
      live = ["stage", "reel", "lesson", "loop", "draft"].includes(kind),
      showing = kind === "tpl" && arg === showId;
    // Small pictures wait while something moves; new ones come a few a frame.
    if (!live && busy && (cv.sig || quota-- <= 0)) {
      waiting = true;
      continue;
    }
    if (
      !S.p &&
      !["tpl", "art", "wire", "reel", "lesson", "draft"].includes(kind)
    )
      continue;
    const W = Math.round(cv.clientWidth * k),
      H = Math.round(cv.clientHeight * k);
    if (!W || !H) continue;
    const sig = FIXED.includes(kind)
      ? `${loaded}|${cv.dataset.t}|${W}|${H}|${showing ? showTime : ""}`
      : `${revision}|${S.focus}|${S.scene}|${cv.dataset.t}|${W}|${H}`;
    if (!live && cv.sig === sig) continue;
    cv.sig = sig;
    if (kind === "stage" && S.p) {
      if (cv.width) notice(cv, cv.clientWidth, cv.clientHeight);
    }
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    const c = cv.getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, H);
    c.save();
    if (kind === "stage") stage(c, cv.clientWidth, cv.clientHeight, k);
    else if (kind === "reel") reel(c, W, H, k);
    else if (kind === "lesson") lesson(c, W, H);
    else if (kind === "loop")
      drawScene(c, S.p, W, H, preview, {
        time: loopTime,
        scene: timeline(S.p).groups.length - 1,
      });
    else if (kind === "draft") pick.drawDraft(c, W, H, k, preview);
    else if (showing && showTime !== Infinity)
      sampleCard(c, demo(arg), W, H, { time: showTime });
    else mini(c, kind, arg, W, H);
    c.restore();
    if (kind === "stage") cv.dataset.ready = String(preview.ready(S.p));
  }
  if (waiting && !g) schedule();
}
/* ---- motion ---- */
let introFrom = 0;
export function showIntro() {
  cancelAnimationFrame(introRaf);
  S.introDone = calm();
  introTime = 0;
  app.render();
  if (S.introDone) return;
  introFrom = performance.now();
  let scene = 0;
  const step = (n) => {
    if (S.route !== "intro" || S.introDone) return;
    introTime = clamp((n - introFrom) / 1000, 0, END);
    if (S.opener && introTime >= SCENES[1] - 0.05)
      return app.go("home", { replace: true });
    if (introTime >= END) {
      S.introDone = true;
      return app.render();
    }
    felt(introTime);
    if (sceneAt(introTime) !== scene) {
      scene = S.introScene = sceneAt(introTime);
      app.render();
    }
    const bar = document.querySelector("#app .story .on i");
    if (bar)
      bar.style.transform = `scaleX(${(introTime - SCENES[scene]) / ((SCENES[scene + 1] || END) - SCENES[scene])})`;
    schedule();
    introRaf = requestAnimationFrame(step);
  };
  S.introScene = 0;
  introRaf = requestAnimationFrame(step);
}
/** Forward or back one scene. */
export function turnStory(k) {
  const n = sceneAt(introTime) + k;
  if (n >= SCENES.length) {
    S.introDone = true;
    return app.render();
  }
  introFrom = performance.now() - SCENES[Math.max(0, n)] * 1000;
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
      if (time >= playEnd(S.p)) {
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
/** Repeats the piece inside the save sheet. */
export function loop() {
  cancelAnimationFrame(playRaf);
  if (calm()) loopTime = Infinity;
  else loopTime = 0;
  const t0 = performance.now(),
    step = (n) => {
      if (!document.querySelector('canvas[data-t="loop"]')) return;
      if (S.out?.playing) {
        // The video covers it from here on.
        loopTime = 0;
        return schedule();
      }
      loopTime = Math.max(0, ((n - t0) / 1000) % timeline(S.p).duration);
      schedule();
      playRaf = requestAnimationFrame(step);
    };
  if (!calm()) playRaf = requestAnimationFrame(step);
  else schedule();
}
/** Where the preview is, so the finished video can carry on from there. */
export const loopAt = () => loopTime;
let sharpen = 0;
/** Reads the larger photo only once the card has arrived. */
const later = (id) => {
  clearTimeout(sharpen);
  sharpen = setTimeout(
    () => S.focus >= 0 && preview.sharpen(id).catch(() => {}),
    calm() ? 0 : 480,
  );
};
export function openCard(i, sheet = "") {
  const was = S.focus;
  stop();
  Object.assign(S, { focus: i, sheet, sel: null, scene: sceneOf(S.p, i) });
  if (was < 0) {
    zi = i;
    under = null;
    zoom.to(1);
  } else if (was !== i) {
    buzz();
    const near = Math.abs(was - i) === 1;
    zi = i;
    underKey = "";
    if (near)
      turn.set(turn.value + (i - was) * (S.size.land ? 500 : S.size.w)).to(0);
    zoom.set(1);
  }
  later(S.p.items[i].assetId);
  app.render();
}
export function closeCard(velocity) {
  Object.assign(S, { focus: -1, sheet: "", sel: null });
  clearTimeout(sharpen);
  turn.set(0);
  settle();
  zoom.to(0, velocity);
  app.render();
}
/** Forgets zoom and gestures when another piece opens or a card disappears. */
export function reset() {
  stop();
  clearTimeout(hold);
  g = lift = under = old = null;
  pointers.clear();
  page.set(0);
  turn.set(0);
  raise.set(0);
  glide.set(1);
  blend.set(1);
  zi = S.focus;
  zoom.set(S.focus >= 0 ? 1 : 0);
}
export function step(k, velocity) {
  if (!pane(k)) return page.to(0, velocity);
  stop();
  const w = rect(...lastBox).w + 16,
    x = page.value + k * w;
  if (S.sheet === "theme")
    app.edit(
      (p) => {
        const list = themesFor(p);
        p.theme = list[list.indexOf(p.theme) + k];
      },
      { quiet: true },
    );
  else S.scene += k;
  buzz();
  settle();
  page.set(x).to(0, velocity);
  app.render();
}
/* ---- fingers ---- */
let lastBox = [390, 600],
  hold = 0;
const point = (e, el) => {
  const r = el.getBoundingClientRect();
  lastBox = [el.clientWidth, el.clientHeight];
  return {
    x: e.clientX - r.left,
    y: e.clientY - r.top,
    W: el.clientWidth,
    H: el.clientHeight,
  };
};
const cardAt = (lx, ly, skip = -1) => {
  for (const c of [...hits].reverse()) {
    if (c.index === skip) continue;
    const ax = lx - c.x,
      ay = ly - c.y,
      px = ax * Math.cos(c.angle) + ay * Math.sin(c.angle),
      py = -ax * Math.sin(c.angle) + ay * Math.cos(c.angle);
    if (Math.abs(px) < c.w / 2 && Math.abs(py) < c.h / 2) return { c, py };
  }
  return null;
};
function hit({ x, y, W, H }) {
  const B = base(W, H),
    b = selBox(W, H);
  if (b)
    for (const q of [-1, 1]) {
      const ox = q * b.bw,
        oy = q * b.bh,
        hx = b.cx + ox * Math.cos(b.r) - oy * Math.sin(b.r),
        hy = b.cy + ox * Math.sin(b.r) + oy * Math.cos(b.r);
      if (Math.hypot(x - hx, y - hy) < 24)
        return { zone: q < 0 ? "remove" : "turn", b };
    }
  const s = [...stickers()].reverse().find((q) => {
    const d = stickerBox(q, B.w, preview.images),
      ax = x - B.x - q.x * B.w,
      ay = y - B.y - q.y * B.h,
      a = q.rotation || 0;
    return (
      Math.abs(ax * Math.cos(a) + ay * Math.sin(a)) < Math.max(20, d.w / 2) &&
      Math.abs(-ax * Math.sin(a) + ay * Math.cos(a)) < Math.max(20, d.h / 2)
    );
  });
  if (s) return { zone: "sticker", id: s.id, from: { ...s } };
  const lx = x - B.x,
    ly = y - B.y,
    out = lx < 0 || lx > B.w || ly < 0 || ly > B.h;
  if (S.focus >= 0) {
    const [, by, , bh] = B.shape.box;
    return { zone: out ? "out" : ly > (by + bh) * B.w ? "text" : "photo" };
  }
  if (out) return { zone: "out" };
  const f = cardAt(lx, ly);
  if (!f) return { zone: onPaper(lx, ly, B) ? "paper" : "ground" };
  const q = cardShape(S.p, S.p.items[f.c.index], isCut(S.p));
  return {
    zone:
      q.text && f.py + f.c.h / 2 > (q.box[1] + q.box[3]) * f.c.w
        ? "text"
        : "photo",
    card: f.c.index,
  };
}
/** On the shared sheet, beside its photos. */
function onPaper(x, y, B) {
  if (!hasLine(S.p)) return false;
  const { count } = timeline(S.p).groups[S.scene] || {},
    g = count && place(S.p, B.w, B.h, count, 0);
  if (!g) return false;
  const { cx, cy, u, e, tall } = g.sheet,
    c = Math.cos(g.angle),
    s = Math.sin(g.angle),
    dx = (x - cx) * c + (y - cy) * s,
    dy = (y - cy) * c - (x - cx) * s;
  return Math.abs(dx) < u * (0.5 + e) && Math.abs(dy) < u * (tall / 2 + e);
}
const snap = (r) => {
  const n = (Math.round(r / (Math.PI / 2)) * Math.PI) / 2,
    v = Math.abs(r - n) < 0.05 ? n : r;
  return Math.atan2(Math.sin(v), Math.cos(v));
};
export const tune = (fn, opts) =>
  app.edit((p) => {
    const q = stickers(p).find((v) => v.id === S.sel);
    if (!q) return;
    fn(q);
    q.x = clamp(q.x, 0, 1);
    q.y = clamp(q.y, 0, 1);
    q.size = clamp(q.size, q.kind === "text" ? 0.025 : 0.05, 0.65);
    q.rotation = snap(q.rotation);
  }, opts);
const boxOf = (p, item) => cardShape(p, item, isCut(p)).box;
/** Moves or zooms the opened photo and keeps it covering its frame. */
export const reframe = (fn, opts) =>
  app.edit((p) => {
    const item = p.items[S.focus],
      a = preview.size(item.assetId) || S.assets.get(item.assetId),
      [, , bw, bh] = boxOf(p, item),
      next = { ...item.crop };
    fn(next);
    item.crop = cropRect(a?.width || 1, a?.height || 1, bw, next, bh).crop;
  }, opts);
/** Whether the opened photo has more to show in the direction of a drag. */
function roomToMove(sideways) {
  const item = S.p.items[S.focus],
    a = preview.size(item.assetId) || S.assets.get(item.assetId),
    [, , bw, bh] = boxOf(S.p, item),
    r = cropRect(a?.width || 1, a?.height || 1, bw, item.crop, bh);
  return sideways ? r.w - bw > bw * 0.02 : r.h - bh > bh * 0.02;
}
const live = () => ({ key: "gesture" + gesture, quiet: true });
const BIN = 84; // the strip at the bottom of the canvas that removes a photo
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
  clearTimeout(hold);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()],
      q = selected();
    drop();
    g = {
      two: true,
      moved: true,
      d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
      r: Math.atan2(b.y - a.y, b.x - a.x),
      from: q && { ...q },
      crop: S.focus >= 0 && { ...S.p.items[S.focus].crop },
    };
    page.to(0);
    turn.to(0);
    return;
  }
  const h = hit(p);
  g = {
    ...h,
    p,
    el,
    moved: false,
    speed: new Speed(),
    page: page.value,
    crop: S.focus >= 0 && { ...S.p.items[S.focus].crop },
  };
  g.speed.add(p.x, p.y, e.timeStamp);
  page.stop();
  touching = S.focus >= 0 && h.zone === "photo";
  g.again = h.zone === "sticker" && S.sel === h.id;
  if (h.zone === "sticker" && S.sel !== h.id) {
    S.sel = h.id;
    if (S.sheet !== "adjust") S.sheet = "";
    app.render();
  } else schedule();
  // Holding a photo picks it up, to trade places or be thrown away.
  if (S.focus < 0 && h.card >= 0 && S.p.items.length > 1)
    hold = setTimeout(() => {
      if (!g || g.moved) return;
      g.moved = true;
      g.zone = "lift";
      lift = { index: h.card, dx: 0, dy: 0, over: -1 };
      S.lifting = true;
      buzz("medium");
      S.sel = null;
      S.sheet = "";
      raise.to(1);
      app.render();
    }, 260);
}
function drop() {
  if (!lift) return;
  lift = null;
  raise.set(0);
  S.lifting = S.binning = false;
}
export function moveTo(e, el) {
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
  g.speed.add(p.x, p.y, e.timeStamp);
  const mx = p.x - g.p.x,
    my = p.y - g.p.y;
  if (g.zone === "lift") {
    const R = rect(p.W, p.H),
      f = cardAt(p.x - R.x, p.y - R.y, lift.index),
      bin = p.y > p.H - BIN;
    const over = f && !bin ? f.c.index : -1;
    if (over !== lift.over && over >= 0) buzz();
    Object.assign(lift, { dx: mx / R.w, dy: my / R.h, over });
    if (bin !== !!S.binning) {
      if (bin) buzz();
      S.binning = bin;
      app.render();
    }
    schedule();
    return;
  }
  if (!g.moved && Math.hypot(mx, my) < 7) return;
  if (!g.moved) {
    clearTimeout(hold);
    g.moved = true;
    const sideways = Math.abs(mx) > Math.abs(my);
    // A photo that already shows edge to edge passes the drag on to the page.
    if (S.focus >= 0 && ["photo", "out", "text"].includes(g.zone))
      if (g.zone !== "photo" || !roomToMove(sideways)) {
        g.zone = sideways ? "turn-card" : "pull";
        touching = false;
      }
  }
  const B = base(p.W, p.H);
  if (g.zone === "turn-card") {
    const free = S.p.items[S.focus + (mx < 0 ? 1 : -1)];
    turn.set(free ? mx : mx * 0.25);
  } else if (g.zone === "pull") {
    zoom.set(clamp(1 - Math.max(0, my) / 420, 0.45, 1));
  } else if (g.zone === "turn") {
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
    const [, , bw, bh] = B.shape.box;
    reframe((c) => {
      c.x = g.crop.x + mx / (bw * B.w);
      c.y = g.crop.y + my / (bh * B.w);
    }, live());
  } else if (S.focus < 0)
    page.set(g.page + (pane(mx < 0 ? 1 : -1) ? mx : mx * 0.22));
}
export function up(e) {
  if (!pointers.delete(e.pointerId) || pointers.size) return;
  clearTimeout(hold);
  const was = g,
    cancel = e.type === "pointercancel";
  g = null;
  touching = false;
  if (!was) return;
  const [vx, vy] = was.speed?.get() || [0, 0];
  if (was.zone === "lift") {
    const { index, over } = lift,
      bin = S.binning;
    if (!cancel && bin) {
      drop();
      return app.removePhoto(index);
    }
    if (!cancel && over >= 0)
      app.edit(
        ({ items }) =>
          ([items[index], items[over]] = [items[over], items[index]]),
        { quiet: true },
      );
    else if (seen) {
      // Let go in empty space: it floats back to its own place.
      move = { from: new Map(seen.places), rect: null };
      glide.set(0).to(1);
    }
    drop();
    app.render();
    return;
  }
  if (was.zone === "turn-card") {
    const k = turn.value < 0 ? 1 : -1,
      go =
        !cancel &&
        S.p.items[S.focus + k] &&
        (Math.abs(turn.value) > lastBox[0] * 0.28 || Math.abs(vx) > 420);
    if (go) openCard(S.focus + k, S.sheet);
    else turn.to(0, vx);
    return;
  }
  if (was.zone === "pull") {
    if (!cancel && (zoom.value < 0.8 || vy > 520)) closeCard();
    else zoom.to(1);
    return;
  }
  if (was.moved || cancel) {
    if (page.value) {
      const far = Math.abs(page.value) > 56 || Math.abs(vx) > 380;
      if (far && !cancel) step(page.value < 0 ? 1 : -1, vx);
      else page.to(0, vx);
    }
    app.render();
    return;
  }
  if (was.zone === "remove") return app.dropSticker();
  if (was.zone === "sticker") {
    // A second tap on chosen lettering opens it for typing.
    if (was.again && selected()?.kind === "text") app.open("words");
    return schedule();
  }
  if (was.zone === "turn") return schedule();
  if (S.sel) {
    S.sel = null;
    S.sheet = "";
    app.render();
    return;
  }
  if (S.focus >= 0) {
    if (was.zone === "out") closeCard();
    else if (was.zone === "text") app.open("text");
    else if (S.sheet) app.shut();
    return;
  }
  if (was.zone === "ground") {
    spot = { x: was.p.x, y: was.p.y };
    app.nextColor();
  } else if (was.zone === "paper") app.open("text");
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
    zoomBy = e.key === "+" || e.key === "=" ? 1.1 : e.key === "-" ? 0.9 : 0,
    del = e.key === "Delete" || e.key === "Backspace";
  if (
    e.metaKey ||
    e.ctrlKey ||
    !(v || zoomBy || del || ["Enter", " "].includes(e.key))
  )
    return;
  e.preventDefault();
  if (S.sel) {
    const opts = { key: "keys" + S.sel };
    if (v) tune((q) => ((q.x += v[0] * 0.02), (q.y += v[1] * 0.02)), opts);
    else if (zoomBy) tune((q) => (q.size *= zoomBy), opts);
    else if (del) app.dropSticker();
    else {
      S.sel = null;
      app.render();
    }
  } else if (S.focus >= 0) {
    const opts = { key: "keys" + S.focus };
    if (v) reframe((c) => ((c.x += v[0] * 0.05), (c.y += v[1] * 0.05)), opts);
    else if (zoomBy)
      reframe((c) => (c.zoom = clamp(c.zoom * zoomBy, 1, 5)), opts);
    else if (del) app.removePhoto(S.focus);
    else app.open("text");
  } else if (v?.[0]) step(v[0]);
  else if (!v && !zoomBy && !del) openCard(hits[0]?.index || 0);
}
/** Picture for the library, drawn from what is already on screen. */
export function snapshot(p) {
  const c = document.createElement("canvas");
  c.width = 480;
  c.height = Math.round(480 / ratio(p));
  drawScene(c.getContext("2d"), p, c.width, c.height, preview);
  return c;
}
