import { FONTS } from "./fonts.js";
import { known, TEXT_STYLES } from "./stickers.js";
export const MODES = {
  scatter: "스크랩",
  stack: "스택",
  grid: "그리드",
  full: "네 컷",
  booth: "액자 네 컷",
  tall: "세로 네 컷",
  step: "엇갈린 네 컷",
  cuts: "네 컷 띠",
  strip: "포토부스",
  cover: "매거진",
  cascade: "하루 기록",
  wall: "모자이크",
};
export const RATIOS = {
  "9:16": [1080, 1920],
  "2:3": [1080, 1620], // photo paper: four pictures of 2:3 fill it
  "4:5": [1080, 1350],
  "1:1": [1080, 1080],
};
export const THEMES = {
  classic: {
    name: "Classic",
    paper: "#eee9dd",
    frame: "#e5dfcf",
    ink: "#342e29",
    filter: "saturate(.78) contrast(.94) sepia(.10)",
  },
  soft: {
    name: "Soft Film",
    paper: "#eee5e8",
    frame: "#faf2e8",
    ink: "#4c3f47",
    filter: "saturate(.64) contrast(.88) brightness(1.08)",
  },
  travel: {
    name: "Travel Notes",
    paper: "#dce3e7",
    frame: "#eee7d7",
    ink: "#2b465b",
    filter: "saturate(.8) contrast(.96) sepia(.12)",
  },
  birthday: {
    name: "Birthday",
    paper: "#efdedb",
    frame: "#fcf1de",
    ink: "#813e47",
    filter: "saturate(.92) brightness(1.03)",
  },
};
Object.assign(THEMES, {
  noir: {
    name: "Mono Studio",
    paper: "#222323",
    frame: "#faf8f0",
    ink: "#292927",
    filter: "grayscale(1) contrast(1.12)",
  },
  archive: {
    name: "Paper Archive",
    paper: "#c7bba6",
    frame: "#cdb58e",
    ink: "#493b2d",
    filter: "sepia(.35) saturate(.65)",
  },
  blue: {
    name: "Blue Hour",
    paper: "#263e53",
    frame: "#d7e4ed",
    ink: "#294b69",
    filter: "saturate(.75) contrast(.95)",
  },
  cherry: {
    name: "Cherry Booth",
    paper: "#541c2b",
    frame: "#f0e5d1",
    ink: "#682237",
    filter: "saturate(.82) contrast(1.03)",
  },
});
export const BACKGROUNDS = {
  "": "기본",
  "#f5f1e8": "크림",
  "#5c2230": "와인",
  "#4d0f1c": "버건디",
  "#dedad3": "웜 그레이",
  "#a3bdd1": "스카이",
  "#a9bfd0": "하늘",
  "#d3a3a4": "로즈",
  "#d9b9bf": "핑크",
  "#a9b39c": "세이지",
  "#e6d6ae": "버터",
  "#b9674c": "테라코타",
  "#c3b19a": "샌드",
  "#26382f": "포레스트",
  "#1f2c44": "네이비",
  "#4a3a34": "모카",
  "#17171a": "블랙",
  "#ffffff": "화이트",
};
/** Card and frame colours. */
export const TINTS = {
  "#fffdf8": "화이트",
  "#ece2cf": "아이보리",
  "#e6d6ae": "버터",
  "#e8c3c8": "로즈",
  "#b7cbd9": "스카이",
  "#b5bfa8": "세이지",
  "#c9a57c": "크라프트",
  "#b9674c": "테라코타",
  "#5b1a28": "버건디",
  "#1f2c44": "네이비",
  "#17171a": "블랙",
};
export const PATTERNS = {
  none: "없음",
  photo: "내 사진",
  sun: "햇살",
  plain: "종이",
  stripe: "스트라이프",
  check: "체크",
  dot: "도트",
  grid: "그리드",
  tile: "타일",
  palms: "야자수",
  city: "야경",
  road: "도로",
  brick: "벽돌",
  stars: "별밤",
};
const HEX = /^#[0-9a-f]{6}$/i;
/** 0 dark to 1 light, as the eye sees it. */
export const light = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (
    (((n >> 16) & 255) * 0.299 + ((n >> 8) & 255) * 0.587 + (n & 255) * 0.114) /
    255
  );
};
// Look 2 card styles. Theme ids stay the same as schema 1 so older backups keep working.
export const STYLES = {
  classic: {
    name: "화이트",
    family: "paper",
    bg: "#e9e3d5",
    card: "#f8f4ea",
    ink: "#39322b",
    look: "warm",
  },
  noir: {
    name: "필름",
    family: "film",
    bg: "#26272a",
    card: "#111112",
    ink: "#f6e6b4",
    look: "mono",
  },
  travel: {
    name: "에어메일",
    family: "travel",
    bg: "#c9b896",
    card: "#f6efdf",
    ink: "#24425c",
    look: "fade",
  },
  cherry: {
    name: "우표",
    family: "cherry",
    bg: "#7a1c31",
    card: "#fbf4e8",
    ink: "#8a1f37",
    look: "orig",
  },
  soft: {
    name: "Soft",
    family: "paper",
    bg: "#ead9dc",
    card: "#fffaf4",
    ink: "#5a4550",
    look: "fade",
  },
  archive: {
    name: "Archive",
    family: "tape",
    bg: "#b9aa8e",
    card: "#ddc9a3",
    ink: "#493b2d",
    look: "warm",
  },
  blue: {
    name: "Blue",
    family: "paper",
    bg: "#263e53",
    card: "#dfe9f0",
    ink: "#294b69",
    look: "orig",
  },
  birthday: {
    name: "Birthday",
    family: "party",
    bg: "#f0d9d2",
    card: "#fffaf0",
    ink: "#813e47",
    look: "orig",
  },
  riviera: {
    name: "Riviera",
    family: "slim",
    pattern: "stripe",
    bg: "#f2c14e",
    card: "#fffdf8",
    ink: "#2f55a8",
    look: "orig",
  },
  journal: {
    name: "Journal",
    family: "bare",
    pattern: "plain",
    bg: "#f7f3ea",
    card: "#f7f3ea",
    ink: "#211d1a",
    look: "warm",
  },
  cafe: {
    name: "Café",
    family: "slim",
    pattern: "check",
    bg: "#d8442f",
    card: "#fff8ea",
    ink: "#8f1d2b",
    look: "orig",
  },
  lisboa: {
    name: "Lisboa",
    family: "stamp",
    pattern: "tile",
    bg: "#2f5fb0",
    card: "#fffaf0",
    ink: "#2f55a8",
    look: "orig",
  },
  gelato: {
    name: "젤라또",
    family: "slim",
    pattern: "plain",
    bg: "#f7d9d3",
    card: "#fff6ea",
    cards: ["#f3a6b4", "#fff3da", "#bcd49a", "#f6c98a", "#a9cbe4", "#e9836d"],
    ink: "#5a2f2f",
    look: "orig",
  },
  postcard: {
    name: "Postcard",
    family: "postcard",
    pattern: "plain",
    bg: "#a9c4c9",
    card: "#fdf7ea",
    ink: "#27454f",
    look: "warm",
  },
  sunset: {
    name: "Sunset",
    family: "slim",
    pattern: "palms",
    bg: "#3a1b66",
    card: "#fff8f0",
    ink: "#c42a68",
    look: "orig",
  },
  city: {
    name: "City Lights",
    family: "slim",
    pattern: "city",
    bg: "#1c1c52",
    card: "#fff4e4",
    ink: "#2a2470",
    look: "orig",
  },
  motel: {
    name: "Motel",
    family: "slim",
    pattern: "brick",
    bg: "#4a1a34",
    card: "#fff3e6",
    ink: "#a81f52",
    look: "orig",
  },
  midnight: {
    name: "Midnight",
    family: "bare",
    pattern: "stars",
    bg: "#171038",
    card: "#171038",
    ink: "#ffe9d2",
    look: "orig",
  },
  drive: {
    name: "Night Drive",
    family: "slim",
    pattern: "road",
    bg: "#120f2c",
    card: "#fff3e6",
    cards: ["#ff5d8f", "#ffb454", "#45d3cb", "#8f7bff", "#fff3e6", "#ff7d55"],
    ink: "#1d1236",
    look: "orig",
  },
  velvet: {
    name: "Velvet",
    family: "cherry",
    bg: "#4b1d86",
    card: "#fff5ea",
    ink: "#5a2391",
    look: "orig",
  },
  greetings: {
    name: "Greetings",
    family: "postcard",
    pattern: "palms",
    bg: "#d8437e",
    card: "#fff8ec",
    ink: "#3a1b66",
    look: "orig",
  },
};
Object.assign(STYLES, {
  check: {
    name: "체크",
    family: "check",
    bg: "#a3bdd1",
    card: "#a9ab45",
    ink: "#8d2a3b",
    look: "booth",
  },
  cut: {
    name: "블랙",
    family: "slim",
    bg: "#d9b9bf",
    card: "#17171a",
    ink: "#fffaf0",
    look: "orig",
  },
});
/** On offer, each unlike the others at a glance. The rest differ only in the
    colour of their writing or repeat another tab; they are kept because pieces
    made with them must still open as they were. */
export const THEMES_SHOWN = [
  "classic",
  "cut",
  "noir",
  "check",
  "travel",
  "cherry",
  "gelato",
];
/** Of those with four photos one is listed; the rest are its variants. */
export const MODES_SHOWN = ["stack", "scatter", "full"];
export const FOURS = {
  tall: "세로",
  full: "네모",
  step: "엇갈림",
  cuts: "띠",
  booth: "액자",
};
/** Four photos on a page that is itself the paper. */
export const isFull = (p) => ["full", "step"].includes(p.motion);
/** No background: the page is cut to the prints, which stand straight. A page
    that is paper already has nothing to cut. */
export const isTrim = (p) =>
  isLook2(p) && p.pattern === "none" && !isFull(p) && p.items.length > 0;
export const LOOKS = {
  orig: { name: "원본", filter: "" },
  warm: {
    name: "웜톤",
    filter: "saturate(.88) contrast(.97) sepia(.16) brightness(1.02)",
  },
  fade: {
    name: "페이드",
    filter: "saturate(.62) contrast(.86) brightness(1.07)",
  },
  mono: { name: "흑백", filter: "grayscale(1) contrast(1.12)" },
  booth: {
    name: "필름 흑백",
    filter: "grayscale(1) contrast(1.2) brightness(1.05) sepia(.2)",
  },
};
export const isLook2 = (p) => p.look === 2;
/** Layouts that print their photos on one shared sheet of paper. */
export const isCut = (p) =>
  isLook2(p) &&
  ["strip", "full", "tall", "step", "booth", "cuts"].includes(p.motion);
/** The ones that carry one line of writing at the foot of the sheet. */
export const hasLine = (p) =>
  isLook2(p) && ["full", "tall", "step", "booth", "cuts"].includes(p.motion);
/** The filter name used when a photo has no filter of its own. */
export const defaultLook = (p) =>
  p.filter > 0 ? STYLES[p.theme].look : "orig";
/** CSS-style filter text for one photo; evaluated on pixels, never by ctx.filter. */
export function filterFor(p, item) {
  if (item.filter) return LOOKS[item.filter].filter;
  if (isLook2(p)) return LOOKS[defaultLook(p)].filter;
  return p.filter >= 0.5
    ? THEMES[p.theme].filter
    : p.filter > 0
      ? "saturate(.92) contrast(.98)"
      : "";
}
export const fontFor = (p, item) => item.font || p.font;
export const captionFor = (p, item) => item.caption || p.caption || "";
/** The photo behind the prints: one chosen for it, or else the first. */
export const backOf = (p) => p.back || p.items[0]?.assetId;
export function assetIds(p) {
  return [
    ...new Set(
      [
        ...p.items.map((i) => i.assetId),
        p.back,
        ...(p.stickers || []).map((s) => s.assetId),
        ...p.items.flatMap((i) => (i.stickers || []).map((s) => s.assetId)),
      ].filter(Boolean),
    ),
  ];
}
export function validateStickers(stickers) {
  if (stickers === undefined) return;
  if (!Array.isArray(stickers) || stickers.length > 32)
    throw Error("스티커는 한 화면에 32개까지 사용할 수 있어요.");
  for (const s of stickers) {
    if (
      !s ||
      typeof s.id !== "string" ||
      ![s.x, s.y, s.size, s.rotation].every(Number.isFinite) ||
      s.x < 0 ||
      s.x > 1 ||
      s.y < 0 ||
      s.y > 1 ||
      s.size < 0.02 ||
      s.size > 0.65 ||
      Math.abs(s.rotation) > Math.PI * 8 ||
      (s.assetId && typeof s.assetId !== "string") ||
      !HEX.test(s.color || "#342e29") ||
      (s.kind === "text"
        ? typeof s.text !== "string" ||
          !s.text.trim() ||
          s.text.length > 80 ||
          !Object.hasOwn(FONTS, s.font) ||
          !Object.hasOwn(TEXT_STYLES, s.style)
        : !s.assetId && !known(s.kind))
    )
      throw Error("스티커 정보가 올바르지 않아요.");
  }
}
export const clone = (v) => structuredClone(v);
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function createProject(assets = [], extra = {}) {
  return {
    id: crypto.randomUUID(),
    schema: 1,
    look: 2,
    title: "나의 작은 기록",
    motion: "scatter",
    theme: "classic",
    ratio: "9:16",
    speed: 1,
    filter: 1,
    decoration: "none",
    background: "",
    stickers: [],
    seed: 0,
    tilt: 1,
    font: "hand",
    caption: "",
    items: assets.map((a) => ({
      id: crypto.randomUUID(),
      assetId: a.id,
      caption: "",
      frame: true,
      stickers: [],
      crop: { zoom: 1, x: 0, y: 0 },
    })),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...extra,
  };
}
export function perScene(p) {
  if (["grid", "full", "tall", "step", "booth", "cuts"].includes(p.motion))
    return 4;
  if (p.motion === "strip") return isLook2(p) ? 8 : 4;
  if (p.motion === "scatter") return 6;
  if (p.motion === "cover") return 3;
  if (p.motion === "cascade") return 5;
  if (p.motion === "wall") return 12;
  return Math.max(1, p.items.length);
}
export const sceneOf = (p, index) => Math.floor(index / perScene(p));
/** Seconds a scene takes to fade away at normal speed: before the next one, and
    at the very end, so a repeating video goes back to its empty page softly. */
export const CLEAR = 0.4;
export function timeline(p) {
  const per = perScene(p);
  const groups = [];
  let start = 0;
  for (let i = 0; i < p.items.length; i += per) {
    const count = Math.min(per, p.items.length - i),
      duration =
        ((i ? CLEAR : 0) +
          (count - 1) * 0.68 +
          0.52 +
          (i + per >= p.items.length ? 1.5 + CLEAR : 0.7)) /
        p.speed;
    groups.push({ start, duration, offset: i, count });
    start += duration;
  }
  return {
    groups,
    duration: Math.max(1, start),
    frames: Math.ceil(Math.max(1, start) * 30),
  };
}
/** When the finished picture has been seen, before it fades for a repeat. */
export const playEnd = (p) => timeline(p).duration - CLEAR / p.speed;
export function frameAt(p, t = Infinity) {
  const seq = timeline(p);
  let g = seq.groups.at(-1);
  if (!g) return { items: [], localTime: 0 };
  if (Number.isFinite(t))
    g = seq.groups.find((x) => t < x.start + x.duration) || g;
  return {
    ...g,
    items: p.items.slice(g.offset, g.offset + g.count),
    localTime: Number.isFinite(t) ? t - g.start : Infinity,
  };
}
export function layout(p, W, H, count, index) {
  let w, x, y, angle;
  const noise = (((index * 17 + p.seed * 13) % 19) - 9) / 9;
  if (p.motion === "strip") {
    w = Math.min(W * 0.39, H * 0.16);
    x = W / 2;
    y = H / 2 + (index - (count - 1) / 2) * w * 1.29;
    angle = 0;
  } else if (p.motion === "stack") {
    w = Math.min(W * 0.76, H * 0.66);
    x = W / 2 + noise * W * 0.014;
    y = H * 0.49 + noise * H * 0.008;
    angle = noise * 0.105;
  } else if (p.motion === "grid") {
    w =
      count === 1
        ? Math.min(W * 0.72, H * 0.65)
        : Math.min(W * 0.425, H * 0.35);
    x =
      count === 1 || (count === 3 && index === 2)
        ? W / 2
        : W / 2 + (index % 2 ? 1 : -1) * (w / 2 + W * 0.018);
    y =
      count <= 2
        ? H / 2
        : H / 2 + (index < 2 ? -1 : 1) * (w * 0.61 + H * 0.014);
    angle = 0;
  } else if (count === 1) {
    w = Math.min(W * 0.72, H * 0.65);
    x = W / 2;
    y = H / 2;
    angle = noise * 0.08;
  } else if (count === 2) {
    w = Math.min(W * 0.52, H * 0.4);
    x = W * (index ? 0.67 : 0.33);
    y = H * (index ? 0.63 : 0.37);
    angle = noise * 0.11;
  } else {
    const cols = W / H > 0.85 ? 3 : 2,
      rows = Math.ceil(count / cols);
    w = Math.min(
      W * 0.43,
      (W - W * 0.14) / cols,
      (H - H * 0.16) / (rows * 1.24),
    );
    const col = index % cols,
      row = Math.floor(index / cols);
    x = W / 2 + (col - (cols - 1) / 2) * (w * 1.05) + noise * w * 0.07;
    y = H / 2 + (row - (rows - 1) / 2) * (w * 1.25) + noise * w * 0.1;
    angle = noise * 0.115;
  }
  const h = w * 1.24;
  const margin = (Math.sin(Math.abs(angle)) * h) / 2;
  x = clamp(x, w / 2 + margin + 4, W - w / 2 - margin - 4);
  y = clamp(
    y,
    h / 2 + (Math.sin(Math.abs(angle)) * w) / 2 + 4,
    H - h / 2 - (Math.sin(Math.abs(angle)) * w) / 2 - 4,
  );
  return { x, y, w, h, angle };
}
const rnd = (n) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1;
};
export const RING = 0.07; // the checked border, by the width inside it
/** Four photos two by two, the page being the paper itself, with an empty foot
    for a line of writing or a sticker, like a print from a booth. `step` has the right column lower. */
export function fullPage(p, W, H, n) {
  const two = n === 4,
    step = two && p.motion === "step" ? 0.105 * W : 0,
    cols = two ? 2 : 1,
    rows = Math.ceil(n / cols),
    gap = 0.014 * W,
    left = 0.058 * W,
    w = (W - 2 * left - gap * (cols - 1)) / cols;
  let top = (step ? 0.105 : 0.075) * W,
    foot = step ? 0.076 * W : 0.2 * H,
    h = (H - top - foot - step - gap * (rows - 1)) / rows;
  // Paper takes what is left of a very long page, so photos keep their shape.
  const most = w * (step ? 1.72 : 1.5),
    spare = two ? (h - most) * rows : 0;
  if (spare > 0) {
    h = most;
    if (step) top += spare * 0.5;
    foot += spare * (step ? 0.5 : 1);
  }
  return { left, top, foot, gap, cols, rows, w, h, step };
}
/** Height of a photo by its width, on one sheet. */
const SHEET_PHOTO = { booth: 1.36, cuts: 0.74, tall: 0.56 };
/** One sheet: two by two in a wide mount, or a long strip of four. `tall` is
    the strip of a photo booth: slim, even paper and an empty foot. Measured by
    the width of the paper. */
function sheetOf(p, n) {
  const two = p.motion === "booth",
    slim = p.motion === "tall",
    cols = two && n > 1 ? 2 : 1,
    rows = Math.ceil(n / cols),
    gap = two ? 0.016 : slim ? 0.053 : 0.04,
    block = two ? 0.74 : slim ? 0.88 : 0.86,
    cw = (block - gap * (cols - 1)) / cols,
    ch = cw * SHEET_PHOTO[p.motion],
    top = two ? 0.15 : 0.07;
  return {
    two,
    slim,
    // The border around the paper.
    e: STYLES[p.theme].family === "check" ? RING : 0,
    cols,
    rows,
    gap,
    block,
    cw,
    ch,
    top,
    tall: top + rows * ch + (rows - 1) * gap + (two ? 0.21 : 0.27),
  };
}
function onSheet(p, W, H, n, i) {
  const { two, slim, e, cols, rows, gap, block, cw, ch, top, tall } = sheetOf(
      p,
      n,
    ),
    trim = isTrim(p),
    u = trim
      ? Math.min(
          W / (1 + 2 * e),
          H / (sheetOf(p, Math.min(4, p.items.length)).tall + 2 * e),
        )
      : Math.min(
          (W * (two ? 0.78 : n === 1 ? 0.74 : slim ? 0.72 : 0.56)) /
            (1 + 2 * e),
          (H * (two ? 0.72 : slim ? 0.94 : 0.9)) / (tall + 2 * e),
        ),
    angle = trim || p.tilt < 0.5 ? 0 : (two ? 0.045 : -0.035) * (p.tilt ?? 1),
    row = Math.floor(i / cols),
    last = Math.min(cols, n - row * cols),
    dx = ((i % cols) - (last - 1) / 2) * (cw + gap) * u,
    dy = (top + row * (ch + gap) + ch / 2 - tall / 2) * u,
    cx = W / 2,
    cy = H / 2;
  return {
    w: cw * u,
    h: ch * u,
    x: cx + Math.cos(angle) * dx - Math.sin(angle) * dy,
    y: cy + Math.sin(angle) * dx + Math.cos(angle) * dy,
    angle,
    sheet: {
      cx,
      cy,
      u,
      e,
      tall,
      // The dark film between photos that touch.
      film: two && [block, top, rows * ch + (rows - 1) * gap],
    },
  };
}
/** Look 2 arrangement. Deterministic, so preview and saved files match. */
/** Prints side by side without gaps, for a page that is cut to them. */
function tiles(p, n) {
  const cols =
    p.motion === "stack" || n === 1 || n === 3
      ? 1
      : p.motion === "wall"
        ? 3
        : 2;
  return {
    cols,
    rows: p.motion === "stack" ? 1 : Math.ceil(n / cols),
    h: Math.max(...p.items.map((i) => cardShape(p, i, isCut(p)).h)),
  };
}
/** Width and height of the finished picture. */
export function pageOf(p) {
  if (!isTrim(p)) return RATIOS[p.ratio];
  const n = Math.min(perScene(p), p.items.length);
  let r;
  if (hasLine(p)) {
    const { e, tall } = sheetOf(p, n);
    r = (tall + 2 * e) / (1 + 2 * e);
  } else {
    const q = tiles(p, n);
    r = (q.rows * q.h) / q.cols;
  }
  // As many pixels as a story, which every phone can play as a video.
  const w = Math.min(1080, Math.sqrt(2e6 / r));
  return [Math.round(w), Math.round(w * r)];
}
export function layout2(p, W, H, n, i) {
  const seed = (p.seed || 0) * 53,
    wide = W / H > 0.7,
    lean = p.tilt ?? null;
  // Newer pieces choose how far cards lean; the least lean is still visible.
  const slant = (k, old) => {
    if (lean === null) return old;
    const v = rnd(k + seed),
      side = i % 2 ? 1 : -1;
    return lean * side * (0.028 + 0.05 * Math.abs(v));
  };
  if (isTrim(p) && !hasLine(p)) {
    const all = tiles(p, Math.min(perScene(p), p.items.length)),
      { cols, rows } = tiles(p, n),
      w = Math.min(W / all.cols, H / (all.rows * all.h)),
      row = p.motion === "stack" ? 0 : Math.floor(i / cols),
      last = p.motion === "stack" ? 1 : Math.min(cols, n - row * cols);
    return {
      w,
      h: w * all.h,
      x: W / 2 + ((cols === 1 ? 0 : i % cols) - (last - 1) / 2) * w,
      y: H / 2 + (row - (rows - 1) / 2) * w * all.h,
      angle: 0,
    };
  }
  if (p.motion === "strip") {
    const cols = n > 1 ? 2 : 1,
      rows = Math.ceil(n / cols),
      col = Math.floor(i / rows),
      row = i % rows,
      w = Math.min(
        W * (cols === 1 ? 0.5 : 0.42),
        (H * 0.86) / (rows * 1.1 + 0.12),
      ),
      side = cols === 1 ? 0 : col ? 1 : -1,
      angle = side > 0 ? 0.035 : -0.03,
      cx = W / 2 + side * w * 0.56,
      cy = H / 2 + side * H * 0.018,
      dy = (row - (rows - 1) / 2) * w * 1.1;
    return {
      w,
      h: w * 1.1,
      x: cx - Math.sin(angle) * dy,
      y: cy + Math.cos(angle) * dy,
      angle,
      strip: {
        cx,
        cy,
        rows: col ? n - rows : rows,
        all: rows,
        first: row === 0,
      },
    };
  }
  if (isFull(p)) {
    const q = fullPage(p, W, H, n);
    return {
      w: q.w,
      h: q.h,
      x: q.left + q.w / 2 + (i % q.cols) * (q.w + q.gap),
      y:
        q.top +
        q.h / 2 +
        Math.floor(i / q.cols) * (q.h + q.gap) +
        (i % q.cols) * q.step,
      angle: 0,
      sheet: { cx: W / 2, cy: H / 2, u: W, e: 0, tall: H / W, full: q },
    };
  }
  if (hasLine(p)) return onSheet(p, W, H, n, i);
  let w,
    x,
    y,
    angle = 0;
  if (p.motion === "stack") {
    w = Math.min(W * 0.74, H * 0.6);
    x = W / 2 + rnd(i + 3 + seed) * W * 0.045;
    y = H / 2 + rnd(i + 40 + seed) * H * 0.03;
    angle =
      i === n - 1
        ? -0.035 * (lean ?? 1)
        : rnd(i + 9 + seed) * 0.17 * (lean ?? 1);
  } else if (p.motion === "cover") {
    // One large picture, then smaller ones laid over its corners.
    if (i === 0) {
      w = Math.min(W * (n > 1 ? 0.8 : 0.86), H * 0.66);
      x = W * (n > 1 ? 0.47 : 0.5);
      y = H * (n > 1 ? 0.46 : 0.5);
      angle = slant(3, 0) * 0.4;
    } else {
      w = Math.min(W * 0.4, H * 0.3);
      x = W * (i === 1 ? 0.76 : 0.25);
      y = H * (i === 1 ? 0.8 : 0.84);
      angle = slant(i + 7, 0) * 1.2;
    }
  } else if (p.motion === "cascade") {
    const k = cardShape(p, { frame: true }).h,
      t = n === 1 ? 0.5 : i / (n - 1);
    w = Math.min(W * (n === 1 ? 0.8 : k < 1 ? 0.62 : 0.5), (H * 0.42) / k);
    x = W / 2 + (n === 1 ? 0 : (i % 2 ? 1 : -1) * (W - w) * 0.4);
    y = H / 2 + (t - 0.5) * (H - w * k) * 0.92;
    angle = slant(i + 13, 0) * 1.25;
  } else if (p.motion === "wall") {
    const cols = Math.min(n, wide ? 4 : 3),
      rows = Math.ceil(n / cols),
      row = Math.floor(i / cols),
      last = Math.min(cols, n - row * cols);
    w = Math.min((W * 0.93) / cols, (H * 0.94) / rows / 1.2, W * 0.7, H * 0.6);
    x = W / 2 + ((i % cols) - (last - 1) / 2) * w * 0.99;
    y = H / 2 + (row - (rows - 1) / 2) * w * 1.19;
    angle = slant(i + 17, 0) * 0.7;
  } else if (p.motion === "grid") {
    if (n <= 2 && !wide) {
      w = Math.min(W * 0.62, H * 0.37);
      x = W / 2;
      y = H / 2 + (n === 1 ? 0 : (i ? 1 : -1) * w * 0.655);
    } else {
      w = n === 1 ? Math.min(W * 0.7, H * 0.6) : Math.min(W * 0.44, H * 0.365);
      x =
        n === 1 || (n === 3 && i === 2)
          ? W / 2
          : W / 2 + (i % 2 ? 1 : -1) * w * 0.525;
      y = n <= 2 ? H / 2 : H / 2 + (i < 2 ? -1 : 1) * w * 0.655;
    }
    angle = slant(i + 23, 0) * 0.8;
  } else if (n === 1) {
    w = Math.min(W * 0.74, H * 0.6);
    x = W / 2;
    y = H / 2;
    angle = -0.035 * (lean ?? 1);
  } else if (n === 2) {
    w = Math.min(W * 0.56, H * 0.4);
    x = W * (i ? 0.64 : 0.36);
    y = H * (i ? 0.68 : 0.32);
    angle = (i ? 0.05 : -0.06) * (lean ?? 1);
  } else {
    const cols = wide ? 3 : 2,
      rows = Math.ceil(n / cols),
      col = i % cols,
      row = Math.floor(i / cols),
      last = Math.min(cols, n - row * cols);
    w = Math.min((W * 0.87) / cols, (H * 0.9) / rows / 1.22);
    x =
      W / 2 + (col - (last - 1) / 2) * w * 1.03 + rnd(i + 1 + seed) * w * 0.035;
    y =
      H / 2 +
      (row - (rows - 1) / 2) * w * 1.2 +
      rnd(i + 21 + seed) * w * 0.05 +
      (col ? w * 0.035 : -w * 0.035);
    angle = slant(i + 5, rnd(i + 5 + seed) * 0.1);
  }
  const h = w * 1.24,
    s = Math.abs(Math.sin(angle)),
    c = Math.cos(angle),
    mx = (w * c + h * s) / 2 + 2,
    my = (w * s + h * c) / 2 + 2;
  return {
    x: clamp(x, mx, W - mx),
    y: clamp(y, my, H - my),
    w,
    h,
    angle,
  };
}
/** Where photo i of n goes. `head` keeps the top of the page for a title. */
export function place(p, W, H, n, i) {
  if (!isLook2(p)) return layout(p, W, H, n, i);
  const top = isTrim(p) ? 0 : H * (p.head || 0),
    g = layout2(p, W, H - top, n, i);
  g.y += top;
  if (g.strip) g.strip.cy += top;
  if (g.sheet) g.sheet.cy += top;
  return g;
}
/** Card proportions: height and photo box [x, y, w, h], by card width. */
export function cardShape(p, item, strip = false) {
  if (!isLook2(p))
    return item.frame
      ? { h: 1.24, box: [0.052, 0.052, 0.896, 0.896], text: 1.138 }
      : { h: 1, box: [0, 0, 1, 1], text: 0 };
  if (strip && hasLine(p)) {
    let h = SHEET_PHOTO[p.motion];
    if (isFull(p)) {
      const at = Math.max(
          0,
          p.items.findIndex((i) => i.id === item.id),
        ),
        [a, b] = RATIOS[p.ratio],
        q = fullPage(
          p,
          1,
          (b / a) * (1 - (p.head || 0)),
          clamp(p.items.length - Math.floor(at / 4) * 4, 1, 4),
        );
      h = q.h / q.w;
    }
    return { h, box: [0, 0, 1, h], text: 0 };
  }
  if (strip) return { h: 1.1, box: [0.07, 0.07, 0.86, 0.86], text: 1.02 };
  const { family } = STYLES[p.theme];
  if (family === "bare") return { h: 1.24, box: [0, 0, 1, 1.24], text: 0 };
  if (!item.frame)
    return family === "postcard"
      ? { h: 0.72, box: [0, 0, 1, 0.72], text: 0 }
      : { h: 1.24, box: [0, 0.12, 1, 1], text: 0 };
  return {
    paper: { h: 1.24, box: [0.055, 0.055, 0.89, 0.89], text: 1.09 },
    tape: { h: 1.24, box: [0.055, 0.055, 0.89, 0.89], text: 1.09 },
    film: { h: 1.24, box: [0.07, 0.125, 0.86, 0.86], text: 1.068 },
    travel: { h: 1.24, box: [0.075, 0.075, 0.85, 0.85], text: 1.065 },
    cherry: { h: 1.24, box: [0.075, 0.075, 0.85, 0.85], text: 1.065 },
    party: { h: 1.24, box: [0.075, 0.075, 0.85, 0.85], text: 1.065 },
    check: { h: 1.24, box: [0.11, 0.11, 0.78, 0.85], text: 1.065 },
    slim: { h: 1.24, box: [0.05, 0.05, 0.9, 1.0], text: 1.142 },
    stamp: { h: 1.2, box: [0.11, 0.11, 0.78, 0.86], text: 1.03 },
    postcard: { h: 0.76, box: [0.045, 0.045, 0.91, 0.56], text: 0.68 },
  }[family];
}
export function cropRect(
  sw,
  sh,
  size,
  crop = { zoom: 1, x: 0, y: 0 },
  tall = size,
) {
  const zoom = clamp(Number(crop.zoom) || 1, 1, 5),
    scale = Math.max(size / sw, tall / sh) * zoom,
    w = sw * scale,
    h = sh * scale,
    mx = (w - size) / 2,
    my = (h - tall) / 2;
  const dx = clamp((Number(crop.x) || 0) * size, -mx, mx),
    dy = clamp((Number(crop.y) || 0) * tall, -my, my);
  return {
    x: (size - w) / 2 + dx,
    y: (tall - h) / 2 + dy,
    w,
    h,
    crop: { zoom, x: dx / size, y: dy / tall },
  };
}
export function localDate(date) {
  if (!(date instanceof Date) || !Number.isFinite(date.getTime())) return null;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function safeProject(p) {
  if (
    !p ||
    p.schema !== 1 ||
    !Array.isArray(p.items) ||
    !p.items.length ||
    p.items.length > 24 ||
    !MODES[p.motion] ||
    !Object.hasOwn(p.look === 2 ? STYLES : THEMES, p.theme) ||
    !RATIOS[p.ratio]
  )
    throw Error("지원하지 않는 작업 형식이에요.");
  if (!Number.isFinite(p.speed) || p.speed < 0.5 || p.speed > 2)
    throw Error("잘못된 재생 속도예요.");
  if (
    typeof p.title !== "string" ||
    p.title.length > 100 ||
    typeof p.caption !== "string" ||
    p.caption.length > 80 ||
    !Object.hasOwn(FONTS, p.font) ||
    !Number.isFinite(p.seed) ||
    !Number.isFinite(p.filter) ||
    p.filter < 0 ||
    p.filter > 1
  )
    throw Error("작업 설정이 올바르지 않아요.");
  if (
    (p.background && !HEX.test(p.background)) ||
    (p.pattern && !Object.hasOwn(PATTERNS, p.pattern)) ||
    (p.under && !Object.hasOwn(PATTERNS, p.under)) ||
    (p.back !== undefined &&
      (typeof p.back !== "string" || !p.back || p.back.length > 120)) ||
    (p.clear !== undefined && typeof p.clear !== "boolean")
  )
    throw Error("배경 정보가 올바르지 않아요.");
  const within = (v, a, b) =>
    v === undefined || (Number.isFinite(v) && v >= a && v <= b);
  if (
    (p.tint && !HEX.test(p.tint)) ||
    !within(p.tilt, 0, 2) ||
    !within(p.head, 0, 0.3) ||
    !within(p.max, 1, 24) ||
    (p.page !== undefined && !Object.hasOwn(MODES, p.page))
  )
    throw Error("작업 설정이 올바르지 않아요.");
  if (p.look !== undefined && p.look !== 2)
    throw Error("지원하지 않는 작업 형식이에요.");
  if (
    p.line !== undefined &&
    (typeof p.line !== "string" || p.line.length > 80)
  )
    throw Error("작업 설정이 올바르지 않아요.");
  validateStickers(p.stickers);
  for (const i of p.items) {
    validateStickers(i.stickers);
    if (
      (i.filter && !Object.hasOwn(LOOKS, i.filter)) ||
      (i.font && !Object.hasOwn(FONTS, i.font)) ||
      (i.tint && !HEX.test(i.tint))
    )
      throw Error("사진 편집 정보가 올바르지 않아요.");
    if (
      !i.crop ||
      !Number.isFinite(i.crop.zoom) ||
      i.crop.zoom < 1 ||
      i.crop.zoom > 5 ||
      !Number.isFinite(i.crop.x) ||
      !Number.isFinite(i.crop.y) ||
      typeof i.frame !== "boolean"
    )
      throw Error("사진 편집 정보가 올바르지 않아요.");
    if (
      typeof i.assetId !== "string" ||
      i.assetId.length > 120 ||
      typeof i.caption !== "string" ||
      i.caption.length > 80
    )
      throw Error("사진 정보가 올바르지 않아요.");
  }
  return p;
}
