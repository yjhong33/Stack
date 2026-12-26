import { clamp, place, createProject } from "./core.js";
import { drawScene } from "./render.js";
import { drawNight } from "./nightArt.js";
import { fontCSS } from "./fonts.js";
import { FONTS } from "./fonts.js";

/* The opening story: how a piece is made, told in five short scenes. It is
   drawn by the same code as real pieces, from the bundled example photos.
   scripts/intro-video.mjs saves the very same frames as a video file. */
export const SCENES = [0, 2.1, 5.3, 10.9, 15.2];
export const END = 17.8;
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
  ["#0e0b20", "#ff5d8f"],
  ["#0e0b20", "#8a3fb8"],
  ["#0e0b20", "#2a6fa8"],
  ["#0e0b20", "#ff5d8f"],
  ["#0e0b20", "#ff8a5c"],
];
const CUTS = [0, 0.36, 0.7, 1, 1.24, 1.42, 1.56, 1.68, 1.8];
/* The third scene's month, its days beside the 21st, and the day's photos. */
const MONTH = [
  3, 2, 2, 0, 4, 0, 1, 3, 2, 0, 2, 5, 6, 7, 3, 2, 2, 0, 0, 4, 6, 3, 0, 4, 0, 0,
  0, 0, 0, 0, 0,
];
const DAYS = [
  ["12.17", 4],
  ["12.20", 5],
  ["12.21", 0],
  ["12.22", 2],
  ["12.24", 3],
];
const TIMES = [
  ["오전 8:10", 8.2],
  ["오전 10:30", 10.5],
  ["오후 12:40", 12.7],
  ["오후 3:05", 15.1],
  ["오후 5:20", 17.3],
  ["오후 7:30", 19.5],
];
let set = null;
/** Pieces the story shows, made once from the example photos. */
function cast(demo) {
  if (set) return set;
  const base = demo("sunset");
  if (!base) return null;
  const blank = createProject([{ id: "" }]).items[0];
  set = {
    base,
    city: demo("city"),
    motel: demo("motel"),
    midnight: demo("midnight"),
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
  c.shadowColor = "rgba(4,2,14,.34)";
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
function photo(c, preview, item, p, x, y, s, angle = 0, r = 0.08, h = s) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.shadowColor = "rgba(4,2,14,.3)";
  c.shadowBlur = s * 0.1;
  c.shadowOffsetY = s * 0.04;
  c.fillStyle = "#2c2546";
  c.beginPath();
  c.roundRect(-s / 2, -h / 2, s, h, s * r);
  c.fill();
  c.shadowColor = "transparent";
  c.clip();
  const side = Math.max(s, h);
  c.translate(-side / 2, -side / 2);
  preview.photo(c, p, item, side);
  c.restore();
}
function finger(c, x, y, r, a, press = 1) {
  if (a <= 0) return;
  c.save();
  c.globalAlpha = clamp(a, 0, 1);
  c.beginPath();
  c.arc(x, y, r * press, 0, 7);
  c.fillStyle = "rgba(255,255,255,.62)";
  c.shadowColor = "rgba(4,2,14,.4)";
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
  c.fillStyle = "#fff4e8";
  c.fillText(text, 0, 0);
  c.restore();
}
export const sceneAt = (t) => SCENES.findLastIndex((s) => t >= s);
let night = null; // the night outside, drawn once for each size
function backdrop(W, H) {
  if (night?.width !== Math.round(W) || night.height !== Math.round(H)) {
    night = document.createElement("canvas");
    night.width = Math.round(W);
    night.height = Math.round(H);
    drawNight(night.getContext("2d"), night.width, night.height);
  }
  return night;
}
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
  c.drawImage(backdrop(W, H), 0, 0);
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
    c.globalAlpha = a * 0.42;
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
      preview.photo(c, q.base, items[[0, 2, 3, 1][at % 4]], side);
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = "rgba(14,8,34,.34)";
      c.fillRect(0, 0, W, H);
      c.font = fontCSS("tail", U * 0.27);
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
    // Swipe: Midnight, City Lights, then Sunset Blvd comes to rest and is chosen.
    const list = [q.midnight, q.city, q.base, q.motel],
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
    // The picker as it is: the piece on top, a fan of days over the month's
    // bars. A day opens into its photos over the hours, and they are thrown in.
    // Then the row drops away and the piece comes forward.
    const k = spring(u, 6) * (1 - spring(u - 4.9, 6)),
      dock = mix(big * 1.05, U * 0.44, k),
      dy = mix(cy, room * 0.262, k),
      dh = (dock * 16) / 9,
      down = (1 - k) * room * 0.6,
      first = 1.95,
      each = 0.46,
      lands = (i) => first + i * each + 0.42,
      full = items.filter((_, i) => u > lands(i)).length,
      p = {
        ...q.base,
        items: items.map((item, i) => (i < full ? item : q.ghosts[i])),
      },
      w = U * 0.25,
      h = w / 0.76,
      ry = room * 0.618 + down,
      line = room * 0.822 + down,
      open = smooth((u - 1.45) / 0.35),
      shown = open * (1 - smooth((u - 4.85) / 0.25)),
      day = spring(u - 0.7, 8),
      pos = items
        .slice(1)
        .reduce((v, _, i) => v + spring(u - lands(i) + 0.12, 10), 0),
      small = (px, weight = 600) =>
        `${weight} ${U * px}px ${FONTS.clean.family}, sans-serif`;
    card(c, p, preview, X, dy, dock);
    const next = place(q.base, dock, dh, 6, full);
    if (full < 6 && k > 0.5) {
      c.save();
      c.globalAlpha = smooth((k - 0.5) * 2);
      c.translate(X - dock / 2 + next.x, dy - dh / 2 + next.y);
      c.rotate(next.angle);
      c.strokeStyle = "#ff5d8f";
      c.lineWidth = U * 0.007;
      c.shadowColor = "rgba(255,93,143,.9)";
      c.shadowBlur = U * 0.03;
      c.beginPath();
      c.roundRect(-next.w / 2, -next.h / 2, next.w, next.h, U * 0.012);
      c.stroke();
      c.restore();
    }
    /* what lies under the cards */
    const wide = U * 0.8,
      left = X - wide / 2,
      pill = (x, y, hh, a) => {
        c.globalAlpha = a;
        c.beginPath();
        c.roundRect(x - U * 0.021, y - hh / 2, U * 0.042, hh, U * 0.021);
        c.fillStyle = "rgba(255,255,255,.18)";
        c.fill();
        c.lineWidth = U * 0.0055;
        c.strokeStyle = "#fff4e8";
        c.stroke();
      };
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (open < 1) {
      MONTH.forEach((v, i) => {
        const bh = U * (v ? 0.022 + 0.056 * Math.sqrt(v / 7) : 0.01);
        c.globalAlpha = 1 - open;
        c.fillStyle = v ? "rgba(255,236,224,.5)" : "rgba(255,236,224,.28)";
        c.beginPath();
        c.roundRect(
          left + (wide * (i + 0.5)) / 31 - U * 0.005,
          line - bh,
          U * 0.01,
          bh,
          U * 0.005,
        );
        c.fill();
      });
      pill(
        left + (wide * (mix(19, 20, day) + 0.5)) / 31,
        line - U * 0.042,
        U * 0.115,
        1 - open,
      );
    }
    if (shown > 0) {
      const at = (v) => left + wide * (0.02 + (0.96 * v) / 24),
        y = line - U * 0.055,
        i = clamp(Math.floor(pos), 0, 5),
        now = mix(TIMES[i][1], (TIMES[i + 1] || TIMES[i])[1], pos - i);
      c.globalAlpha = shown;
      c.fillStyle = "rgba(255,236,224,.22)";
      c.fillRect(left, y - U * 0.0025, wide, U * 0.005);
      TIMES.forEach(([, v], j) => {
        c.fillStyle = j < full ? "#ff5d8f" : "rgba(255,236,224,.62)";
        c.fillRect(at(v) - U * 0.004, y - U * 0.014, U * 0.008, U * 0.028);
      });
      c.fillStyle = "#cbc1de";
      c.font = small(0.031, 500);
      for (const [v, name] of [
        [6, "오전 6시"],
        [12, "낮 12시"],
        [18, "오후 6시"],
      ])
        c.fillText(name, at(v), line - U * 0.004);
      pill(at(now), y, U * 0.082, shown);
    }
    /* the fan: days first, then the photos of the opened day */
    const fan = (list, mid, spread, alpha) =>
      list
        .map((v, i) => [v, i - mid, i])
        .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
        .forEach(([v, o, i]) => {
          const a = Math.abs(o);
          if (a > 2.8 || alpha <= 0) return;
          const size = 1.06 - Math.min(a, 1) * 0.14;
          c.save();
          c.globalAlpha =
            alpha * clamp(2.8 - a, 0, 1) * (1 - Math.min(a, 3) * 0.12);
          c.translate(X + o * w * 1.16 * spread, ry + a * a * U * 0.018);
          c.rotate(clamp(o, -3, 3) * 0.087 * spread);
          c.scale(size, size);
          for (const g of v.plates ? [-0.1, 0.09] : []) {
            c.save();
            c.translate(g * w * 0.7, -h * 0.04);
            c.rotate(g);
            c.fillStyle = g < 0 ? "#3b3160" : "#51437f";
            c.beginPath();
            c.roundRect(-w / 2, -h / 2, w, h, w * 0.14);
            c.fill();
            c.restore();
          }
          photo(c, preview, v.item, q.base, 0, 0, w, 0, 0.14, h);
          if (!v.plates) {
            // A chosen photo keeps its number, as in the app.
            const on = u > first + i * each,
              r = w * 0.115;
            c.beginPath();
            c.arc(w / 2 - r * 1.5, -h / 2 + r * 1.5, r, 0, 7);
            c.fillStyle = on ? "#ff5d8f" : "rgba(35,29,26,.2)";
            c.fill();
            c.lineWidth = w * 0.017;
            c.strokeStyle = on ? "#ff5d8f" : "#fff";
            c.stroke();
            if (on) {
              c.fillStyle = "#2a0716";
              c.font = small(0.034, 800);
              c.fillText(i + 1, w / 2 - r * 1.5, -h / 2 + r * 1.55);
              c.lineWidth = w * 0.032;
              c.beginPath();
              c.roundRect(-w / 2, -h / 2, w, h, w * 0.14);
              c.stroke();
            }
          }
          c.fillStyle = a < 0.5 ? "#fff4e8" : "#cbc1de";
          c.font = small(a < 0.5 ? 0.04 : 0.034, a < 0.5 ? 700 : 600);
          c.fillText(v.name, 0, h / 2 + U * 0.04);
          c.restore();
        });
    fan(
      DAYS.map(([name, i]) => ({ name, item: items[i], plates: true })),
      1 + day,
      1 + open * 0.5,
      1 - open,
    );
    fan(
      items.map((item, i) => ({ name: TIMES[i][0], item })),
      pos,
      mix(0.15, 1, spring(u - 1.45, 8)),
      shown,
    );
    c.globalAlpha = 1;
    items.forEach((item, i) => {
      const f = (u - first - i * each) / 0.42;
      if (f <= 0 || f >= 1) return;
      const g = place(q.base, dock, dh, 6, i),
        e = smooth(f),
        rise = 1 - Math.pow(1 - f, 1.8),
        s = mix(w * 1.06, g.w * 0.92, e);
      photo(
        c,
        preview,
        item,
        q.base,
        mix(X, X - dock / 2 + g.x, e),
        mix(ry, dy - dh / 2 + g.y - g.w * 0.05, rise),
        s,
        mix(0, g.angle, e),
        mix(0.14, 0.02, e),
        mix(h * 1.06, s, e),
      );
      if (f < 0.6)
        finger(
          c,
          X,
          mix(ry + h * 0.2, ry - h * 0.35, f / 0.6),
          U * 0.05,
          Math.sin((f / 0.6) * Math.PI) * 1.4,
        );
    });
    const turn = (u - 0.55) / 0.5,
      tap = (u - 1.22) / 0.42;
    if (turn > 0 && turn < 1)
      finger(
        c,
        X + mix(U * 0.2, -U * 0.16, smooth(turn)),
        ry + h * 0.15,
        U * 0.05,
        Math.sin(turn * Math.PI) * 1.6,
      );
    if (tap > 0 && tap < 1)
      finger(
        c,
        X,
        ry + h * 0.1,
        U * 0.05,
        Math.sin(tap * Math.PI) * 1.6,
        1.15 - 0.4 * Math.sin(tap * Math.PI),
      );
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
        { at: 0.8, set: { background: "#ff8a5c" } },
        { at: 1.5, set: { background: "#16405c" } },
        { at: 2.25, set: { background: "#16405c", tint: "#ffb454" } },
      ],
      add = [
        ["l-wheel", 0.24, 0.85, 0.2, 0.15, 2.7],
        ["l-cassette", 0.26, 0.14, 0.93, -0.2, 3],
        ["l-la", 0.3, 0.5, 0.63, -0.12, 3.3],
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
    [q.city, -1],
    [q.motel, 1],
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
    fontCSS("tail", U * 0.2),
  );
}
