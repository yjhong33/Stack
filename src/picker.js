import { S, app } from "./state.js";
import { clamp } from "./core.js";
import { isNative } from "./platform.js";
import * as native from "./nativeAssets.js";

/* Choosing photos by day. The browser version shows photos brought in before;
   the iOS version reads the photo library month by month after permission. */

export const MAX = 24;
const thumbs = new Map(); // iOS photo id -> object URL
let queue = [],
  active = 0;

const monthOf = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export const monthLabel = (m) => {
  const [y, n] = m.split("-");
  return `${y}년 ${Number(n)}월`;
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
export const picked = () => S.pick?.picked || [];
export const room = () => MAX - (S.adding ? S.p.items.length : 0);
export const day = () => S.pick.days[S.pick.day];

/** Grid cells sized so a day fits without scrolling; the rest goes to pages. */
export function grid(count = day()?.ids.length || 0) {
  const whole = cells(0);
  return count > whole.per ? cells(48) : whole;
}
function cells(pager) {
  const { w, h, land } = S.size,
    width = land ? w - 32 - 316 : w - 32,
    height = (land ? h - 16 - 104 : h - 24 - 324) - pager,
    cols = Math.max(3, Math.round(width / 124)),
    cw = Math.floor((width - 8 * (cols - 1)) / cols),
    rows = Math.max(1, Math.floor((height + 8) / (cw * 0.9 + 8)));
  return {
    cols,
    rows,
    width,
    height,
    cw,
    cell: Math.floor(Math.min(cw, (height - 8 * (rows - 1)) / rows)),
    per: rows * cols,
  };
}
const base = (month) => ({
  source: isNative() ? "native" : "web",
  month,
  days: [],
  entries: new Map(),
  picked: [],
  view: "grid",
  day: 0,
  page: 0,
  open: false,
  at: 0,
  tray: -1,
  loading: false,
  older: null,
  newer: null,
});
async function load(month, last = true) {
  const k = S.pick;
  k.month = month;
  let photos;
  if (k.source === "native") {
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
  k.page = 0;
  k.open = false;
  k.at = 0;
  app.render();
}
export async function openBrowser() {
  const months = webPhotos()
      .map((a) => a.date?.slice(0, 7))
      .filter(Boolean)
      .sort(),
    month = isNative()
      ? monthOf(new Date())
      : months.at(-1) || monthOf(new Date());
  S.pick = base(month);
  await app.go("browse");
  await load(month);
}
export const reload = () => load(S.pick.month);
export const toMonth = (m) => /^\d{4}-\d{2}$/.test(m) && load(m);
export function stepMonth(n) {
  const [y, m] = S.pick.month.split("-").map(Number);
  return load(monthOf(new Date(y, m - 1 + n, 15)), n < 0);
}
export function toggle(id, force) {
  const k = S.pick,
    has = k.picked.includes(id);
  if (force === has) return;
  if (!has && k.picked.length >= room())
    return app.toast(`한 스택에 ${MAX}장까지 담을 수 있어요`);
  k.picked = has ? k.picked.filter((v) => v !== id) : [...k.picked, id];
  k.tray = -1;
  app.render();
}
export function toggleDay() {
  const k = S.pick,
    ids = day().ids;
  if (ids.every((id) => k.picked.includes(id)))
    k.picked = k.picked.filter((id) => !ids.includes(id));
  else {
    const all = [...new Set([...k.picked, ...ids])];
    if (all.length > room()) app.toast(`한 스택에 ${MAX}장까지 담을 수 있어요`);
    k.picked = all.slice(0, room());
  }
  k.tray = -1;
  app.render();
}
export function turn(n) {
  const k = S.pick;
  if (!day()) return;
  if (k.view === "flip") {
    if (k.open) k.at = clamp(k.at + n, 0, day().ids.length - 1);
    else k.day = clamp(k.day + n, 0, k.days.length - 1);
  } else {
    const pages = (d) => Math.ceil(d.ids.length / grid(d.ids.length).per);
    if (k.page + n >= 0 && k.page + n < pages(day())) k.page += n;
    else if (k.days[k.day + n]) {
      k.day += n;
      k.page = n > 0 ? 0 : pages(day()) - 1;
    }
  }
  app.render();
}
export function moveTray(n) {
  const k = S.pick,
    j = k.tray + n;
  if (j < 0 || j >= k.picked.length) return;
  [k.picked[k.tray], k.picked[j]] = [k.picked[j], k.picked[k.tray]];
  k.tray = j;
  app.render();
}
/* ---- images ---- */
export const thumb = (id) => {
  const a = S.pick?.entries.get(id);
  if (S.pick?.source === "native") return thumbs.get(id) || "";
  return a ? app.url(a.preview || a.blob) : "";
};
export function hydrate(root) {
  for (const img of root.querySelectorAll("img[data-thumb]:not([src])")) {
    const id = img.dataset.thumb;
    if (thumbs.has(id)) img.src = thumbs.get(id);
    else if (!queue.includes(id)) queue.push(id);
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
      .photoThumbnail(id, 360)
      .then((blob) => {
        if (!blob) return;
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
  queue = [];
}
export async function peek(id) {
  const a = S.pick.entries.get(id);
  S.peek = { id, src: thumb(id) };
  app.render();
  if (S.pick.source === "native") {
    const blob = await native.photoThumbnail(id, 1200).catch(() => null);
    if (blob && S.peek?.id === id) {
      S.peek.src = app.url(blob);
      app.render();
    }
  } else if (a.displayBlob) {
    S.peek.src = app.url(a.displayBlob);
    app.render();
  }
}
/* ---- fingers: up and down picks a run, sideways turns, holding enlarges ---- */
let g = null,
  hold;
export let swallow = false; // the click after a gesture
const cellAt = (e) =>
  document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-p]")?.dataset
    .p;
export function down(e) {
  const id = cellAt(e);
  g = { x: e.clientX, y: e.clientY, id, mode: "" };
  clearTimeout(hold);
  if (id && (S.pick.view === "grid" || S.pick.open))
    hold = setTimeout(() => {
      if (g && !g.mode) {
        g.mode = "peek";
        peek(id);
      }
    }, 420);
}
export function move(e) {
  if (!g || g.mode === "peek" || g.mode === "swipe") return;
  const dx = Math.abs(e.clientX - g.x),
    dy = Math.abs(e.clientY - g.y);
  if (!g.mode && Math.hypot(dx, dy) > 9) {
    clearTimeout(hold);
    g.mode = dy > dx && g.id && S.pick.view === "grid" ? "rub" : "swipe";
    if (g.mode === "rub") {
      g.on = !S.pick.picked.includes(g.id);
      toggle(g.id, g.on);
    }
  }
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
  setTimeout(() => (swallow = false), 0);
  if (was.mode === "swipe" && e.type === "pointerup") {
    const dx = e.clientX - was.x;
    if (Math.abs(dx) > 40) turn(dx < 0 ? 1 : -1);
  }
}
