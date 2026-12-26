import { createProject } from "./core.js";
/* Starting points. Each one is an ordinary project: everything stays editable. */
export const TEMPLATES = [
  {
    id: "scatter",
    name: "흩어 놓기",
    line: "조금씩 비뚤게 놓은 여섯 장",
    max: 6,
    set: { motion: "scatter" },
  },
  {
    id: "stack",
    name: "겹쳐 쌓기",
    line: "한 장씩 쌓이는 사진",
    max: 8,
    set: { motion: "stack" },
  },
  {
    id: "grid",
    name: "나란히",
    line: "반듯하게 놓은 네 장",
    max: 4,
    set: { motion: "grid", tilt: 0 },
  },
  {
    id: "strip",
    name: "포토부스",
    line: "나란히 두 줄",
    max: 8,
    set: { motion: "strip" },
  },
  {
    id: "cover",
    name: "표지",
    line: "크게 한 장, 곁에 두 장",
    max: 3,
    set: { motion: "cover", seed: 1 },
  },
  {
    id: "cascade",
    name: "흐르듯",
    line: "위에서 아래로 이어지는 하루",
    max: 5,
    set: { motion: "cascade", seed: 4 },
  },
  {
    id: "wall",
    name: "빼곡하게",
    line: "한 장에 모은 열두 장",
    max: 12,
    set: { motion: "wall", tilt: 0.5 },
  },
  {
    id: "diary",
    name: "긴 하루",
    line: "사진이 많은 날",
    max: 24,
    set: { motion: "scatter", tilt: 1.2, seed: 5 },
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
    ...extra,
  });
}
/** The same template filled with the six example photos and their names. */
export function example(id, photos) {
  const list = Array.from(
      { length: Math.min(templateOf(id).max, 12) },
      (_, i) => photos[i % 6],
    ),
    p = fromTemplate(id, list);
  p.items.forEach((item, i) => (item.caption = list[i].name || ""));
  return p;
}
