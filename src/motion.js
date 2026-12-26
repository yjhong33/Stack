/* Movement shared by every screen: springs that can be interrupted at any
   moment, and decks that follow the finger. Reduced motion jumps straight
   to the end state. */
export const calm = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const live = new Set();
let raf = 0,
  last = 0;
function tick(now) {
  const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000));
  last = now;
  for (const s of [...live]) s.advance(dt);
  raf = live.size ? requestAnimationFrame(tick) : 0;
}
export class Spring {
  /** `response` is seconds per swing, `damping` 1 settles without overshoot. */
  constructor(
    value,
    onChange,
    { response = 0.4, damping = 0.86, eps = 1e-3 } = {},
  ) {
    Object.assign(this, { value, target: value, velocity: 0, onChange, eps });
    this.tune(response, damping);
  }
  tune(response, damping) {
    const w = (2 * Math.PI) / response;
    this.k = w * w;
    this.c = 2 * damping * w;
    return this;
  }
  get moving() {
    return live.has(this);
  }
  to(target, velocity) {
    this.target = target;
    if (velocity !== undefined) this.velocity = velocity;
    if (calm()) return this.set(target);
    if (!live.has(this)) {
      live.add(this);
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }
    return this;
  }
  set(value) {
    live.delete(this);
    this.value = this.target = value;
    this.velocity = 0;
    this.onChange?.(value, false);
    return this;
  }
  stop() {
    live.delete(this);
    this.velocity = 0;
  }
  advance(dt) {
    const n = Math.ceil(dt / 0.004),
      h = dt / n;
    for (let i = 0; i < n; i++) {
      this.velocity +=
        (-this.k * (this.value - this.target) - this.c * this.velocity) * h;
      this.value += this.velocity * h;
    }
    if (
      Math.abs(this.value - this.target) < this.eps &&
      Math.abs(this.velocity) < this.eps * 12
    ) {
      live.delete(this);
      this.value = this.target;
      this.velocity = 0;
    }
    this.onChange?.(this.value, live.has(this));
  }
}
/** Finger speed over the last moments, in px per second. */
export class Speed {
  constructor() {
    this.list = [];
  }
  add(x, y, t) {
    this.list.push([x, y, t]);
    while (this.list.length > 2 && t - this.list[0][2] > 90) this.list.shift();
  }
  get() {
    const a = this.list[0],
      b = this.list.at(-1),
      dt = b && b[2] - a[2];
    return dt > 4
      ? [((b[0] - a[0]) / dt) * 1000, ((b[1] - a[1]) / dt) * 1000]
      : [0, 0];
  }
}
/** Cards side by side. Position 2.5 is halfway between cards 2 and 3. */
export class Deck {
  constructor({ count, step, paint, index = () => {}, past = () => {} }) {
    Object.assign(this, { count, step, index, past, at: 0 });
    this.draw = paint;
    this.spring = new Spring(0, (v) => this.changed(v), {
      response: 0.46,
      damping: 0.82,
    });
  }
  get pos() {
    return this.spring.value;
  }
  changed(v) {
    const n = clamp(Math.round(v), 0, Math.max(0, this.count() - 1));
    if (n !== this.at) {
      this.at = n;
      this.index(n);
    }
    this.draw(v);
  }
  jump(n) {
    this.at = n;
    this.spring.set(n);
  }
  to(n, velocity) {
    this.spring.to(clamp(n, 0, Math.max(0, this.count() - 1)), velocity);
  }
  grab() {
    this.spring.stop();
    this.from = this.pos;
  }
  drag(dx) {
    const end = this.count() - 1;
    let v = this.from - dx / this.step();
    if (v < 0) v *= 0.32;
    if (v > end) v = end + (v - end) * 0.32;
    this.spring.set(v);
  }
  release(vx) {
    const v = -vx / this.step(),
      end = this.count() - 1;
    if (this.pos < -0.22) this.past(-1);
    else if (this.pos > end + 0.22) this.past(1);
    // Carry on in the direction of the flick, at least one card.
    const reach = this.pos + v * 0.17,
      near = Math.round(reach);
    this.to(
      Math.abs(v) > 0.9 && near === Math.round(this.from)
        ? near + Math.sign(v)
        : near,
      v,
    );
  }
}
/** Sends a copy of a picture along a curve. Resolves when it lands. */
export function fly(src, from, to, { angle = 0, delay = 0 } = {}) {
  if (calm() || !src) return Promise.resolve();
  const el = document.createElement("img");
  el.src = src;
  el.className = "flying";
  el.alt = "";
  Object.assign(el.style, {
    width: from.w + "px",
    height: from.h + "px",
    left: from.x + "px",
    top: from.y + "px",
  });
  document.body.append(el);
  return new Promise((resolve) => {
    const dx = to.x + to.w / 2 - from.x - from.w / 2,
      dy = to.y + to.h / 2 - from.y - from.h / 2,
      sx = to.w / from.w,
      sy = to.h / from.h;
    const run = () => {
      const s = new Spring(
        0,
        (v, moving) => {
          const lead = 1 - Math.pow(1 - clamp(v, 0, 1), 1.7), // rises first
            swell = Math.sin(clamp(v, 0, 1) * Math.PI) * 0.12,
            m = (a, b) => a + (b - a) * v;
          el.style.transform = `translate(${dx * v}px,${dy * lead + (v > 1 ? dy * (v - 1) : 0)}px) rotate(${angle * v}rad) scale(${m(1, sx) + swell},${m(1, sy) + swell})`;
          el.style.borderRadius = `${m(18, 4) / Math.max(sx, 0.1)}px`;
          if (!moving || v > 0.995) {
            s.stop();
            el.remove();
            resolve();
          }
        },
        { response: 0.52, damping: 0.94, eps: 2e-3 },
      );
      s.to(1);
    };
    delay ? setTimeout(run, delay) : run();
  });
}
/** Grows an element out of the place it was opened from. */
export function growFrom(el, rect, back = false) {
  if (!el || !rect || calm()) return Promise.resolve();
  const r = el.getBoundingClientRect();
  if (!r.width || !r.height) return Promise.resolve();
  const s = Math.max(rect.width / r.width, rect.height / r.height),
    start = `translate(${rect.left + rect.width / 2 - r.left - r.width / 2}px,${rect.top + rect.height / 2 - r.top - r.height / 2}px) scale(${s})`,
    frames = [
      { transform: start, borderRadius: `${18 / s}px` },
      { transform: "none", borderRadius: "22px" },
    ];
  return el.animate(back ? frames.reverse() : frames, {
    duration: back ? 280 : 460,
    easing: back ? "cubic-bezier(.4,0,.2,1)" : "cubic-bezier(.2,1.06,.3,1)",
    fill: back ? "forwards" : "none",
  }).finished;
}
