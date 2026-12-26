import { S, app } from "./state.js";
import {
  RATIOS,
  clamp,
  createProject,
  perScene,
  place,
  cardShape,
  timeline,
} from "./core.js";
import { drawScene } from "./render.js";
import { isNative } from "./platform.js";
import { Deck, Speed, Spring, calm, fly, growFrom } from "./motion.js";
import * as native from "./nativeAssets.js";

/* Choosing photos by day. Photos leave the day they were taken on and land in
   the template. The browser version shows photos brought in before; the iOS
   version reads the photo library month by month after permission. */

export const MAX = 24;
const thumbs = new Map(), // iOS photo id -> object URL
  blobs = new Map(); // and its picture, for drawing the template
let queue = [],
  active = 0;

const monthOf = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export const monthLabel = (m) => {
  const [y, n] = m.split("-");
  return Number(y) === new Date().getFullYear()
    ? `${Number(n)}월`
    : `${y}년 ${Number(n)}월`;
};
export const dayLabel = (key) =>
  key
    ? `${Number(key.slice(5, 7))}월 ${Number(key.slice(8, 10))}일`
    : "날짜 없음";
export const weekday = (key) =>
  "일월화수목금토"[new Date(key + "T12:00:00").getDay()] + "요일";
export const clock = (t) => {
  if (!t) return "시각 없음";
  const [h, m] = t.split(":").map(Number);
  return `${h < 12 ? "오전" : "오후"} ${h % 12 || 12}:${String(m).padStart(2, "0")}`;
};
export const webPhotos = () =>
  [...S.assets.values()].filter((a) => !a.sample && a.kind !== "sticker");

const group = (photos) => {
  const days = new Map();
  for (const a of photos) {
    const key = a.date || "";
    if (!days.has(key)) days.set(key, []);
    days.get(key).push(a);
  }
  return [...days]
    .sort(([a], [b]) => (!a ? 1 : !b ? -1 : a.localeCompare(b)))
    .map(([key, list]) => ({
      key,
      ids: list
        .sort((a, b) => (a.time || "").localeCompare(b.time || ""))
        .map((a) => a.id),
    }));
};
/* ---- the template being filled ---- */
export const limit = () =>
  clamp((S.adding ? S.p : S.draft)?.max || MAX, 1, MAX);
export const room = () =>
  Math.max(0, limit() - (S.adding ? S.p.items.length : 0));
export const day = () => S.pick.days[S.pick.day];
const items = new Map(), // photo id -> the item that stands for it
  ghosts = [];
const landing = new Set(); // on their way to the template
const pop = new Spring(1, () => app.refresh?.(), {
  response: 0.36,
  damping: 0.6,
});
let popped = "";
const itemOf = (id) => {
  if (!items.has(id)) items.set(id, createProject([{ id }]).items[0]);
  return items.get(id);
};
/** Whether a spot in the template shows this chosen photo. */
export const standsFor = (id, item) =>
  item.id === "ghost-" + id || item === items.get(id);
/** The piece as it would look now, with room kept for the photos to come. */
export function draft() {
  const p = S.adding ? S.p : S.draft,
    k = S.pick;
  if (!p) return null;
  const list = [
      ...(S.adding ? S.p.items : []),
      ...(k?.picked || []).map((id) =>
        landing.has(id)
          ? { ...itemOf(id), id: "ghost-" + id, ghost: true }
          : itemOf(id),
      ),
    ],
    // A long piece shows only the page that is being filled.
    per = perScene({ ...p, items: Array(limit()) }),
    want = Math.min(limit(), Math.max(per, Math.ceil(list.length / per) * per));
  while (list.length < want) {
    const n = list.length;
    ghosts[n] ||= { ...createProject([{ id: "" }]).items[0], ghost: true };
    list.push(ghosts[n]);
  }
  return { ...p, items: list };
}
const lastScene = (p) => {
  const n = p.items.findIndex(
      (i) => i.ghost && !String(i.id).startsWith("ghost-"),
    ),
    at =
      n < 0 ? p.items.length - 1 : Math.max(0, n - (n % perScene(p) ? 0 : 1));
  return Math.min(timeline(p).groups.length - 1, Math.floor(at / perScene(p)));
};
/** Places of the filled spots in the docked template, in its own pixels. */
export function spots(W, H) {
  const p = draft();
  if (!p) return { list: [] };
  const r = RATIOS[p.ratio][0] / RATIOS[p.ratio][1],
    w = Math.min(W - 20, (H - 20) * r),
    h = w / r,
    x = (W - w) / 2,
    y = (H - h) / 2 - 2,
    scene = lastScene(p),
    g = timeline(p).groups[scene];
  return {
    p,
    scene,
    box: { x, y, w, h },
    list: p.items.slice(g.offset, g.offset + g.count).map((item, i) => {
      const q = place(p, w, h, g.count, i),
        tall = q.w * cardShape(p, item, p.motion === "strip").h;
      return { item, x: x + q.x, y: y + q.y, w: q.w, h: tall, angle: q.angle };
    }),
  };
}
export function drawDraft(c, W, H, u, preview) {
  const { p, scene, box } = spots(W, H);
  if (!p) return;
  if (S.pick?.picked.length)
    preview
      .prepare({ ...p, items: p.items.filter((i) => !i.ghost) })
      .catch(() => {});
  c.translate(box.x, box.y);
  c.shadowColor = "rgba(70,40,20,.35)";
  c.shadowBlur = 10 * u;
  c.shadowOffsetY = 3 * u;
  c.fillStyle = "#ddd";
  c.beginPath();
  c.roundRect(0, 0, box.w, box.h, 12 * u);
  c.fill();
  c.shadowColor = "transparent";
  c.clip();
  drawScene(c, p, box.w, box.h, preview, {
    scene,
    glide: null,
    lift: pop.moving
      ? {
          index: p.items.findIndex((i) => i.id === popped),
          dx: 0,
          dy: 0,
          over: -1,
          k: (pop.value - 1) * 2,
        }
      : null,
  });
}
/** What the template draws from before the originals are read. */
export const stand = (id) => blobs.has(id) && { blob: blobs.get(id) };

/* ---- the days ---- */
const base = (month) => ({
  source: isNative() ? "native" : "web",
  month,
  days: [],
  entries: new Map(),
  picked: [],
  view: "flip",
  day: 0,
  open: false,
  at: 0,
  loading: false,
  older: null,
  newer: null,
});
const spread = new Spring(1, () => arrange(), { response: 0.5, damping: 0.72 }),
  rise = new Spring(0, () => arrange(), {
    response: 0.36,
    damping: 0.78,
    eps: 0.3,
  });
export const deck = new Deck({
  count: () => (S.pick?.open ? day()?.ids.length : S.pick?.days.length) || 0,
  step: () => sizes().side * 0.8,
  paint: () => arrange(),
  index: (n) => {
    const k = S.pick;
    if (!k) return;
    if (k.open) k.at = n;
    else k.day = n;
    app.render();
  },
  past: (n) => {
    const k = S.pick,
      to = n < 0 ? k.older : k.newer;
    if (!k.open && to) load(to, n < 0).catch(() => {});
  },
});
export function sizes() {
  const el = document.querySelector(".flip"),
    W = el?.clientWidth || S.size.w,
    H = el?.clientHeight || 220;
  return { W, H, side: Math.round(Math.min(W * 0.56, H - 44, 340)) };
}
/** Puts the cards of the day deck where the finger or the spring has them. */
export function arrange() {
  if (S.route !== "browse" || !S.pick) return;
  const { side } = sizes(),
    pos = deck.pos,
    s = spread.value;
  for (const el of document.querySelectorAll("#app .arc")) {
    const o = Number(el.dataset.n) - pos,
      a = Math.abs(o),
      x =
        Math.sign(o) *
        (Math.min(a, 1) * side * 0.8 + Math.max(0, a - 1) * side * 0.52) *
        s,
      own = a < 0.5 ? rise.value : 0,
      size =
        (1 - Math.min(a, 1) * 0.16 - Math.max(0, Math.min(a, 3) - 1) * 0.1) *
        (1 + own / 900);
    el.style.width = el.style.height = side + "px";
    el.style.margin = `${-side / 2 - 12}px 0 0 ${-side / 2}px`;
    el.style.transform = `translate3d(${x}px,${a * a * 9 + own}px,0) rotate(${clamp(o, -2.4, 2.4) * 6.5 * s}deg) scale(${size})`;
    el.style.zIndex = 20 - Math.round(a * 4);
    el.style.opacity = a > 2.7 ? 0 : 1 - Math.min(a, 2) * 0.16;
  }
  const lens = document.querySelector("#app .lens"),
    n = deck.count();
  if (lens)
    lens.style.transform = `translateX(${n > 1 ? (clamp(pos, 0, n - 1) / n) * lens.parentNode.clientWidth : 0}px)`;
}
async function load(month, last = true) {
  const k = S.pick;
  k.month = month;
  let photos;
  if (k.source === "native" && S.access !== "prompt" && S.access !== "denied") {
    k.loading = true;
    app.render();
    try {
      const r = await native.listMonth(month);
      if (S.pick !== k || k.month !== month) return;
      photos = r.photos;
      k.older = r.older || null;
      k.newer = r.newer || null;
    } finally {
      k.loading = false;
    }
  } else {
    const all = webPhotos(),
      months = all
        .map((a) => a.date?.slice(0, 7))
        .filter(Boolean)
        .sort();
    photos = all.filter((a) => !a.date || a.date.startsWith(month));
    k.older = months.filter((m) => m < month).at(-1) || null;
    k.newer = months.find((m) => m > month) || null;
  }
  for (const a of photos) k.entries.set(a.id, a);
  k.days = group(photos);
  const dated = k.days.filter((d) => d.key).length;
  // Undated photos never stand in for a month; they show when nothing has a date.
  k.day =
    dated || !(k.older || k.newer)
      ? clamp(last ? dated - 1 : 0, 0, Math.max(0, k.days.length - 1))
      : -1;
  k.open = false;
  k.at = 0;
  deck.jump(Math.max(0, k.day));
  app.render();
  spread.set(0.35).to(1);
}
const newest = () =>
  webPhotos()
    .map((a) => a.date?.slice(0, 7))
    .filter(Boolean)
    .sort()
    .at(-1);
export async function openBrowser() {
  const month =
    (S.access !== "granted" && S.access !== "limited" && newest()) ||
    (!isNative() && newest()) ||
    monthOf(new Date());
  S.pick = base(month);
  items.clear();
  landing.clear();
  await app.go("browse");
  await load(month);
}
/** After photos were brought in: show them, and take them if all of them fit. */
export async function welcome(assets) {
  const k = S.pick;
  for (const a of assets) k.entries.set(a.id, a);
  const month = assets
    .map((a) => a.date?.slice(0, 7))
    .filter(Boolean)
    .sort()
    .at(-1);
  if (k.source !== "native" || S.access === "prompt" || S.access === "denied")
    await load(month || k.month);
  if (assets.length <= room() - k.picked.length) {
    const from = document
      .querySelector("#app .browse-main")
      ?.getBoundingClientRect();
    assets.forEach((a, i) =>
      setTimeout(
        () => S.pick === k && toggle(a.id, true, from && centre(from)),
        calm() ? 0 : i * 90,
      ),
    );
  } else
    app.toast(`${assets.length}장을 정리했어요. ${room()}장까지 골라 주세요`);
}
const centre = (r) => ({
  left: r.left + r.width / 2 - 50,
  top: r.top + r.height / 2 - 50,
  width: 100,
  height: 100,
});
export const reload = () => load(S.pick.month);
export const toMonth = (m) => /^\d{4}-\d{2}$/.test(m) && load(m);
export function stepMonth(n) {
  const [y, m] = S.pick.month.split("-").map(Number);
  return load(monthOf(new Date(y, m - 1 + n, 15)), n < 0);
}
/** Example photos behave like one undated day. */
export function samples() {
  const k = S.pick,
    list = [...S.assets.values()].filter((a) => a.sample),
    from = document.querySelector("#app .browse-main")?.getBoundingClientRect();
  for (const a of list) k.entries.set(a.id, a);
  Object.assign(k, {
    sample: true,
    days: [{ key: "", ids: list.map((a) => a.id) }],
    day: 0,
    open: true,
    at: 0,
  });
  deck.jump(0);
  app.render();
  spread.set(0.05).to(1);
  list
    .slice(0, room())
    .forEach((a, i) =>
      setTimeout(
        () => S.pick === k && toggle(a.id, true, from && centre(from)),
        calm() ? 0 : 200 + i * 110,
      ),
    );
}
/** Adds or removes a photo. Added photos fly from `from` into the template. */
export function toggle(id, force, from) {
  const k = S.pick,
    has = k.picked.includes(id);
  if (force === has) return false;
  if (!has && k.picked.length >= room()) {
    full();
    return false;
  }
  if (has) {
    k.picked = k.picked.filter((v) => v !== id);
    landing.delete(id);
    app.render();
    app.refresh();
    return true;
  }
  from ||= document
    .querySelector(`#app [data-p="${CSS.escape(id)}"] img`)
    ?.getBoundingClientRect();
  k.picked = [...k.picked, id];
  const src = thumb(id),
    flying = !calm() && from && src;
  if (flying) landing.add(id);
  app.render();
  app.refresh();
  if (!flying) return true;
  const cv = document.querySelector('canvas[data-t="draft"]'),
    r = cv?.getBoundingClientRect(),
    to =
      r &&
      spots(r.width, r.height).list.find((q) => q.item.id === "ghost-" + id),
    land = () => {
      if (!landing.delete(id)) return;
      popped = itemOf(id).id;
      pop.set(1.25).to(1);
      app.refresh();
    };
  if (!to) return (land(), true);
  fly(
    src,
    { x: from.left, y: from.top, w: from.width, h: from.height },
    {
      x: r.left + to.x - to.w * 0.45,
      y: r.top + to.y - to.w * 0.45 - to.h * 0.06,
      w: to.w * 0.9,
      h: to.w * 0.9,
    },
    { angle: to.angle },
  ).then(land);
  return true;
}
const full = () => {
  app.toast(
    S.adding
      ? `이 스택은 ${limit()}장까지 담아요`
      : `이 템플릿은 ${limit()}장까지 담아요. 위에서 하나를 빼면 바꿀 수 있어요`,
  );
  document.querySelector("#app .dock")?.animate?.(
    calm()
      ? []
      : [0, -7, 6, -4, 2, 0].map((x) => ({
          transform: `translateX(${x}px)`,
        })),
    { duration: 360, easing: "ease-out" },
  );
};
export function toggleDay(n) {
  const k = S.pick,
    ids = (k.days[n ?? k.day] || day()).ids;
  if (ids.every((id) => k.picked.includes(id))) {
    k.picked = k.picked.filter((id) => !ids.includes(id));
    app.render();
    app.refresh();
    return;
  }
  const fresh = ids.filter((id) => !k.picked.includes(id)),
    fit = fresh.slice(0, room() - k.picked.length);
  fit.forEach((id, i) =>
    setTimeout(() => toggle(id, true), calm() ? 0 : i * 70),
  );
  if (fit.length < fresh.length) full();
}
export function unfold(open = true) {
  const k = S.pick;
  if (!day()) return;
  const first = day().ids.findIndex((id) => !k.picked.includes(id));
  k.open = open;
  k.at = open ? Math.max(0, first) : 0;
  deck.jump(open ? k.at : k.day);
  app.render();
  spread.set(open ? 0.05 : 0.5).to(1);
}
export const go = (n) => deck.to(n);
/* ---- images ---- */
export const thumb = (id) => {
  const a = S.assets.get(id);
  if (a) return app.url(a.preview || a.blob);
  return thumbs.get(id) || "";
};
const near = (el) => {
  const r = el.getBoundingClientRect();
  return r.bottom > -300 && r.top < innerHeight + 300;
};
export function hydrate(root) {
  for (const img of root.querySelectorAll("img[data-thumb]:not([src])")) {
    const id = img.dataset.thumb;
    if (thumbs.has(id)) img.src = thumbs.get(id);
    else if (!queue.includes(id) && near(img)) queue.push(id);
  }
  // Only what is on screen is worth reading.
  queue = queue.filter((id) =>
    root.querySelector(`img[data-thumb="${CSS.escape(id)}"]`),
  );
  pump(root);
}
async function pump(root) {
  while (active < 4 && queue.length && S.pick?.source === "native") {
    const id = queue.shift();
    active++;
    native
      .photoThumbnail(id, 480)
      .then((blob) => {
        if (!blob) return;
        blobs.set(id, blob);
        thumbs.set(id, URL.createObjectURL(blob));
        for (const img of root.querySelectorAll(
          `img[data-thumb="${CSS.escape(id)}"]`,
        ))
          img.src = thumbs.get(id);
      })
      .catch(() => {})
      .finally(() => {
        active--;
        pump(root);
      });
  }
}
export function forget() {
  for (const u of thumbs.values()) URL.revokeObjectURL(u);
  thumbs.clear();
  blobs.clear();
  items.clear();
  landing.clear();
  queue = [];
}
let peekFrom = null;
export async function peek(id) {
  const a = S.assets.get(id);
  peekFrom = document
    .querySelector(`#app [data-p="${CSS.escape(id)}"] img`)
    ?.getBoundingClientRect();
  S.peek = { id, src: thumb(id) };
  app.render();
  growFrom(document.querySelector("#app .peek img"), peekFrom);
  if (a) {
    S.peek.src = app.url(a.displayBlob || a.blob);
    const img = new Image();
    img.src = S.peek.src;
    await img.decode().catch(() => (S.peek ? (S.peek.src = thumb(id)) : 0));
  } else {
    const blob = await native.photoThumbnail(id, 1200).catch(() => null);
    if (blob && S.peek?.id === id) S.peek.src = app.url(blob);
  }
  if (S.peek?.id === id) app.render();
}
export async function unpeek() {
  const el = document.querySelector("#app .peek img");
  el?.closest(".peek").classList.add("leaving");
  await growFrom(el, peekFrom, true);
  S.peek = null;
  app.render();
}
/* ---- the bar graph ---- */
const barAt = (e, el) => {
  const r = el.getBoundingClientRect(),
    n = deck.count();
  return clamp(Math.floor(((e.clientX - r.left) / r.width) * n), 0, n - 1);
};
export function scrub(e, el) {
  const n = barAt(e, el);
  if (n === Math.round(deck.spring.target)) return;
  deck.to(n);
  if (S.pick.view === "grid") showDay(n);
}
export function scrubKey(e) {
  const k = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key];
  if (!k) return;
  e.preventDefault();
  deck.to(deck.at + k);
  if (S.pick.view === "grid") showDay(deck.at + k);
}
export const showDay = (n, now = false) => {
  const roll = document.querySelector("#app .roll"),
    s = roll?.querySelector(`[data-day="${n}"]`);
  if (s)
    roll.scrollTo({
      top: s.offsetTop,
      behavior: now || calm() ? "auto" : "smooth",
    });
};
/** The graph follows the day at the top of the grid. */
export function rolled(roll) {
  hydrate(roll);
  if (deck.spring.moving) return;
  const s = [...roll.children].findLast(
      (q) => q.offsetTop <= roll.scrollTop + 60,
    ),
    seen = roll.querySelector(`[data-day="${deck.at}"]`),
    end = roll.scrollTop + roll.clientHeight >= roll.scrollHeight - 4;
  // At the very end several days share the screen: keep the one just chosen.
  if (end && seen && seen.offsetTop >= roll.scrollTop - 4) return;
  const n =
    end && roll.scrollTop > 4 ? deck.count() - 1 : Number(s?.dataset.day || 0);
  if (n !== deck.at) {
    deck.jump(n);
    S.pick.day = n;
    app.render();
  }
}
/* ---- fingers ----
   Sideways turns the days, up throws a photo into the template, down goes back
   to the days, holding enlarges. In the grid a sideways rub picks a run. */
let g = null,
  hold;
export let swallow = false; // the click after a gesture
export const listen = () => (swallow = false);
const cellAt = (e) =>
  document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-p]")?.dataset
    .p;
export function down(e) {
  const id = cellAt(e);
  g = { x: e.clientX, y: e.clientY, id, mode: "", speed: new Speed() };
  g.speed.add(e.clientX, e.clientY, e.timeStamp);
  clearTimeout(hold);
  if (S.pick.view === "flip") {
    deck.grab();
    rise.stop();
  }
  if (id && (S.pick.view === "grid" || S.pick.open))
    hold = setTimeout(() => {
      if (g && !g.mode) {
        g.mode = "peek";
        peek(id);
      }
    }, 380);
}
export function move(e) {
  if (!g || g.mode === "peek") return;
  g.speed.add(e.clientX, e.clientY, e.timeStamp);
  const dx = e.clientX - g.x,
    dy = e.clientY - g.y,
    grid = S.pick.view === "grid";
  if (!g.mode && Math.hypot(dx, dy) > 8) {
    clearTimeout(hold);
    const side = Math.abs(dx) > Math.abs(dy);
    g.mode = grid ? (side && g.id ? "rub" : "scroll") : side ? "turn" : "throw";
    if (g.mode === "rub") {
      g.on = !S.pick.picked.includes(g.id);
      toggle(g.id, g.on);
    }
  }
  if (g.mode === "turn") deck.drag(dx);
  if (g.mode === "throw") rise.set(dy > 0 ? dy * 0.45 : dy);
  if (g.mode === "rub") {
    const id = cellAt(e);
    if (id) toggle(id, g.on);
  }
}
export function up(e) {
  clearTimeout(hold);
  const was = g;
  g = null;
  if (!was) return;
  swallow = !!was.mode;
  setTimeout(() => (swallow = false), 80);
  const [vx, vy] = was.speed.get(),
    done = e.type === "pointerup",
    k = S.pick;
  if (!k) return;
  if (was.mode === "turn" || (!was.mode && k.view === "flip"))
    deck.release(done ? vx : 0);
  if (was.mode !== "throw") return;
  const y = rise.value;
  if (done && (y < -56 || vy < -520)) {
    if (!k.open) {
      rise.to(0);
      return unfold();
    }
    const id = day().ids[deck.at],
      card = document
        .querySelector(`#app [data-p="${CSS.escape(id)}"] img`)
        ?.getBoundingClientRect(),
      added = toggle(id, true, card);
    rise.to(0);
    // The next photo comes to hand by itself.
    if (added && k.picked.length < room())
      setTimeout(
        () =>
          S.pick === k &&
          k.open &&
          deck.at < day().ids.length - 1 &&
          go(deck.at + 1),
        calm() ? 0 : 160,
      );
    return;
  }
  if (done && k.open && (y > 40 || vy > 620)) {
    rise.to(0);
    return unfold(false);
  }
  rise.to(0, vy);
}
