import test from "node:test";
import assert from "node:assert/strict";
import {
  createProject,
  timeline,
  layout2,
  perScene,
  safeProject,
  filterFor,
  defaultLook,
  clone,
  MODES,
  RATIOS,
  STYLES,
  LOOKS,
  THEMES,
} from "../src/core.js";
import { filterMatrix } from "../src/filters.js";
import { ART } from "../src/stickers.js";
import { cardShape } from "../src/render.js";
const project = (n = 6, extra = {}) =>
  createProject(
    Array.from({ length: n }, (_, i) => ({ id: String(i) })),
    extra,
  );

test("1 to 24 photos stay inside the picture in every layout, theme and ratio", () => {
  const sizes = {
    "9:16": [1080, 1920],
    "2:3": [1080, 1620],
    "4:5": [1080, 1350],
    "1:1": [1080, 1080],
  };
  for (const ratio of Object.keys(RATIOS)) {
    const [W, H] = sizes[ratio];
    for (const motion of Object.keys(MODES))
      for (const theme of Object.keys(STYLES))
        for (let n = 1; n <= 24; n++) {
          const p = project(n, { motion, ratio, theme });
          let seen = 0;
          for (const group of timeline(p).groups) {
            const count = group.length ?? group.items?.length ?? group.count;
            seen += count;
            for (let i = 0; i < count; i++) {
              const g = layout2(p, W, H, count, i),
                h = g.strip || g.sheet ? g.h : g.w * cardShape(p, p.items[i]).h,
                c = Math.abs(Math.cos(g.angle)),
                s = Math.abs(Math.sin(g.angle)),
                hw = (g.w * c + h * s) / 2,
                hh = (g.w * s + h * c) / 2;
              assert.ok(
                g.x - hw >= -1 &&
                  g.x + hw <= W + 1 &&
                  g.y - hh >= -1 &&
                  g.y + hh <= H + 1,
                `${ratio} ${motion} ${theme} n=${n} i=${i}/${count}`,
              );
            }
          }
          assert.equal(seen, n, "no photo is left out");
          assert.ok(perScene(p) >= 1);
        }
  }
});

test("a shared sheet stays inside the picture, however it leans", () => {
  for (const [W, H, ratio] of [
    [1080, 1920, "9:16"],
    [1080, 1620, "2:3"],
    [1080, 1350, "4:5"],
    [1080, 1080, "1:1"],
  ])
    for (const motion of ["booth", "cuts", "tall"])
      for (const theme of ["check", "cut"])
        for (const tilt of [0, 1, 2])
          for (let n = 1; n <= 4; n++) {
            const p = project(n, { motion, ratio, theme, tilt }),
              { angle, sheet } = layout2(p, W, H, n, 0),
              w = sheet.u * (1 + 2 * sheet.e),
              h = sheet.u * (sheet.tall + 2 * sheet.e),
              c = Math.cos(angle),
              s = Math.abs(Math.sin(angle)),
              at = `${ratio} ${motion} ${theme} ${tilt} n=${n}`;
            assert.ok(w * c + h * s < W, at);
            assert.ok(w * s + h * c < H, at);
          }
});

test("work and backups from before the redesign still validate, bad new fields do not", () => {
  const old = project(3);
  delete old.look;
  assert.doesNotThrow(() => safeProject(clone(old)));
  const now = project(2);
  Object.assign(now.items[0], { filter: "mono", font: "clean" });
  assert.doesNotThrow(() => safeProject(clone(now)));
  for (const damage of [
    (p) => (p.line = "가".repeat(81)),
    (p) => (p.back = 3),
    (p) => (p.clear = "yes"),
    (p) => (p.line = 3),
    (p) => (p.look = 3),
    (p) => (p.items[0].filter = "url(#x)"),
    (p) => (p.items[0].font = "evil"),
  ]) {
    const p = clone(now);
    damage(p);
    assert.throws(() => safeProject(p));
  }
});

test("a photo's own filter wins over the theme's", () => {
  const p = project(2);
  p.items[0].filter = "mono";
  assert.notEqual(filterFor(p, p.items[0]), filterFor(p, p.items[1]));
  for (const theme of Object.keys(THEMES))
    assert.ok(LOOKS[defaultLook(project(1, { theme }))], theme);
});

test("mono filter gives equal colour channels", () => {
  const mono = project(1);
  mono.items[0].filter = "mono";
  const m = Array.from(filterMatrix(filterFor(mono, mono.items[0])));
  assert.ok(m.length >= 9 && m.every(Number.isFinite));
  const w = m.length / 3;
  for (let k = 0; k < w; k++) {
    assert.ok(Math.abs(m[k] - m[w + k]) < 0.02);
    assert.ok(Math.abs(m[k] - m[2 * w + k]) < 0.02);
  }
});

test("every offered sticker can be stored", () => {
  for (const kind of Object.keys(ART)) {
    const p = project(1);
    p.items[0].stickers = [
      {
        id: "s",
        kind,
        art: 2,
        x: 0.5,
        y: 0.5,
        size: 0.2,
        rotation: 0,
        color: ART[kind].c,
      },
    ];
    assert.doesNotThrow(() => safeProject(p), kind);
  }
});
