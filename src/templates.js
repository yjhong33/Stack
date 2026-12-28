import { createProject, isFull } from "./core.js";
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
    from: 0,
    name: "스크랩",
    line: "자연스럽게 흩어진 6장",
    max: 6,
    set: { motion: "scatter", background: "#a3bdd1", pattern: "sun" },
  },
  {
    id: "cover",
    from: 1,
    name: "매거진",
    line: "큰 사진 1장과 작은 사진 2장",
    max: 3,
    set: {
      motion: "cover",
      seed: 1,
      ratio: "4:5",
      background: "#5c2230",
      pattern: "sun",
    },
  },
  {
    id: "single",
    from: 2,
    name: "필름 카드",
    line: "한 장만 담아도 충분해요",
    max: 1,
    set: {
      motion: "stack",
      ratio: "1:1",
      background: "#e3c98f",
      pattern: "sun",
    },
  },
  {
    id: "stack",
    from: 3,
    name: "스택",
    line: "한 장씩 쌓이는 8장",
    max: 8,
    set: {
      motion: "stack",
      ratio: "4:5",
      background: "#d3a3a4",
      pattern: "sun",
    },
  },
  {
    id: "black",
    from: 4,
    name: "블랙 네 컷",
    line: "검은 띠에 이어진 흑백 사진 네 장",
    max: 4,
    set: {
      motion: "tall",
      theme: "noir",
      font: "serif",
      background: "#d9b9bf",
      pattern: "sun",
    },
  },
  {
    id: "tall",
    from: 1,
    name: "세로 네 컷",
    line: "하얀 띠에 이어진 사진 네 장",
    max: 4,
    set: {
      motion: "tall",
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
  many: ["여러 컷", "3~8장", "stack|3", [3, 0, 1]],
  four: ["네 컷", "4장", "tall|4", [5, 4]],
  one: ["한 컷", "1장", "stack|1", [2]],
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
/** The same template filled with the six example photos and their names. */
export function example(id, photos) {
  const list = Array.from(
      { length: Math.min(templateOf(id).max, 12) },
      (_, i) => photos[(i + templateOf(id).from) % 6],
    ),
    p = fromTemplate(id, list);
  if (!isFull(p)) p.font = "caveat";
  p.items.forEach((item, i) => {
    // The large photo of a magazine page has others lying on its caption.
    item.caption = (p.motion === "cover" && !i ? "" : list[i].name) || "";
  });
  return p;
}
