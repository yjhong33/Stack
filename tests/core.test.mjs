import test from "node:test";
import assert from "node:assert/strict";
import {
  createProject,
  timeline,
  frameAt,
  layout,
  cropRect,
  localDate,
  safeProject,
  assetIds,
  MODES,
} from "../src/core.js";
const project = (n = 6, extra = {}) =>
  createProject(
    Array.from({ length: n }, (_, i) => ({ id: String(i) })),
    extra,
  );
test("all photos are included once across motion groups at all supported counts", () => {
  for (const motion of Object.keys(MODES))
    for (const n of [1, 2, 3, 4, 5, 6, 7, 12, 24]) {
      const p = project(n, { motion }),
        t = timeline(p),
        ids = t.groups.flatMap((g) =>
          frameAt(p, g.start + 0.001).items.map((x) => x.assetId),
        );
      assert.deepEqual(
        ids,
        p.items.map((x) => x.assetId),
      );
      assert.equal(t.frames, Math.ceil(t.duration * 30));
      assert.deepEqual(
        frameAt(p, Infinity).items.map((x) => x.assetId),
        p.items.slice(t.groups.at(-1).offset).map((x) => x.assetId),
      );
    }
});
test("slower and faster speed preserves grouping and changes duration proportionally", () => {
  const p = project(9);
  const t = timeline(p);
  assert.equal(timeline({ ...p, speed: 0.5 }).duration, t.duration * 2);
  assert.equal(timeline({ ...p, speed: 2 }).duration, t.duration / 2);
});
test("all layouts stay inside safe canvas bounds with their rotated frame", () => {
  for (const [W, H] of [
    [1080, 1920],
    [1080, 1350],
    [1080, 1080],
  ])
    for (const motion of ["scatter", "stack", "grid"])
      for (const n of [1, 4, 6])
        for (let seed = 0; seed < 10; seed++)
          for (let i = 0; i < n; i++) {
            const g = layout(project(n, { motion, seed }), W, H, n, i);
            const dx =
                Math.abs((Math.cos(g.angle) * g.w) / 2) +
                Math.abs((Math.sin(g.angle) * g.h) / 2),
              dy =
                Math.abs((Math.sin(g.angle) * g.w) / 2) +
                Math.abs((Math.cos(g.angle) * g.h) / 2);
            assert.ok(
              g.x - dx >= 0 && g.x + dx <= W && g.y - dy >= 0 && g.y + dy <= H,
              JSON.stringify({ W, H, motion, n, g }),
            );
          }
});
test("crop always covers square without stretching and clamps empty edges", () => {
  for (const [w, h] of [
    [1600, 900],
    [900, 1600],
    [1000, 1000],
  ])
    for (const z of [0.1, 1, 2, 8])
      for (const x of [-100, 0, 100]) {
        const r = cropRect(w, h, 500, { zoom: z, x, y: -x });
        assert.ok(
          r.x <= 0.001 &&
            r.y <= 0.001 &&
            r.x + r.w >= 499.999 &&
            r.y + r.h >= 499.999,
        );
        assert.ok(Math.abs(r.w / r.h - w / h) < 1e-8);
        assert.ok(r.crop.zoom >= 1 && r.crop.zoom <= 5);
      }
});
test("capture date uses local calendar fields and missing dates stay missing", () => {
  const d = new Date(2026, 0, 1, 0, 15);
  assert.equal(localDate(d), "2026-01-01");
  assert.equal(localDate(null), null);
  assert.equal(localDate(new Date("invalid")), null);
});
test("projects have independent photo instances for shared assets", () => {
  const p = project(2),
    q = project(2);
  p.items[0].crop.zoom = 2;
  assert.equal(q.items[0].crop.zoom, 1);
  assert.notEqual(p.items[0].id, q.items[0].id);
  assert.equal(safeProject(p), p);
  assert.throws(() => safeProject({ ...p, items: [] }));
  assert.throws(() => safeProject({ ...p, motion: "unknown" }));
});

test("stickers retain custom image references and reject malformed transforms", () => {
  const p = project(2);
  const sticker = {
    id: "s",
    kind: "star",
    assetId: "cutout",
    x: 0.5,
    y: 0.5,
    size: 0.2,
    rotation: 0,
    color: "#ffffff",
  };
  p.items[0].stickers = [sticker];
  p.stickers = [{ ...sticker, id: "scene" }];
  assert.deepEqual(assetIds(p), ["0", "1", "cutout"]);
  assert.equal(safeProject(p), p);
  p.stickers[0].size = Infinity;
  assert.throws(() => safeProject(p));
});
test("legacy projects without sticker or background fields still validate", () => {
  const p = project();
  delete p.stickers;
  delete p.background;
  p.items.forEach((i) => delete i.stickers);
  assert.equal(safeProject(p), p);
});
test("booth strip frames fit all ratios including four photographs", () => {
  for (const [W, H] of [
    [1080, 1920],
    [1080, 1350],
    [1080, 1080],
  ])
    for (let n = 1; n <= 4; n++)
      for (let i = 0; i < n; i++) {
        const g = layout(project(n, { motion: "strip" }), W, H, n, i);
        assert.ok(g.y - g.h / 2 >= 0 && g.y + g.h / 2 <= H);
      }
});
