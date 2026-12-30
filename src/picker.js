import { S, app } from "./state.js";
import {
  pageOf,
  clamp,
  createProject,
  perScene,
  isCut,
  place,
  cardShape,
  timeline,
} from "./core.js";
import { drawScene } from "./render.js";
import { isNative, buzz } from "./platform.js";
import { isSample } from "./media.js";
import { TEMPLATES } from "./templates.js";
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
  const r = pageOf(p)[0] / pageOf(p)[1],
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
        tall = q.w * cardShape(p, item, isCut(p)).h;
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
  c.shadowColor = "rgba(0,0,0,.55)";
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
  // The place the next photo will take.
  const next = spots(W, H).list.find((q) => q.item.ghost && !landing.size);
  if (next && S.pick?.days.length) {
    c.translate(next.x - box.x, next.y - box.y);
    c.rotate(next.angle);
    c.strokeStyle = "#9ab5cd";
    c.lineWidth = 2.5;
    c.shadowColor = "rgba(0,0,0,.8)";
    c.shadowBlur = 9 * u;
    c.beginPath();
    c.roundRect(-next.w / 2, -next.h / 2, next.w, next.h, 5);
    c.stroke();
  }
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
  view: "grid",
  day: 0,
  open: false,
  at: 0,
  loading: false,
  older: null,
  newer: null,
  album: null, // everything, or { id, title }
  albums: [],
});
const spread = new Spring(1, () => arrange(), { response: 0.5, damping: 0.72 }),
  rise = new Spring(0, () => arrange(), {
    response: 0.36,
    damping: 0.78,
    eps: 0.3,
  });
export const deck = new Deck({
  count: () => (S.pick?.open ? day()?.ids.length : S.pick?.days.length) || 0,
  step: () => sizes().step,
  paint: () => arrange(),
  index: (n) => {
    const k = S.pick;
    if (!k) return;
    if (k.open) k.at = n;
    else k.day = n;
    buzz();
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
    H = el?.clientHeight || 170,
    // Small enough to see two days on either side.
    w = Math.round(Math.min(clamp(H - 44, 64, 230) * 0.78, W * 0.27)),
    h = Math.round(w / 0.78);
  return { W, H, w, h, step: Math.max(w * 1.08, 84) };
}
/** Puts the cards in a fan, where the finger or the spring has them. */
export function arrange() {
  if (S.route !== "browse" || !S.pick) return;
  const { W, w, h, step } = sizes(),
    pos = deck.pos,
    s = spread.value;
  for (const el of document.querySelectorAll("#app .arc")) {
    const o = Number(el.dataset.n) - pos,
      a = Math.abs(o),
      own = a < 0.5 ? rise.value : 0,
      size = (1.06 - Math.min(a, 1) * 0.14) * (1 + own / 900);
    el.style.width = w + "px";
    el.style.height = h + "px";
    el.style.margin = `${-h / 2 - 12}px 0 0 ${-w / 2}px`;
    el.style.transform = `translate3d(${o * step * s}px,${Math.min(a * a * 7, 90) + own}px,0) rotate(${clamp(o, -4, 4) * 5 * s}deg) scale(${size})`;
    el.style.zIndex = 20 - Math.round(a * 4);
    el.style.opacity =
      clamp(W / 2 / step + 1 - a, 0, 1) * (1 - Math.min(a, 3) * 0.14);
  }
  const lens = document.querySelector("#app .lens"),
    at = slots();
  if (!lens || !at.length) return;
  const v = clamp(pos, 0, at.length - 1),
    n = Math.floor(v),
    x = at[n] + ((at[n + 1] ?? at[n]) - at[n]) * (v - n);
  lens.style.transform = `translateX(${x * lens.parentNode.clientWidth}px)`;
}
/** Where each day stands in its month, or each photo in its day, from 0 to 1. */
export const monthDays = (m) => {
  const [y, n] = m.split("-").map(Number);
  return new Date(y, n, 0).getDate();
};
export function slots() {
  const k = S.pick;
  if (!day()) return [];
  if (k.open) {
    const { ids } = day(),
      times = ids.map((id) => k.entries.get(id)?.time);
    return times.every(Boolean)
      ? times.map((t) => {
          const [h, m] = t.split(":").map(Number);
          return 0.02 + (0.96 * (h * 60 + m)) / 1440;
        })
      : ids.map((_, i) => (i + 0.5) / ids.length);
  }
  const loose = k.days.some((d) => !d.key),
    n = monthDays(k.month) + (loose ? 1 : 0);
  return k.days.map(
    (d) => ((d.key ? Number(d.key.slice(8, 10)) : n) - 0.5) / n,
  );
}
async function load(month, last = true) {
  const k = S.pick,
    album = k.album?.id;
  k.month = month;
  let photos;
  if (k.source === "native" && S.access !== "prompt" && S.access !== "denied") {
    k.loading = true;
    app.render();
    try {
      const r = await native.listMonth(month, k.album?.id);
      if (S.pick !== k || k.month !== month || k.album?.id !== album) return;
      if (r.missing) {
        // The album was deleted in Photos meanwhile.
        k.album = null;
        app.toast("앨범을 찾을 수 없어 모든 사진을 보여드려요");
        return load(month, last);
      }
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
  k.way = last ? -1 : 1;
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
    app.toast(`${assets.length}장을 가져왔어요. ${room()}장까지 골라 주세요`);
}
const centre = (r) => ({
  left: r.left + r.width / 2 - 50,
  top: r.top + r.height / 2 - 50,
  width: 100,
  height: 100,
});
export const reload = () => load(S.pick.month);
export const toMonth = (m) => /^\d{4}-\d{2}$/.test(m) && load(m);
/** Albums are read when the list is opened. */
export async function readAlbums() {
  const k = S.pick;
  if (k.source !== "native" || !["granted", "limited"].includes(S.access))
    return;
  k.albums = await native.listAlbums();
  if (S.pick === k) app.render();
}
/** Shows one album, starting at the month closest to the one on screen. */
export async function toAlbum(id) {
  const k = S.pick;
  k.album = k.albums.find((a) => a.id === id) || null;
  await load(k.month);
  if (S.pick === k && !day() && (k.older || k.newer))
    await load(k.older || k.newer, !!k.older);
}
export function stepMonth(n) {
  const [y, m] = S.pick.month.split("-").map(Number);
  return load(monthOf(new Date(y, m - 1 + n, 15)), n < 0);
}
/** Example photos behave like one undated day. */
export function samples() {
  const k = S.pick,
    all = [...S.assets.values()].filter(isSample),
    // Those pictured in the template come first.
    show = TEMPLATES[S.tpl].show.map((i) => all[i]),
    list = [...show, ...all.filter((a) => !show.includes(a))],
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
    buzz("light");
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
  if (!flying) return (buzz("light"), true);
  const cv = document.querySelector('canvas[data-t="draft"]'),
    r = cv?.getBoundingClientRect(),
    to =
      r &&
      spots(r.width, r.height).list.find((q) => q.item.id === "ghost-" + id),
    land = () => {
      if (!landing.delete(id)) return;
      buzz("light");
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
      ? `사진은 ${limit()}장까지 넣을 수 있어요`
      : `이 템플릿은 ${limit()}장까지 넣을 수 있어요`,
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
/** The day before or after; past the ends, the next month with photos. */
export function stepDay(n) {
  const k = S.pick,
    to = k.day + n;
  if (!k.days[to]) {
    const month = n < 0 ? k.older : k.newer;
    if (month) load(month, n < 0).catch(() => {});
    return;
  }
  if (k.view === "flip" && !k.open) return deck.to(to);
  k.way = n;
  k.day = to;
  buzz();
  if (k.open) return unfold();
  deck.jump(to);
  app.render();
}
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
/* ---- the bar graph and the hours ---- */
/** The cards run along under the finger, through every day it passes. */
export function scrub(e, el) {
  const r = el.getBoundingClientRect(),
    v = (e.clientX - r.left) / r.width,
    at = slots();
  if (!at.length) return;
  const n = at.findIndex((x) => x >= v),
    to =
      n < 0
        ? at.length - 1
        : n === 0
          ? 0
          : n - 1 + (v - at[n - 1]) / (at[n] - at[n - 1] || 1);
  deck.spring.tune(0.12, 1).to(to);
}
export function scrubbed() {
  deck.spring.tune(0.46, 0.82);
  deck.to(Math.round(deck.spring.target));
}
export function scrubKey(e) {
  const k = { ArrowLeft: -1, ArrowRight: 1, ArrowDown: -1, ArrowUp: 1 }[e.key];
  if (!k) return;
  e.preventDefault();
  deck.to(deck.at + k);
}
export const rolled = (roll) => hydrate(roll);
/* ---- fingers ----
   Sideways turns the days, up throws a photo into the template, down goes back
   to the days, holding enlarges. */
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
    g.mode = grid ? (side ? "page" : "scroll") : side ? "turn" : "throw";
  }
  if (g.mode === "turn") deck.drag(dx);
  if (g.mode === "throw") rise.set(dy > 0 ? dy * 0.45 : dy);
  if (g.mode === "page") {
    const roll = document.querySelector("#app .roll"),
      n = dx < 0 ? 1 : -1,
      free =
        S.pick.days[S.pick.day + n] || (n < 0 ? S.pick.older : S.pick.newer);
    if (roll)
      roll.style.transform = `translateX(${dx * (free ? 0.9 : 0.25)}px)`;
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
  if (was.mode === "page") {
    const dx = e.clientX - was.x,
      roll = document.querySelector("#app .roll"),
      key = roll?.dataset.key;
    if (done && (Math.abs(dx) > 70 || (Math.abs(vx) > 420 && vx * dx > 0)))
      stepDay(dx < 0 ? 1 : -1);
    const now = document.querySelector("#app .roll");
    if (now && now.dataset.key === key) {
      const from = now.style.transform;
      now.style.transform = "";
      if (!calm())
        now.animate([{ transform: from }, { transform: "none" }], {
          duration: 320,
          easing: "cubic-bezier(.2,.9,.25,1)",
        });
    }
  }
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
