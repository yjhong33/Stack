import { createProject } from "./core.js";
import { ART } from "./stickers.js";
/* Starting points. Each one is an ordinary project: everything stays editable. */
const text = (t, font, size, x, y, color, rotation = 0, style = "plain") => ({
  kind: "text",
  text: t,
  font,
  style,
  size,
  x,
  y,
  color,
  rotation,
});
const art = (kind, size, x, y, rotation = 0) => ({
  kind,
  art: 2,
  size,
  x,
  y,
  rotation,
  color: ART[kind]?.c || "#342e29",
});
export const TEMPLATES = [
  {
    id: "lisboa",
    name: "Lisboa",
    line: "타일 위의 우표들",
    max: 5,
    set: { motion: "cascade", theme: "lisboa", seed: 4 },
    stickers: [
      art("e-sardine", 0.26, 0.82, 0.075, -0.2),
      art("e-postmark", 0.34, 0.24, 0.93, -0.2),
    ],
  },
  {
    id: "riviera",
    name: "Riviera",
    line: "햇살 가득한 하루",
    max: 6,
    set: { motion: "scatter", theme: "riviera", head: 0.13, seed: 2 },
    stickers: [
      text("Riviera", "vibes", 0.16, 0.5, 0.078, "#2f55a8", -0.04, "outline"),
      art("e-lemon", 0.2, 0.88, 0.94, 0.2),
    ],
  },
  {
    id: "cafe",
    name: "Petit Café",
    line: "커피 한 잔의 오후",
    max: 4,
    set: { motion: "grid", theme: "cafe", head: 0.14, tilt: 1.3 },
    stickers: [
      text(
        "petit café",
        "pacifico",
        0.105,
        0.5,
        0.085,
        "#8f1d2b",
        -0.03,
        "outline",
      ),
      art("e-croissant", 0.25, 0.86, 0.93, 0.25),
      art("e-espresso", 0.22, 0.13, 0.93, -0.1),
    ],
  },
  {
    id: "journal",
    name: "Journal",
    line: "잡지 표지 한 장",
    max: 3,
    set: { motion: "cover", theme: "journal", head: 0.14, seed: 1 },
    stickers: [
      text("Journal", "italic", 0.215, 0.5, 0.082, "#211d1a"),
      text("une belle journée", "serif", 0.042, 0.5, 0.158, "#d8442f"),
    ],
  },
  {
    id: "booth",
    name: "Photo Booth",
    line: "나란히 두 줄",
    max: 8,
    set: { motion: "strip", theme: "cherry" },
    stickers: [art("e-check", 0.17, 0.87, 0.08, 0.2)],
  },
  {
    id: "gelato",
    name: "Gelato",
    line: "겹겹이 쌓는 색",
    max: 8,
    set: {
      motion: "stack",
      theme: "gelato",
      ratio: "4:5",
      tilt: 1.4,
    },
    stickers: [
      art("e-gelato", 0.24, 0.86, 0.84, 0.16),
      text(
        "ciao, ciao!",
        "dancing",
        0.1,
        0.3,
        0.085,
        "#d8442f",
        -0.1,
        "outline",
      ),
    ],
  },
  {
    id: "contact",
    name: "Contact Sheet",
    line: "필름 한 롤 그대로",
    max: 12,
    set: { motion: "wall", theme: "noir", head: 0.05, tilt: 0.5 },
    stickers: [
      text("36 poses, one day", "caveat", 0.056, 0.31, 0.036, "#ff7a5c"),
    ],
  },
  {
    id: "postcard",
    name: "Postcard",
    line: "여행지에서 보내는 엽서",
    max: 5,
    set: { motion: "cascade", theme: "postcard", head: 0.1, seed: 3 },
    stickers: [
      text("wish you were here", "vibes", 0.086, 0.41, 0.058, "#27454f", -0.03),
      art("e-stamp", 0.17, 0.87, 0.075, 0.08),
    ],
  },
  {
    id: "diary",
    name: "Long Story",
    line: "사진이 많은 날",
    max: 24,
    set: { motion: "scatter", theme: "soft", tilt: 1.2 },
    stickers: [art("e-tulip", 0.18, 0.88, 0.93, 0.2)],
  },
];
export const templateOf = (id) =>
  TEMPLATES.find((t) => t.id === id) || TEMPLATES[1];
/** A project ready to receive photos, up to the template's number. */
export function fromTemplate(id, assets = [], extra = {}) {
  const t = templateOf(id);
  return createProject(assets, {
    max: t.max,
    ...t.set,
    stickers: t.stickers.map((s) => ({ ...s, id: crypto.randomUUID() })),
    ...extra,
  });
}
