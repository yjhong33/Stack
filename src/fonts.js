/* Lettering for captions and text stickers. All files are bundled, SIL OFL. */
export const FONTS = {
  tail: { name: "Sunset", family: "StackTail", scale: 1.16, ko: "StackHand" },
  neon: { name: "Neon", family: "StackNeon", scale: 0.86, ko: "StackBold" },
  hand: { name: "펜글씨", family: "StackHand", scale: 1.3 },
  italic: {
    name: "Hollywood",
    family: "StackItalic",
    weight: 600,
    scale: 0.98,
    ko: "StackBold",
  },
  vibes: { name: "Malibu", family: "StackVibes", scale: 1.42, ko: "StackHand" },
  serif: {
    name: "Silver Lake",
    family: "StackSerif",
    weight: 600,
    scale: 1.14,
    ko: "StackBold",
  },
  dancing: {
    name: "Venice",
    family: "StackDancing",
    weight: 700,
    scale: 1.12,
    ko: "StackHand",
  },
  pacifico: {
    name: "Pacific",
    family: "StackPacifico",
    scale: 0.94,
    ko: "StackRound",
  },
  caveat: {
    name: "Memo",
    family: "StackCaveat",
    weight: 600,
    scale: 1.2,
    ko: "StackHand",
  },
  pop: { name: "POP", family: "StackPop", scale: 1, ko: "StackRound" },
  gaegu: { name: "삐뚤", family: "StackGaegu", scale: 1.12 },
  round: { name: "동글", family: "StackRound", scale: 1 },
  flower: { name: "꽃잎", family: "StackFlower", scale: 1.1 },
  bold: { name: "굵게", family: "StackBold", scale: 1.05 },
  clean: { name: "고딕", family: "StackUI", weight: 600, scale: 0.88 },
};
export const fontCSS = (id, px) => {
  const f = FONTS[id] || FONTS.hand;
  return `${f.weight || 400} ${px * f.scale}px ${f.family},${f.ko ? f.ko + "," : ""}StackUI,"Apple SD Gothic Neo","Noto Sans KR",sans-serif`;
};
const state = new Map(); // id -> promise, then true
export const fontReady = (id) => state.get(id) === true;
export function loadFont(id) {
  if (!FONTS[id]) return Promise.resolve();
  if (state.has(id)) return Promise.resolve(state.get(id));
  const f = FONTS[id],
    face = (family, w = 400, text) =>
      document.fonts.load(`${w} 24px ${family}`, text),
    p = Promise.all([
      face(f.family, f.weight, "가나 Abc"),
      f.ko && face(f.ko, 400, "가나 Abc"),
    ])
      .catch(() => {})
      .then(() => state.set(id, true));
  state.set(id, p);
  return p;
}
/** Every lettering style a project draws with. */
export const fontsOf = (p) =>
  [
    ...new Set([
      p.font,
      ...p.items.map((i) => i.font),
      ...[...(p.stickers || []), ...p.items.flatMap((i) => i.stickers || [])]
        .map((s) => s.font || (String(s.kind).startsWith("d-") ? "pop" : ""))
        .filter(Boolean),
      ...((p.stickers || []).some((s) => /^d-(married|xmas)$/.test(s.kind))
        ? ["vibes"]
        : []),
    ]),
  ].filter(Boolean);
