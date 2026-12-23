import { THEMES, frameAt, layout, cropRect, clamp } from "./core.js";
import { decode } from "./media.js";
let grain;
function texture() {
  if (grain) return grain;
  grain = document.createElement("canvas");
  grain.width = grain.height = 96;
  const c = grain.getContext("2d"),
    d = c.createImageData(96, 96);
  let seed = 307;
  for (let i = 0; i < d.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647;
    const v = seed % 256;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 32;
  }
  c.putImageData(d, 0, 0);
  return grain;
}
export async function createSession(
  project,
  getAsset,
  { width = 1080, signal } = {},
) {
  await document.fonts.load("24px StackHand");
  const theme = THEMES[project.theme],
    tiles = new Map();
  try {
    for (const item of project.items) {
      if (signal?.aborted) throw new DOMException("취소했어요.", "AbortError");
      const asset = await getAsset(item.assetId);
      if (!asset?.blob)
        throw Error("사진 원본을 찾을 수 없어요. 백업에서 복원해 주세요.");
      const maxTile = Math.round(
        width * (project.motion === "stack" ? 0.82 : 0.48),
      );
      const image = await decode(
        asset.blob,
        Math.min(2200, Math.round(maxTile * item.crop.zoom)),
      );
      const tile = document.createElement("canvas"),
        w = maxTile,
        pad = item.frame ? w * 0.052 : 0;
      tile.width = w;
      tile.height = Math.round(item.frame ? w * 1.24 : w);
      const c = tile.getContext("2d");
      c.fillStyle = theme.frame;
      c.fillRect(0, 0, tile.width, tile.height);
      const size = w - pad * 2,
        rect = cropRect(image.width, image.height, size, item.crop);
      c.save();
      c.beginPath();
      c.rect(pad, pad, size, size);
      c.clip();
      if (project.filter > 0)
        c.filter =
          project.filter >= 0.5 ? theme.filter : "saturate(.92) contrast(.98)";
      c.drawImage(image, pad + rect.x, pad + rect.y, rect.w, rect.h);
      c.restore();
      image.close?.();
      if (item.frame) {
        c.save();
        c.globalAlpha = 0.2;
        c.fillStyle = c.createPattern(texture(), "repeat");
        c.fillRect(0, 0, w, tile.height);
        c.restore();
        const text = item.caption || project.caption || "";
        if (text) {
          const family =
            project.font === "clean" ? "sans-serif" : "StackHand, cursive";
          let size = w * 0.095;
          c.font = `${size}px ${family}`;
          while (c.measureText(text).width > w * 0.88 && size > w * 0.036) {
            size -= 1;
            c.font = `${size}px ${family}`;
          }
          c.fillStyle = theme.ink;
          c.textAlign = "center";
          c.textBaseline = "middle";
          c.fillText(text, w / 2, tile.height - w * 0.102, w * 0.9);
        }
      }
      tiles.set(item.id, tile);
    }
    return {
      draw(canvas, time = Infinity) {
        const ctx = canvas.getContext("2d"),
          W = canvas.width,
          H = canvas.height;
        ctx.fillStyle = theme.paper;
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.globalAlpha = 0.13;
        ctx.fillStyle = ctx.createPattern(texture(), "repeat");
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        const frame = frameAt(project, time);
        for (const [j, item] of frame.items.entries()) {
          const elapsed =
            (frame.localTime - (j * 0.68) / project.speed) /
            (0.52 / project.speed);
          const a = Number.isFinite(time) ? clamp(elapsed, 0, 1) : 1;
          if (!a) continue;
          const ease = 1 - Math.pow(1 - a, 3),
            g = layout(project, W, H, frame.count, j),
            tile = tiles.get(item.id);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.translate(g.x, g.y - (1 - ease) * H * 0.065);
          ctx.rotate(g.angle - (1 - ease) * 0.13);
          ctx.scale(1 + (1 - ease) * 0.07, 1 + (1 - ease) * 0.07);
          ctx.shadowColor = "#2b251b45";
          ctx.shadowBlur = W * 0.012;
          ctx.shadowOffsetX = W * 0.003;
          ctx.shadowOffsetY = W * 0.007;
          ctx.drawImage(
            tile,
            -g.w / 2,
            -((g.w * tile.height) / tile.width) / 2,
            g.w,
            (g.w * tile.height) / tile.width,
          );
          ctx.restore();
        }
        if (project.decoration !== "none" && project.decoration) {
          ctx.strokeStyle = theme.ink;
          ctx.lineWidth = Math.max(1.5, W * 0.002);
          for (const [x, y, s] of [
            [0.86, 0.08, 0.026],
            [0.08, 0.65, 0.019],
          ]) {
            ctx.save();
            ctx.translate(W * x, H * y);
            let r = W * s;
            ctx.beginPath();
            if (project.decoration === "heart") {
              ctx.moveTo(0, r * 0.8);
              ctx.bezierCurveTo(-r * 2, -r * 0.3, -r, -r * 1.8, 0, -r * 0.6);
              ctx.bezierCurveTo(r, -r * 1.8, r * 2, -r * 0.3, 0, r * 0.8);
            } else {
              for (let k = 0; k < 10; k++) {
                let t = (k * Math.PI) / 5 - Math.PI / 2,
                  rr = k % 2 ? r * 0.4 : r;
                ctx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr);
              }
              ctx.closePath();
            }
            ctx.stroke();
            ctx.restore();
          }
        }
      },
      close() {
        for (const tile of tiles.values()) {
          tile.width = tile.height = 1;
        }
        tiles.clear();
      },
    };
  } catch (e) {
    for (const tile of tiles.values()) tile.width = tile.height = 1;
    throw e;
  }
}
