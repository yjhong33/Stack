import { S, app } from "./state.js";
import { RATIOS, clamp } from "./core.js";
import { TEMPLATES } from "./templates.js";
import { Deck, Speed } from "./motion.js";
import * as stage from "./stage.js";

/* The first screen: finished pieces to swipe through. Choosing one decides how
   many photos come next. */
export const ratioOf = (t) => {
  const [w, h] = RATIOS[t.set.ratio || "9:16"];
  return w / h;
};
export function box() {
  const el = document.querySelector("#app .tpls"),
    W = el?.clientWidth || S.size.w,
    H = el?.clientHeight || S.size.h * 0.6;
  return { W, H, w: Math.round(Math.min(W * 0.78, (H - 24) * (9 / 16))) };
}
let settle = 0;
const show = () => {
  clearTimeout(settle);
  settle = setTimeout(
    () => S.route === "home" && stage.present(TEMPLATES[S.tpl].id),
    420,
  );
};
export const deck = new Deck({
  count: () => TEMPLATES.length,
  step: () => box().w * 0.92,
  paint: () => arrange(),
  index: (n) => {
    S.tpl = n;
    app.render();
    show();
  },
});
export const opened = () => {
  deck.jump(S.tpl);
  arrange();
  show();
};
export function arrange() {
  if (S.route !== "home") return;
  const { w } = box();
  for (const el of document.querySelectorAll("#app .tpl")) {
    const n = Number(el.dataset.n),
      o = n - deck.pos,
      a = Math.abs(o),
      h = w / ratioOf(TEMPLATES[n]);
    el.style.width = w + "px";
    el.style.height = h + "px";
    el.style.margin = `${-h / 2}px 0 0 ${-w / 2}px`;
    el.style.transform = `translate3d(${o * w * 0.92}px,${Math.min(a, 2) ** 2 * 12}px,0) rotate(${clamp(o, -2, 2) * 5}deg) scale(${1 - Math.min(a, 2) * 0.11})`;
    el.style.zIndex = 20 - Math.round(a * 4);
  }
}
let g = null;
export let moved = false; // the click after a swipe
export const listen = () => (moved = false);
export function down(e) {
  g = { x: e.clientX, y: e.clientY, on: false, speed: new Speed() };
  g.speed.add(e.clientX, e.clientY, e.timeStamp);
  deck.grab();
}
export function move(e) {
  if (!g) return;
  const dx = e.clientX - g.x;
  g.speed.add(e.clientX, e.clientY, e.timeStamp);
  if (!g.on && Math.abs(dx) > 7) g.on = true;
  if (g.on) deck.drag(dx);
}
export function up(e) {
  if (!g) return;
  moved = g.on;
  setTimeout(() => (moved = false), 80);
  deck.release(e.type === "pointerup" && g.on ? g.speed.get()[0] : 0);
  g = null;
}
