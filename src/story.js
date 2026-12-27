import { clamp, place, perScene, createProject } from "./core.js";
import { drawScene } from "./render.js";
import { FONTS, fontCSS } from "./fonts.js";

/* The opening story, told with paper prints from start to end. Prints fall
   into a pile; the same prints try the layouts; a day is picked; one is
   written on and coloured; and the finished page becomes one print itself. It is
   drawn by the same code as real pieces, from the bundled example photos.
   scripts/intro-video.mjs saves the very same frames as a video file. */
/** Playing speed. The times inside each scene are written for 1. */
const RATE = 1.1;
export const SCENES = [0, 2.6, 6.6, 12.1, 17.2].map((s) => s / RATE);
export const END = 20.4 / RATE;
export const LINES = [
  "",
  "템플릿을 고르고",
  "날짜별로 사진을 담고",
  "취향대로 꾸미면",
  "오늘 하루가 한 장으로",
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
const PAPER = "#f8f4ea";
/* The second scene's layouts, in the order they are tapped. */
const LAYOUTS = [
  ["stack", 0],
  ["grid", 0.95],
  ["cover", 1.8],
  ["scatter", 2.65],
];
/* The fourth scene: card colours offered, and what is laid on the page. */
const TINTS = [PAPER, "#fffdf8", "#ece2cf", "#e6d6ae", "#e8c3c8"];
const LAID = [
  ["e-tulip", 0.24, 0.86, 0.17, 0.15, 3.75],
  ["e-camera", 0.25, 0.15, 0.93, -0.2, 3.95],
  ["e-bow", 0.27, 0.5, 0.64, -0.12, 4.15],
];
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
/** When a photo lands or a layout changes, to be felt as well as seen. */
export const BEATS = [
  ...[0, 1, 2, 3, 4].map((i) => SCENES[0] + (0.55 + i * 0.17 + 0.26) / RATE),
  ...LAYOUTS.slice(1).map(([, s]) => SCENES[1] + s / RATE),
  ...[0, 1, 2, 3, 4, 5].map((i) => SCENES[2] + (1.95 + i * 0.46 + 0.42) / RATE),
];
let set = null;
/** Pieces the story shows, made once from the example photos. */
function cast(demo) {
  if (set) return set;
  const base = demo("scatter");
  if (!base) return null;
  const blank = createProject([{ id: "" }]).items[0],
    // Writing comes in the fourth scene; until then the prints are bare.
    bare = base.items.map((i) => ({ ...i, caption: "" }));
  set = {
    base,
    bare,
    cascade: demo("cascade"),
    cover: { ...demo("cover"), ratio: "9:16" },
    ghosts: base.items.map((_, i) => ({
      ...blank,
      id: "story-" + i,
      ghost: true,
    })),
  };
  return set;
}
/** Pages are drawn at one size and scaled, so a growing page stays smooth. */
let sheet = 400;
function page(c, p, w, preview, opts) {
  c.scale(w / sheet, w / sheet);
  drawScene(c, p, sheet, (sheet * 16) / 9, preview, opts);
}
function card(c, p, preview, x, y, w, angle = 0, opts) {
  const h = (w * 16) / 9;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.shadowColor = "rgba(0,0,0,.34)";
  c.shadowBlur = w * 0.09;
  c.shadowOffsetY = w * 0.04;
  c.fillStyle = "#eee";
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, w * 0.055);
  c.fill();
  c.shadowColor = "transparent";
  c.clip();
  c.translate(-w / 2, -h / 2);
  page(c, p, w, preview, opts);
  c.restore();
}
function photo(c, preview, item, p, x, y, s, angle = 0, r = 0.08, h = s) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.shadowColor = "rgba(0,0,0,.3)";
  c.shadowBlur = s * 0.1;
  c.shadowOffsetY = s * 0.04;
  c.fillStyle = "#1c1c21";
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
/** One print. `ink` writes its words from left to right,
    `px` keeps one drawing while the size moves. */
function print(c, preview, p, item, x, y, w, angle, { ink = 1, px = w } = {}) {
  const h = w * 1.24,
    draw = (v) => {
      const t = preview.tile(p, v, px, {
          strip: false,
          number: 1,
          shade: true,
        }),
        e = (t.edge || 0) * w;
      c.drawImage(t, -w / 2 - e, -h / 2 - e, w + 2 * e, h + 2 * e);
    };
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  draw({ ...item, caption: "" });
  if (ink > 0 && item.caption) {
    c.save();
    c.beginPath();
    c.rect(-w * 0.49, -h / 2 + w * 0.95, w * 0.98 * ink, w * 0.28);
    c.clip();
    draw(item);
    c.restore();
  }
  c.restore();
}
/** A finished page set in a print of its own. `k` closes the paper around it. */
function framed(c, p, preview, x, y, w, angle, k, text = "", ink = 0) {
  const h = (w * 16) / 9,
    side = w * 0.075 * k,
    foot = w * 0.33 * k;
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.shadowColor = "rgba(0,0,0,.42)";
  c.shadowBlur = w * 0.1;
  c.shadowOffsetY = w * 0.04;
  c.fillStyle = PAPER;
  c.beginPath();
  c.roundRect(
    -w / 2 - side,
    -h / 2 - side,
    w + 2 * side,
    h + side + foot,
    w * mix(0.055, 0.012, k),
  );
  c.fill();
  c.shadowColor = "transparent";
  c.save();
  c.beginPath();
  c.roundRect(-w / 2, -h / 2, w, h, w * mix(0.055, 0.008, k));
  c.clip();
  c.translate(-w / 2, -h / 2);
  page(c, p, w, preview);
  c.restore();
  if (ink > 0) {
    c.beginPath();
    c.rect(-w / 2, h / 2, w * ink, foot);
    c.clip();
    c.font = fontCSS("caveat", w * 0.15);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#39322b";
    c.fillText(text, 0, h / 2 + foot * 0.5);
  }
  c.restore();
}
/** Where a layout puts its prints, as shares of the page. */
const spots = (p) => {
  const n = Math.min(perScene(p), p.items.length);
  return new Map(
    p.items.slice(0, n).map((item, i) => {
      const g = place(p, 900, 1600, n, i);
      return [
        item.id,
        { x: g.x / 900, y: g.y / 1600, w: g.w / 900, angle: g.angle },
      ];
    }),
  );
};
function finger(c, x, y, r, a, press = 1) {
  if (a <= 0) return;
  c.save();
  c.globalAlpha = clamp(a, 0, 1);
  c.beginPath();
  c.arc(x, y, r * press, 0, 7);
  c.fillStyle = "rgba(255,255,255,.62)";
  c.shadowColor = "rgba(0,0,0,.4)";
  c.shadowBlur = r * 0.7;
  c.fill();
  c.shadowColor = "transparent";
  c.lineWidth = r * 0.12;
  c.strokeStyle = "#fff";
  c.stroke();
  c.restore();
}
/** A finger that comes down at `at`, presses and leaves. */
function tapAt(c, u, at, x, y, r) {
  const f = (u - at + 0.22) / 0.5,
    v = Math.sin(clamp(f, 0, 1) * Math.PI);
  if (f > 0 && f < 1) finger(c, x, y, r, v * 1.6, 1.15 - 0.4 * v);
}
function words(c, text, x, y, px, t, font, a = 1, rise = 0.7) {
  if (t <= 0) return;
  c.save();
  c.globalAlpha = a * smooth(t * 3);
  c.translate(x, y + (1 - spring(t)) * px * rise);
  c.font = font;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = "#f4f4f2";
  c.fillText(text, 0, 0);
  c.restore();
}
export const sceneAt = (t) => SCENES.findLastIndex((s) => t >= s);
/** One picture of the story at `t` seconds. `head` and `foot` keep room for the
    status bar and controls; `quiet` leaves out the lines of text. */
export function drawStory(
  c,
  W,
  H,
  t,
  preview,
  demo,
  { head = 0, foot = 0, quiet = false } = {},
) {
  const q = cast(demo);
  if (!q) return;
  const n = sceneAt(t),
    u = (t - SCENES[n]) * RATE,
    room = H - head - foot,
    U = Math.min(W, room * 0.5625), // one phone-wide unit on any screen
    X = W / 2;
  c.fillStyle = "#151719";
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;
  c.translate(0, head);
  const items = q.base.items,
    PW = Math.min(U * 0.55, room * 0.31), // the page, with room for a tray
    PH = (PW * 16) / 9,
    PY = room * 0.355,
    tip = U * 0.052,
    ui = `700 ${U * 0.074}px ${FONTS.clean.family}, sans-serif`,
    pile = { ...q.base, items: q.bare, motion: "stack" },
    mark = (t, a, y = 0.8) =>
      words(
        c,
        "Stack",
        X,
        room * y,
        U * 0.22,
        t,
        fontCSS("tail", U * 0.22),
        a,
        0.15,
      );
  sheet = Math.round(PW * 1.16);
  if (n === 0) {
    // The very first frame already shows a photo and the name. More fall on it.
    const near = mix(1.6, 1.38, smooth((u - 0.5) / 0.7));
    q.bare.forEach((item, i) => {
      const g = place(pile, PW, PH, 6, i),
        f = i ? (u - 0.55 - (i - 1) * 0.17) / 0.34 : 1;
      if (f <= 0) return;
      const e = 1 - Math.pow(1 - clamp(f, 0, 1), 3),
        from = i % 2 ? 1 : -1;
      print(
        c,
        preview,
        pile,
        item,
        X + (g.x - PW / 2) * near + from * (1 - e) * W * 0.75,
        PY * 1.06 + (g.y - PH / 2) * near - (1 - e) * room * 0.16,
        g.w * near * (1 + (1 - e) * 0.25),
        g.angle + from * (1 - e) * 0.5,
        { px: Math.round(g.w * 1.62) },
      );
    });
    mark(9, 1, 0.725);
    return;
  }
  words(
    c,
    quiet ? "" : LINES[n],
    X,
    room * (n === 4 ? 0.915 : 0.885),
    U * 0.074,
    u - (n === 1 ? 0.32 : 0.12),
    ui,
  );
  if (n === 1) {
    // A page slides under the pile, and each tapped layout moves the prints.
    if (u < 0.25) mark(9, 1 - u / 0.25, 0.725);
    const at = LAYOUTS.findLastIndex(([, s]) => u >= s),
      of = (i) => ({ ...pile, motion: LAYOUTS[i][0] }),
      p = of(at),
      near = mix(1.38, 1, smooth(u / 0.5)),
      y = mix(PY * 1.06, PY, smooth(u / 0.5)),
      page = smooth((u - 0.08) / 0.4),
      go = at ? spring(u - LAYOUTS[at][1], 7) : 1;
    if (page < 1) {
      const w = PW * mix(0.8, 1, page),
        h = (w * 16) / 9;
      c.save();
      c.globalAlpha = page;
      c.beginPath();
      c.roundRect(X - w / 2, y - h / 2, w, h, w * 0.055);
      c.clip();
      c.drawImage(preview.ground(pile, PW, PH), X - w / 2, y - h / 2, w, h);
      c.restore();
      q.bare.forEach((item, i) => {
        const g = place(pile, PW, PH, 6, i);
        print(
          c,
          preview,
          pile,
          item,
          X + (g.x - PW / 2) * near,
          y + (g.y - PH / 2) * near,
          g.w * near,
          g.angle,
          { px: Math.round(g.w * 1.62) },
        );
      });
    } else {
      const before = at ? spots(of(at - 1)) : null;
      card(
        c,
        p,
        preview,
        X,
        y,
        PW,
        0,
        before ? { glide: { from: before, k: go } } : undefined,
      );
      // Prints the new layout has no room for lift off the page.
      if (before && go < 0.98) {
        const now = spots(p);
        q.bare.forEach((item) => {
          const b = before.get(item.id);
          if (!b || now.has(item.id)) return;
          c.save();
          c.globalAlpha = clamp(1 - go * 1.6, 0, 1);
          print(
            c,
            preview,
            pile,
            item,
            X + (b.x - 0.5) * PW,
            y + (b.y - 0.5) * PH - go * PH * 0.06,
            b.w * PW,
            b.angle,
            { px: Math.round(b.w * PW) },
          );
          c.restore();
        });
      }
    }
    const tw = U * 0.125,
      th = (tw * 16) / 9,
      ty = room * 0.742,
      tx = (i) => X + (i - 1.5) * U * 0.19,
      tray = spring(u - 0.3, 7);
    if (u > 0.3) {
      c.save();
      c.globalAlpha = smooth((u - 0.3) / 0.25);
      c.translate(0, (1 - tray) * room * 0.05);
      const slide = at ? mix(tx(at - 1), tx(at), go) : tx(0),
        gap = U * 0.016;
      LAYOUTS.forEach((_, i) => {
        c.save();
        c.beginPath();
        c.roundRect(tx(i) - tw / 2, ty - th / 2, tw, th, tw * 0.14);
        c.clip();
        c.translate(tx(i) - tw / 2, ty - th / 2);
        if (u > 0.55) drawScene(c, of(i), tw, th, preview);
        else c.drawImage(preview.ground(pile, tw, th), 0, 0);
        c.restore();
      });
      c.strokeStyle = "#9ab5cd";
      c.lineWidth = U * 0.008;
      c.beginPath();
      c.roundRect(
        slide - tw / 2 - gap,
        ty - th / 2 - gap,
        tw + 2 * gap,
        th + 2 * gap,
        tw * 0.14 + gap,
      );
      c.stroke();
      c.restore();
    }
    LAYOUTS.forEach(([, s], i) => i && tapAt(c, u, s, tx(i), ty, tip));
    return;
  }
  if (n === 2) {
    // The page empties. The picker as it is: the piece on top, a fan of days over the month's
    // bars. A day opens into its photos over the hours, and they are thrown in.
    // Then the row drops away and the piece comes forward.
    const k = spring(u, 6) * (1 - spring(u - 4.9, 6)),
      dock = mix(PW, U * 0.44, k),
      dy = mix(PY, room * 0.262, k),
      dh = (dock * 16) / 9,
      down = (1 - k) * room * 0.06,
      tray = smooth((u - 0.15) / 0.35) * (1 - smooth((u - 4.85) / 0.25)),
      first = 1.95,
      each = 0.46,
      lands = (i) => first + i * each + 0.42,
      full = items.filter((_, i) => u > lands(i)).length,
      p = {
        ...q.base,
        items: q.bare.map((item, i) =>
          i < full || u < 0.08 + i * 0.06 ? item : q.ghosts[i],
        ),
      },
      w = U * 0.25,
      h = w / 0.76,
      ry = room * 0.618 + down,
      line = room * 0.822 + down,
      open = smooth((u - 1.45) / 0.35),
      shown = open * tray,
      day = spring(u - 0.7, 8),
      pos = items
        .slice(1)
        .reduce((v, _, i) => v + spring(u - lands(i) + 0.12, 10), 0),
      small = (px, weight = 600) =>
        `${weight} ${U * px}px ${FONTS.clean.family}, sans-serif`;
    card(c, p, preview, X, dy, dock);
    const next = place(q.base, dock, dh, 6, full);
    if (full < 6 && k > 0.5 && u > 0.5) {
      c.save();
      c.globalAlpha = smooth((k - 0.5) * 2);
      c.translate(X - dock / 2 + next.x, dy - dh / 2 + next.y);
      c.rotate(next.angle);
      c.strokeStyle = "#9ab5cd";
      c.lineWidth = U * 0.007;
      c.shadowColor = "rgba(0,0,0,.8)";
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
        c.roundRect(x - U * 0.021, y - hh / 2, U * 0.042, hh, U * 0.012);
        c.fillStyle = "rgba(255,255,255,.18)";
        c.fill();
        c.lineWidth = U * 0.0055;
        c.strokeStyle = "#f4f4f2";
        c.stroke();
      };
    c.textAlign = "center";
    c.textBaseline = "middle";
    if (open < 1) {
      MONTH.forEach((v, i) => {
        const bh = U * (v ? 0.022 + 0.056 * Math.sqrt(v / 7) : 0.01);
        c.globalAlpha = (1 - open) * tray;
        c.fillStyle = v ? "rgba(154,181,205,.8)" : "rgba(255,255,255,.22)";
        c.beginPath();
        c.roundRect(
          left + (wide * (i + 0.5)) / 31 - U * 0.0035,
          line - bh,
          U * 0.007,
          bh,
          U * 0.005,
        );
        c.fill();
      });
      pill(
        left + (wide * (mix(19, 20, day) + 0.5)) / 31,
        line - U * 0.042,
        U * 0.115,
        (1 - open) * tray,
      );
    }
    if (shown > 0) {
      const at = (v) => left + wide * (0.02 + (0.96 * v) / 24),
        y = line - U * 0.055,
        i = clamp(Math.floor(pos), 0, 5),
        now = mix(TIMES[i][1], (TIMES[i + 1] || TIMES[i])[1], pos - i);
      c.globalAlpha = shown;
      c.fillStyle = "rgba(255,255,255,.22)";
      c.fillRect(left, y - U * 0.0025, wide, U * 0.005);
      TIMES.forEach(([, v], j) => {
        c.fillStyle = j < full ? "#9ab5cd" : "rgba(255,255,255,.62)";
        c.fillRect(at(v) - U * 0.004, y - U * 0.014, U * 0.008, U * 0.028);
      });
      c.fillStyle = "#a3a6b0";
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
            c.fillStyle = g < 0 ? "#2b2c32" : "#3a3b43";
            c.beginPath();
            c.roundRect(-w / 2, -h / 2, w, h, w * 0.07);
            c.fill();
            c.restore();
          }
          photo(c, preview, v.item, q.base, 0, 0, w, 0, 0.07, h);
          if (!v.plates) {
            // A chosen photo keeps its number, as in the app.
            const on = u > first + i * each,
              r = w * 0.115;
            c.beginPath();
            c.arc(w / 2 - r * 1.5, -h / 2 + r * 1.5, r, 0, 7);
            c.fillStyle = on ? "#9ab5cd" : "rgba(35,29,26,.2)";
            c.fill();
            c.lineWidth = w * 0.017;
            c.strokeStyle = on ? "#9ab5cd" : "#fff";
            c.stroke();
            if (on) {
              c.fillStyle = "#151719";
              c.font = small(0.034, 800);
              c.fillText(i + 1, w / 2 - r * 1.5, -h / 2 + r * 1.55);
              c.lineWidth = w * 0.032;
              c.beginPath();
              c.roundRect(-w / 2, -h / 2, w, h, w * 0.07);
              c.stroke();
            }
          }
          c.fillStyle = a < 0.5 ? "#f4f4f2" : "#a3a6b0";
          c.font = small(a < 0.5 ? 0.04 : 0.034, a < 0.5 ? 700 : 600);
          c.fillText(v.name, 0, h / 2 + U * 0.04);
          c.restore();
        });
    fan(
      DAYS.map(([name, i]) => ({ name, item: items[i], plates: true })),
      1 + day,
      1 + open * 0.5,
      (1 - open) * tray,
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
        s = mix(w * 1.06, g.w * 0.89, e),
        fx = mix(X, X - dock / 2 + g.x, e),
        fy = mix(ry, dy - dh / 2 + g.y, rise),
        lean = mix(0, g.angle, e);
      // The photo becomes a print on its way to the page.
      c.save();
      c.globalAlpha = smooth((f - 0.12) * 2.6);
      c.translate(fx, fy);
      c.rotate(lean);
      c.shadowColor = "rgba(0,0,0,.34)";
      c.shadowBlur = s * 0.12;
      c.shadowOffsetY = s * 0.05;
      c.fillStyle = PAPER;
      c.fillRect(-s * 0.562, -s * 0.697, s * 1.124, s * 1.394);
      c.restore();
      photo(
        c,
        preview,
        item,
        q.base,
        fx + Math.sin(lean) * s * 0.135 * e,
        fy - Math.cos(lean) * s * 0.135 * e,
        s,
        lean,
        mix(0.07, 0.004, e),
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
  // The finished page: one print in a new colour, a new paper, a few stickers.
  const piece = (u) => ({
    ...q.base,
    background: u >= 3.15 ? "#d3a3a4" : q.base.background,
    items: items.map((item, i) => ({
      ...item,
      tint: i || u < 1.75 ? "" : TINTS[3],
      caption: u < 2.45 + i * 0.09 ? "" : item.caption,
    })),
    stickers: LAID.filter((v) => u > v[5]).map(
      ([kind, size, x, y, rotation, at]) => ({
        id: kind,
        kind,
        size: Math.max(0.02, size * spring(u - at, 9)),
        x,
        y,
        rotation,
        color: "#342e29",
      }),
    ),
  });
  if (n === 3) {
    // Open one print, write on it, colour it, put it back. Then the page.
    const open = spring(u - 0.15, 6.5) * (1 - spring(u - 2.2, 6.5)),
      busy = u > 0.15 && u < 3.1,
      grow = mix(PW, PW * 1.16, smooth((u - 2.3) / 0.5)),
      y = mix(PY, room * 0.42, smooth((u - 2.3) / 0.5)),
      h = (grow * 16) / 9,
      now = piece(u),
      opts = { skip: busy ? 0 : -1 },
      wipe = (u - 3.15) / 0.6,
      px = X - grow * 0.42,
      py = y + h * 0.43;
    if (wipe > 0 && wipe < 1) {
      card(c, { ...now, background: q.base.background }, preview, X, y, grow);
      c.save();
      c.beginPath();
      c.arc(px, py, Math.hypot(grow, h) * 1.1 * smooth(wipe), 0, 7);
      c.clip();
      card(c, now, preview, X, y, grow);
      c.restore();
    } else card(c, now, preview, X, y, grow, 0, opts);
    if (busy) {
      const g = place(q.base, grow, h, 6, 0),
        big = U * 0.64,
        dim = clamp(open, 0, 1);
      c.save();
      c.globalAlpha = dim * 0.78;
      c.fillStyle = "#151719";
      c.fillRect(0, 0, W, room * 0.835);
      c.restore();
      const one = (tint, ink) =>
        print(
          c,
          preview,
          q.base,
          { ...items[0], tint },
          mix(X - grow / 2 + g.x, X, open),
          mix(y - h / 2 + g.y, room * 0.345, open),
          mix(g.w, big, open),
          mix(g.angle, -0.02, open),
          { ink, px: Math.round(big) },
        );
      const ink = smooth((u - 0.75) / 0.75),
        dye = smooth((u - 1.75) / 0.3);
      if (dye < 1) one("", ink);
      if (dye > 0) {
        c.save();
        c.globalAlpha = dye;
        one(TINTS[3], ink);
        c.restore();
      }
      /* the card colours, as in the app */
      const row = smooth((u - 0.45) / 0.3) * (1 - smooth((u - 2.15) / 0.2)),
        r = U * 0.042,
        sy = room * 0.725,
        sx = (i) => X + (i - 2) * U * 0.135;
      if (row > 0) {
        c.save();
        c.globalAlpha = row;
        TINTS.forEach((v, i) => {
          c.fillStyle = v;
          c.beginPath();
          c.arc(sx(i), sy, r, 0, 7);
          c.fill();
        });
        c.strokeStyle = "#9ab5cd";
        c.lineWidth = U * 0.008;
        c.beginPath();
        c.arc(mix(sx(0), sx(3), spring(u - 1.75, 9)), sy, r * 1.34, 0, 7);
        c.stroke();
        c.restore();
        tapAt(c, u, 1.75, sx(3), sy, tip);
      }
    }
    tapAt(c, u, 3.15, px, py, tip);
    return;
  }
  // The page is framed as one print and laid on two others.
  const shut = smooth(u / 0.4),
    fan = spring(u - 0.5, 5.5),
    w = mix(PW * 1.16, Math.min(U * 0.43, room * 0.25), smooth(u / 0.55)),
    y = mix(room * 0.42, room * 0.345, smooth(u / 0.55));
  for (const [p, a] of [
    [q.cascade, -1],
    [q.cover, 1],
  ])
    if (u > 0.5)
      framed(
        c,
        p,
        preview,
        X + a * fan * w * 0.36,
        y + fan * w * 0.05,
        w * 0.94,
        a * fan * 0.2,
        1,
      );
  framed(
    c,
    piece(9),
    preview,
    X,
    y,
    w * (1 + 0.05 * Math.sin(clamp((u - 0.35) / 0.35, 0, 1) * Math.PI)),
    -0.025 * fan,
    shut,
    "today",
    smooth((u - 0.95) / 0.55),
  );
  mark(u - 1.25);
}
