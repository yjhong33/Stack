import { createProject, isFull } from "./core.js";
import { SAMPLE_CROP } from "./media.js";
/** Coloured paper with a word on it, taped to the page. */
const scrap = (style, text, x, y, size, rotation) => ({
  id: "t-" + style,
  kind: "text",
  text,
  font: "hand",
  style,
  color: "#3a2320",
  x,
  y,
  size,
  rotation,
});
/* Starting points. Each one is an ordinary project: everything stays editable. */
export const TEMPLATES = [
  {
    id: "scatter",
    show: [0, 5, 2, 6, 3, 4],
    name: "스크랩",
    line: "자연스럽게 흩어진 6장",
    max: 6,
    set: { motion: "scatter", background: "#a3bdd1", pattern: "sun" },
  },
  {
    id: "stack",
    show: [1, 4, 3, 5, 2, 7, 6, 0],
    name: "스택",
    line: "한 장씩 쌓이는 8장",
    max: 8,
    set: {
      motion: "stack",
      background: "#d3a3a4",
      pattern: "sun",
    },
  },
  {
    id: "tall",
    show: [0, 1, 2, 3],
    name: "세로 네 컷",
    line: "긴 띠에 이어진 네 장",
    max: 4,
    set: {
      motion: "tall",
      tint: "#fffdf8",
      font: "serif",
      background: "#a3bdd1",
      pattern: "sun",
    },
  },
  {
    id: "full",
    show: [8, 9, 10, 11],
    name: "네모 네 컷",
    line: "아래에 여백을 둔 네 장",
    max: 4,
    set: {
      motion: "full",
      ratio: "9:16",
      tint: "#fffdf8",
      font: "serif",
      background: "#a3bdd1",
      pattern: "sun",
    },
  },
];
/** The checked mount: a small print laid on the first photo, out of focus. */
const SCRAPS = [
  scrap("heart", "오늘", 0.2, 0.17, 0.075, -0.16),
  scrap("note", "많이 웃은 하루", 0.69, 0.855, 0.05, -0.09),
];
/** Puts four photos on another paper. "mount" makes the page a small checked
    print; any other paper brings back the page it was before. */
export function dress(p, paper) {
  delete p.tint;
  if (paper === "mount") {
    if (p.motion !== "booth") {
      p.page = p.motion;
      p.under = p.pattern || "";
    }
    p.motion = "booth";
    p.theme = "check";
    p.pattern = "photo";
    if (!p.stickers.length) p.stickers = structuredClone(SCRAPS);
    return;
  }
  p.theme = paper;
  // Photo booth paper is plain white.
  if (paper === "classic") p.tint = "#fffdf8";
  if (p.motion !== "booth") return;
  p.motion = p.page || "tall";
  // The colour behind comes back too, unless another was chosen meanwhile.
  if (p.pattern === "photo" && p.under !== undefined) p.pattern = p.under;
  delete p.page;
  delete p.under;
  // The scraps belong to the mount, unless something else was written there.
  p.stickers = p.stickers.filter(
    (s) => !SCRAPS.some((q) => q.id === s.id && q.text === s.text),
  );
}
/** What the first screen asks: how the result is built, then only what fits. */
export const SHAPES = {
  many: ["여러 컷", "3~8장", "stack|3", [1, 0]],
  four: ["네 컷", "4장", "tall|4", [2, 3]],
};
export const templateOf = (id) =>
  TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
/** A project ready to receive photos, up to the template's number. */
export function fromTemplate(id, assets = [], extra = {}) {
  const t = templateOf(id);
  return createProject(assets, {
    max: t.max,
    ...structuredClone(t.set),
    ...extra,
  });
}
/** The same template filled with example photos and their names. */
export function example(id, photos, show = templateOf(id).show) {
  const list = show.map((i) => photos[i]),
    p = fromTemplate(id, list);
  if (!isFull(p)) p.font = "caveat";
  p.items.forEach((item, i) => {
    item.crop = { ...SAMPLE_CROP };
    // The large photo of a magazine page has others lying on its caption.
    item.caption = (p.motion === "cover" && !i ? "" : list[i].name) || "";
  });
  return p;
}
/** The pieces of the opening story, filled with drawings. */
const TALE = {
  scatter: [8, 1, 9, 5, 10, 3],
  tall: [0, 1, 2, 3],
  full: [11, 6, 2, 7],
};
export const tale = (id, drawings) => {
  const p = example(id, drawings, TALE[id]);
  // The drawn faces sit a little lower than the photographed ones.
  for (const item of p.items) item.crop.y = 0.1;
  return p;
};
export const TALES = Object.keys(TALE);
