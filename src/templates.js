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
    id: "sunset",
    name: "Sunset Blvd",
    line: "해 질 무렵, 야자수 길",
    max: 6,
    set: { motion: "scatter", theme: "sunset", head: 0.13, seed: 2 },
    stickers: [
      text("Sunset Blvd", "tail", 0.158, 0.5, 0.08, "#ff4f93", -0.05, "neon"),
      art("l-car", 0.27, 0.83, 0.945, -0.05),
    ],
  },
  {
    id: "city",
    name: "City Lights",
    line: "언덕에서 내려다본 밤",
    max: 5,
    set: { motion: "cascade", theme: "city", seed: 4 },
    stickers: [
      art("l-la", 0.27, 0.83, 0.085, 0.14),
      text("city lights", "tail", 0.115, 0.3, 0.93, "#ff9a3d", -0.06, "neon"),
    ],
  },
  {
    id: "motel",
    name: "Neon Motel",
    line: "간판 불빛 아래 네 컷",
    max: 4,
    set: { motion: "grid", theme: "motel", head: 0.15, tilt: 1.3 },
    stickers: [
      text("MOTEL", "neon", 0.17, 0.5, 0.085, "#ff3f7f", 0, "neon"),
      art("l-vacancy", 0.32, 0.8, 0.945, -0.06),
      art("l-shake", 0.22, 0.13, 0.925, -0.1),
    ],
  },
  {
    id: "midnight",
    name: "Midnight",
    line: "밤을 담은 표지 한 장",
    max: 3,
    set: { motion: "cover", theme: "midnight", head: 0.14, seed: 1 },
    stickers: [
      text("Midnight", "tail", 0.21, 0.5, 0.075, "#9a7bff", -0.03, "neon"),
      text("los angeles, 12 a.m.", "serif", 0.044, 0.5, 0.176, "#ffc98a"),
    ],
  },
  {
    id: "booth",
    name: "Photo Booth",
    line: "나란히 두 줄",
    max: 8,
    set: { motion: "strip", theme: "velvet" },
    stickers: [
      art("l-disco", 0.2, 0.87, 0.085, 0.1),
      art("l-lips", 0.17, 0.12, 0.93, -0.25),
    ],
  },
  {
    id: "drive",
    name: "Night Drive",
    line: "불빛을 따라 겹겹이",
    max: 8,
    set: { motion: "stack", theme: "drive", ratio: "4:5", tilt: 1.4 },
    stickers: [
      art("l-cassette", 0.26, 0.85, 0.87, 0.16),
      text("night drive", "tail", 0.125, 0.3, 0.09, "#22c9c0", -0.09, "neon"),
    ],
  },
  {
    id: "contact",
    name: "Contact Sheet",
    line: "필름 한 롤 그대로",
    max: 12,
    set: {
      motion: "wall",
      theme: "noir",
      background: "#120d2a",
      head: 0.05,
      tilt: 0.5,
    },
    stickers: [
      text("36 shots, one night", "caveat", 0.056, 0.31, 0.036, "#ff7ba4"),
    ],
  },
  {
    id: "greetings",
    name: "Greetings",
    line: "서쪽 끝에서 보내는 엽서",
    max: 5,
    set: { motion: "cascade", theme: "greetings", head: 0.1, seed: 3 },
    stickers: [
      text(
        "Greetings from L.A.",
        "tail",
        0.085,
        0.39,
        0.058,
        "#ff3f7f",
        -0.04,
        "neon",
      ),
      art("l-palm", 0.2, 0.88, 0.085, 0.1),
    ],
  },
  {
    id: "diary",
    name: "Long Night",
    line: "사진이 많은 날",
    max: 24,
    set: {
      motion: "scatter",
      theme: "sunset",
      pattern: "stars",
      background: "#241a5c",
      tilt: 1.2,
    },
    stickers: [art("l-moon", 0.18, 0.88, 0.93, 0.1)],
  },
];
export const templateOf = (id) =>
  TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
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
