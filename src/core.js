export const MODES = {
  scatter: "흩어 놓기",
  stack: "쌓기",
  grid: "네 컷",
  strip: "포토부스",
};
export const RATIOS = {
  "9:16": [1080, 1920],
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
  "": "테마 기본",
  "#f5f1e8": "종이",
  "#541c2b": "체리",
  "#414735": "올리브",
  "#263e53": "밤하늘",
  "#222323": "차콜",
  "#e9cfc8": "로즈",
};
// Look 2 card styles. Theme ids stay the same as schema 1 so older backups keep working.
export const STYLES = {
  classic: {
    name: "Paper",
    family: "paper",
    bg: "#e9e3d5",
    card: "#f8f4ea",
    ink: "#39322b",
    look: "warm",
    note: "즉석사진 여백과 종이 결, 따뜻한 색",
  },
  noir: {
    name: "Film",
    family: "film",
    bg: "#26272a",
    card: "#111112",
    ink: "#f6e6b4",
    look: "mono",
    note: "필름 구멍과 컷 번호, 흑백",
  },
  travel: {
    name: "Travel",
    family: "travel",
    bg: "#c9b896",
    card: "#f6efdf",
    ink: "#24425c",
    look: "fade",
    note: "항공우편 테두리와 테이프, 바랜 색",
  },
  cherry: {
    name: "Cherry",
    family: "cherry",
    bg: "#7a1c31",
    card: "#fbf4e8",
    ink: "#8a1f37",
    look: "orig",
    note: "물결 테두리와 부스 커튼, 원본 색",
  },
  soft: {
    name: "Soft",
    family: "paper",
    bg: "#ead9dc",
    card: "#fffaf4",
    ink: "#5a4550",
    look: "fade",
    note: "연한 분홍 바탕과 바랜 색",
  },
  archive: {
    name: "Archive",
    family: "tape",
    bg: "#b9aa8e",
    card: "#ddc9a3",
    ink: "#493b2d",
    look: "warm",
    note: "크라프트지와 종이 테이프, 따뜻한 색",
  },
  blue: {
    name: "Blue",
    family: "paper",
    bg: "#263e53",
    card: "#dfe9f0",
    ink: "#294b69",
    look: "orig",
    note: "푸른 밤 바탕과 흰 여백, 원본 색",
  },
  birthday: {
    name: "Birthday",
    family: "party",
    bg: "#f0d9d2",
    card: "#fffaf0",
    ink: "#813e47",
    look: "orig",
    note: "물결 테두리와 색종이, 원본 색",
  },
};
export const LOOKS = {
  orig: { name: "원본", filter: "" },
  warm: {
    name: "따뜻하게",
    filter: "saturate(.88) contrast(.97) sepia(.16) brightness(1.02)",
  },
  fade: {
    name: "바랜 색",
    filter: "saturate(.62) contrast(.86) brightness(1.07)",
  },
  mono: { name: "흑백", filter: "grayscale(1) contrast(1.12)" },
};
const STICKER_KINDS = [
  "star",
  "heart",
  "sparkle",
  "flower",
  "tape",
  "moon",
  "smile",
  "bow",
  "cherry",
  "cloud",
  "bolt",
  "leaf",
];
export const isLook2 = (p) => p.look === 2;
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
export function assetIds(p) {
  return [
    ...new Set(
      [
        ...p.items.map((i) => i.assetId),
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
      s.size < 0.04 ||
      s.size > 0.65 ||
      Math.abs(s.rotation) > Math.PI * 8 ||
      (s.assetId && typeof s.assetId !== "string") ||
      !/^#[0-9a-f]{6}$/i.test(s.color || "#342e29") ||
      (!s.assetId && !STICKER_KINDS.includes(s.kind))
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
  if (p.motion === "grid") return 4;
  if (p.motion === "strip") return isLook2(p) ? 8 : 4;
  if (p.motion === "scatter") return 6;
  return Math.max(1, p.items.length);
}
export const sceneOf = (p, index) => Math.floor(index / perScene(p));
export function timeline(p) {
  const per = perScene(p);
  const groups = [];
  let start = 0;
  for (let i = 0; i < p.items.length; i += per) {
    const count = Math.min(per, p.items.length - i),
      duration =
        ((count - 1) * 0.68 + 0.52 + (i + per >= p.items.length ? 1.5 : 0.7)) /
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
/** Look 2 arrangement. Deterministic, so preview and saved files match. */
export function layout2(p, W, H, n, i) {
  const seed = (p.seed || 0) * 53,
    wide = W / H > 0.7;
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
  let w,
    x,
    y,
    angle = 0;
  if (p.motion === "stack") {
    w = Math.min(W * 0.74, H * 0.6);
    x = W / 2 + rnd(i + 3 + seed) * W * 0.045;
    y = H / 2 + rnd(i + 40 + seed) * H * 0.03;
    angle = i === n - 1 ? -0.035 : rnd(i + 9 + seed) * 0.17;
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
  } else if (n === 1) {
    w = Math.min(W * 0.74, H * 0.6);
    x = W / 2;
    y = H / 2;
    angle = -0.035;
  } else if (n === 2) {
    w = Math.min(W * 0.56, H * 0.4);
    x = W * (i ? 0.64 : 0.36);
    y = H * (i ? 0.68 : 0.32);
    angle = i ? 0.05 : -0.06;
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
    angle = rnd(i + 5 + seed) * 0.1;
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
export const place = (p, W, H, n, i) =>
  isLook2(p) ? layout2(p, W, H, n, i) : layout(p, W, H, n, i);
export function cropRect(sw, sh, size, crop = { zoom: 1, x: 0, y: 0 }) {
  const zoom = clamp(Number(crop.zoom) || 1, 1, 5),
    scale = Math.max(size / sw, size / sh) * zoom,
    w = sw * scale,
    h = sh * scale,
    mx = (w - size) / 2,
    my = (h - size) / 2;
  const dx = clamp((Number(crop.x) || 0) * size, -mx, mx),
    dy = clamp((Number(crop.y) || 0) * size, -my, my);
  return {
    x: (size - w) / 2 + dx,
    y: (size - h) / 2 + dy,
    w,
    h,
    crop: { zoom, x: dx / size, y: dy / size },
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
    !THEMES[p.theme] ||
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
    !["hand", "clean"].includes(p.font) ||
    !Number.isFinite(p.seed) ||
    !Number.isFinite(p.filter) ||
    p.filter < 0 ||
    p.filter > 1
  )
    throw Error("작업 설정이 올바르지 않아요.");
  if (p.background !== undefined && !Object.hasOwn(BACKGROUNDS, p.background))
    throw Error("배경 정보가 올바르지 않아요.");
  if (p.look !== undefined && p.look !== 2)
    throw Error("지원하지 않는 작업 형식이에요.");
  validateStickers(p.stickers);
  for (const i of p.items) {
    validateStickers(i.stickers);
    if (
      (i.filter && !Object.hasOwn(LOOKS, i.filter)) ||
      (i.font && !["hand", "clean"].includes(i.font))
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
