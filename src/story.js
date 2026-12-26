import { clamp, place, createProject } from "./core.js";
import { drawScene } from "./render.js";
import { fontCSS } from "./fonts.js";
import { FONTS } from "./fonts.js";

/* The opening story: how a piece is made, told in five short scenes. It is
   drawn by the same code as real pieces, from the bundled example photos.
   scripts/intro-video.mjs saves the very same frames as a video file. */
export const SCENES = [0, 2.1, 5.3, 9.7, 14];
export const END = 16.6;
export const LINES = [
  "",
  "분위기를 고르고",
  "날짜를 넘겨 쏙 담고",
  "마음껏 꾸미면",
  "오늘이 한 장의 추억으로",
];
/** Rises quickly, goes a little too far, settles. */
const spring = (t, k = 7) =>
  t <= 0
    ? 0
    : 1 -
      Math.exp(-k * t) * (Math.cos(k * 0.9 * t) + 0.55 * Math.sin(k * 0.9 * t));
const smooth = (t) => {
  const v = clamp(t, 0, 1);
  return v * v * (3 - 2 * v);
};
const mix = (a, b, k) => a + (b - a) * k;
const WASH = [
  ["#f4ede2", "#ffd9b8"],
  ["#f6ead2", "#f6cf74"],
  ["#eef0ea", "#a9cbe4"],
  ["#fbe9e2", "#f3a998"],
  ["#f8ead0", "#f2c14e"],
];
const CUTS = [0, 0.36, 0.7, 1, 1.24, 1.42, 1.56, 1.68, 1.8];
const ORDER = [1, 0, 4, 3, 2, 5];
let set = null;
/** Pieces the story shows, made once from the example photos. */
function cast(demo) {
  if (set) return set;
  const base = demo("riviera");
  if (!base) return null;
  const blank = createProject([{ id: "" }]).items[0];
  set = {
    base,
    lisboa: demo("lisboa"),
    cafe: demo("cafe"),
    journal: demo("journal"),
    ghosts: base.items.map((_, i) => ({
      ...blank,
      id: "story-" + i,
      ghost: true,
    })),
  };
  return set;
}
function card(c, p, preview, x, y, w, angle = 0, opts) {
  const h = (w * 16) / 9;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.shadowColor = "rgba(80,45,20,.34)";
  c.shadowBlur = w * 0.09;
  c.shadowOffsetY = w * 0.04;
  c.fillStyle = "#eee";
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, w * 0.055);
  c.fill();
  c.shadowColor = "transparent";
  c.clip();
  c.translate(-w / 2, -h / 2);
  drawScene(c, p, w, h, preview, opts);
  c.restore();
}
function photo(c, preview, item, p, x, y, s, angle = 0, r = 0.08) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.shadowColor = "rgba(80,45,20,.3)";
  c.shadowBlur = s * 0.1;
  c.shadowOffsetY = s * 0.04;
  c.fillStyle = "#e4d8c8";
  c.beginPath();
  c.roundRect(-s / 2, -s / 2, s, s, s * r);
  c.fill();
  c.shadowColor = "transparent";
  c.clip();
  c.translate(-s / 2, -s / 2);
  preview.photo(c, p, item, s);
  c.restore();
}
function finger(c, x, y, r, a, press = 1) {
  if (a <= 0) return;
  c.save();
  c.globalAlpha = clamp(a, 0, 1);
  c.beginPath();
  c.arc(x, y, r * press, 0, 7);
  c.fillStyle = "rgba(255,255,255,.62)";
  c.shadowColor = "rgba(80,45,20,.4)";
  c.shadowBlur = r * 0.7;
  c.fill();
  c.shadowColor = "transparent";
  c.lineWidth = r * 0.12;
  c.strokeStyle = "#fff";
  c.stroke();
  c.restore();
}
function words(c, text, x, y, px, t, font) {
  if (t <= 0) return;
  c.save();
  c.globalAlpha = smooth(t * 3);
  c.translate(x, y + (1 - spring(t)) * px * 0.7);
  c.font = font;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#231d1a";
  c.fillText(text, 0, 0);
  c.restore();
}
export const sceneAt = (t) => SCENES.findLastIndex((s) => t >= s);
/** One picture of the story at `t` seconds. `foot` keeps room for controls. */
export function drawStory(c, W, H, t, preview, demo, { foot = 0 } = {}) {
  const q = cast(demo);
  if (!q) return;
  const n = sceneAt(t),
    u = t - SCENES[n],
    room = H - foot,
    U = Math.min(W, room * 0.5625), // one phone-wide unit on any screen
    X = W / 2,
    turn = smooth(u / 0.5);
  /* the room, washed in the colour of the scene */
  c.fillStyle = WASH[n][0];
  c.fillRect(0, 0, W, H);
  for (const [k, a] of [
    [Math.max(0, n - 1), 1 - turn],
    [n, turn],
  ]) {
    const g = c.createRadialGradient(
      X + Math.sin(t * 0.5) * W * 0.2,
      room * 0.34,
      0,
      X,
      room * 0.4,
      Math.max(W, H) * 0.75,
    );
    g.addColorStop(0, WASH[k][1]);
    g.addColorStop(1, WASH[k][1] + "00");
    c.globalAlpha = a * 0.75;
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
  }
  c.globalAlpha = 1;
  const items = q.base.items,
    big = Math.min(U * 0.68, room * 0.4),
    cy = room * 0.43,
    ui = `700 ${U * 0.074}px ${FONTS.clean.family}, sans-serif`;
  if (n === 0) {
    if (u < 1.8) {
      const at = CUTS.filter((v) => v <= u).length - 1,
        side = Math.max(W, H) * (1.02 + 0.05 * (u - CUTS[at]));
      c.translate((W - side) / 2, (H - side) / 2);
      preview.photo(c, q.base, items[ORDER[(at * 5 + 1) % 6]], side);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = "rgba(35,20,12,.26)";
      c.fillRect(0, 0, W, H);
      c.font = fontCSS("italic", U * 0.23);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#fffaf2";
      c.fillText("Stack", X, room * 0.47);
    } else
      photo(
        c,
        preview,
        items[0],
        q.base,
        X,
        cy,
        mix(Math.max(W, H), big, smooth((u - 1.8) / 0.3)),
      );
    return;
  }
  words(
    c,
    LINES[n],
    X,
    room * (n === 4 ? 0.9 : 0.875),
    U * 0.074,
    u - 0.12,
    ui,
  );
  if (n === 1) {
    // Swipe: Journal, Lisboa, then Riviera comes to rest and is chosen.
    const list = [q.journal, q.lisboa, q.base, q.cafe],
      pos = spring(u - 0.75, 6) + spring(u - 1.65, 6),
      pick = smooth((u - 2.6) / 0.5),
      come = spring(u, 6);
    list
      .map((p, i) => [p, i - pos])
      .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
      .forEach(([p, o]) => {
        const a = Math.min(2, Math.abs(o));
        if (Math.abs(o) > 1.9) return;
        c.globalAlpha = a > 0.5 ? 1 - pick : 1;
        card(
          c,
          p,
          preview,
          X + o * big * 0.96 * (1 + pick),
          cy + a * a * U * 0.02 + (1 - come) * room * 0.3,
          big * (1 - a * 0.12) * (1 + (a < 0.5 ? pick * 0.05 : 0)),
          clamp(o, -2, 2) * 0.09,
        );
      });
    c.globalAlpha = 1;
    for (const s of [0.62, 1.52]) {
      const k = (u - s) / 0.55;
      if (k > 0 && k < 1)
        finger(
          c,
          X + mix(U * 0.24, -U * 0.24, smooth(k)),
          cy + big * 0.5,
          U * 0.055,
          Math.sin(k * Math.PI) * 1.6,
        );
    }
    const k = (u - 2.35) / 0.45;
    if (k > 0 && k < 1)
      finger(
        c,
        X,
        cy,
        U * 0.055,
        Math.sin(k * Math.PI) * 1.6,
        1.15 - 0.4 * Math.sin(k * Math.PI),
      );
    return;
  }
  if (n === 2) {
    // The piece moves up; below it, days are turned and photos thrown in.
    // Once the page is full the row drops away and the piece comes forward.
    const k = spring(u, 6) * (1 - spring(u - 3.75, 6)),
      dock = mix(big * 1.05, U * 0.4, k),
      dy = mix(cy, room * 0.255, k),
      dh = (dock * 16) / 9,
      first = 0.75,
      each = 0.5,
      placed = items.map((item, i) =>
        u > first + i * each + 0.42 ? item : q.ghosts[i],
      ),
      p = { ...q.base, items: placed },
      s = U * 0.44,
      ry = room * 0.63 + (1 - k) * room * 0.6,
      pos = items.reduce(
        (v, _, i) => v + spring(u - first - i * each - 0.1, 9),
        0,
      );
    card(c, p, preview, X, dy, dock);
    // Bars: how many photos each day holds.
    const bars = [3, 6, 2, 5, 4, 7, 3, 5, 2, 6, 4];
    bars.forEach((v, i) => {
      c.fillStyle = i < pos + 2 ? "#ff6a4d" : "rgba(60,40,25,.32)";
      c.beginPath();
      const bh = v * U * 0.0095;
      c.roundRect(
        X + (i - 5) * U * 0.06 - U * 0.007,
        room * 0.812 + (1 - k) * room * 0.6 - bh,
        U * 0.018,
        bh,
        U * 0.007,
      );
      c.fill();
    });
    for (let i = items.length + 1; i >= 0; i--) {
      const o = i - pos,
        a = Math.abs(o);
      if (o < -0.5 || a > 2.2) continue;
      c.globalAlpha = clamp(
        (i < items.length || o > 0.4 ? 1 : 0) * (2.2 - a),
        0,
        1,
      );
      photo(
        c,
        preview,
        items[i % 6],
        q.base,
        X + o * s * 0.86,
        ry + a * a * s * 0.03,
        s * (1 - Math.min(a, 2) * 0.15),
        clamp(o, -2, 2) * 0.11,
      );
    }
    c.globalAlpha = 1;
    items.forEach((item, i) => {
      const f = (u - first - i * each) / 0.44;
      if (f <= 0 || f >= 1) return;
      const g = place(q.base, dock, dh, 6, i),
        e = smooth(f),
        rise = 1 - Math.pow(1 - f, 1.8);
      photo(
        c,
        preview,
        item,
        q.base,
        mix(X, X - dock / 2 + g.x, e),
        mix(ry, dy - dh / 2 + g.y - g.w * 0.05, rise),
        mix(s, g.w * 0.92, e),
        mix(0, g.angle, e),
        mix(0.08, 0.02, e),
      );
      if (f < 0.6)
        finger(
          c,
          X,
          mix(ry + s * 0.2, ry - s * 0.35, f / 0.6),
          U * 0.05,
          Math.sin((f / 0.6) * Math.PI) * 1.4,
        );
    });
    return;
  }
  if (n === 3) {
    // Tap the page for a new colour, tint the cards, drop stickers on.
    const k = spring(u, 6),
      w = mix(big * 1.05, big * 1.1, k),
      y = cy,
      h = (w * 16) / 9,
      steps = [
        { at: 0, set: {} },
        { at: 0.8, set: { background: "#f0b8a8" } },
        { at: 1.5, set: { background: "#2f55a8" } },
        { at: 2.25, set: { background: "#2f55a8", tint: "#f6dc8c" } },
      ],
      add = [
        ["e-sun", 0.24, 0.85, 0.2, 0.15, 2.7],
        ["e-croissant", 0.26, 0.14, 0.93, -0.2, 3],
        ["e-ciao", 0.3, 0.5, 0.63, -0.12, 3.3],
      ].filter((v) => u > v[5]),
      stickers = [
        ...q.base.stickers,
        ...add.map(([kind, size, x, yy, rotation, at]) => ({
          id: kind,
          kind,
          size: Math.max(0.02, size * spring(u - at, 9)),
          x,
          y: yy,
          rotation,
          color: "#342e29",
        })),
      ],
      at = steps.findLastIndex((v) => u >= v.at),
      now = { ...q.base, ...steps[at].set, stickers },
      grow = (u - steps[at].at) / 0.55;
    if (at && grow < 1) {
      card(c, { ...q.base, ...steps[at - 1].set, stickers }, preview, X, y, w);
      c.save();
      c.beginPath();
      c.arc(
        X - w * 0.42,
        y + h * 0.36,
        Math.hypot(w, h) * 1.15 * smooth(grow),
        0,
        7,
      );
      c.clip();
      card(c, now, preview, X, y, w);
      c.restore();
    } else card(c, now, preview, X, y, w);
    for (const s of [0.8, 1.5]) {
      const f = (u - s + 0.2) / 0.5;
      if (f > 0 && f < 1)
        finger(
          c,
          X - w * 0.42,
          y + h * 0.36,
          U * 0.05,
          Math.sin(f * Math.PI) * 1.6,
          1.15 - 0.4 * Math.sin(f * Math.PI),
        );
    }
    return;
  }
  // Three finished pieces open like a hand of cards.
  const open = spring(u - 0.1, 5.5),
    w = Math.min(U * 0.56, room * 0.34),
    y = room * 0.38;
  for (const [p, a] of [
    [q.lisboa, -1],
    [q.cafe, 1],
    [q.base, 0],
  ])
    card(
      c,
      p,
      preview,
      X + a * open * w * 0.52,
      y + Math.abs(a) * open * w * 0.09,
      mix(big * 1.1, w, open) * (1 - Math.abs(a) * 0.1),
      a * open * 0.17,
    );
  words(
    c,
    "Stack",
    X,
    room * 0.795,
    U * 0.2,
    u - 0.45,
    fontCSS("italic", U * 0.17),
  );
}
