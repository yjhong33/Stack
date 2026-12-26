import { THEMES, frameAt, layout, cropRect, clamp } from "./core.js";
import { drawSticker } from "./stickers.js";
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
    tiles = new Map(),
    images = new Map();
  let hits = [];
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
        asset.displayBlob || asset.blob,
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
      }
      if (item.frame && project.theme === "archive") {
        c.save();
        c.globalAlpha = 0.7;
        c.fillStyle = "#e6d3a1";
        c.translate(w * 0.5, w * 0.04);
        c.rotate(-0.06);
        c.fillRect(-w * 0.19, -w * 0.035, w * 0.38, w * 0.09);
        c.restore();
      }
      if (item.frame && project.theme === "travel") {
        c.save();
        c.strokeStyle = theme.ink;
        c.globalAlpha = 0.45;
        c.lineWidth = w * 0.003;
        c.setLineDash([w * 0.009, w * 0.009]);
        c.strokeRect(w * 0.035, w * 0.035, w * 0.93, tile.height - w * 0.07);
        c.restore();
      }
      tiles.set(item.id, tile);
    }
    for (const sticker of [
      ...(project.stickers || []),
      ...project.items.flatMap((i) => i.stickers || []),
    ]) {
      if (sticker.assetId && !images.has(sticker.assetId)) {
        const asset = await getAsset(sticker.assetId);
        if (!asset?.blob) throw Error("스티커 원본을 찾을 수 없어요.");
        images.set(sticker.assetId, await decode(asset.blob, 1200));
      }
    }
    return {
      update(value) {
        project = value;
      },
      hitTest(x, y) {
        return [...hits]
          .reverse()
          .find(
            (h) => Math.abs(x - h.x) <= h.w / 2 && Math.abs(y - h.y) <= h.h / 2,
          );
      },
      draw(canvas, time = Infinity, { selectedSticker } = {}) {
        const ctx = canvas.getContext("2d"),
          W = canvas.width,
          H = canvas.height;
        hits = [];
        ctx.fillStyle = project.background || theme.paper;
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.globalAlpha = 0.13;
        ctx.fillStyle = ctx.createPattern(texture(), "repeat");
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
        const frame = frameAt(project, time);
        if (project.motion === "strip") {
          const sw = Math.min(W * 0.39, H * 0.16),
            sh = sw * 1.29 * frame.count;
          ctx.save();
          ctx.fillStyle = theme.frame;
          ctx.shadowColor = "#0008";
          ctx.shadowBlur = W * 0.025;
          ctx.fillRect(
            W / 2 - sw * 0.57,
            H / 2 - sh / 2 - sw * 0.08,
            sw * 1.14,
            sh + sw * 0.16,
          );
          ctx.restore();
        }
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
          ctx.shadowColor = "transparent";
          const cardH = (g.w * tile.height) / tile.width;
          const text = item.caption || project.caption || "";
          if (item.frame && text) {
            let fontSize = g.w * 0.095;
            const family =
              project.font === "clean" ? "sans-serif" : "StackHand, cursive";
            ctx.font = `${fontSize}px ${family}`;
            while (
              ctx.measureText(text).width > g.w * 0.88 &&
              fontSize > g.w * 0.036
            )
              ctx.font = `${--fontSize}px ${family}`;
            ctx.fillStyle = theme.ink;
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(text, 0, cardH / 2 - g.w * 0.102, g.w * 0.9);
          }
          ctx.translate(-g.w / 2, -cardH / 2);
          hits.push({
            type: "photo",
            itemId: item.id,
            x: g.x / W,
            y: g.y / H,
            w: g.w / W,
            h: cardH / H,
          });
          for (const sticker of item.stickers || []) {
            drawSticker(ctx, sticker, g.w, cardH, images);
            const dx = (sticker.x - 0.5) * g.w,
              dy = (sticker.y - 0.5) * cardH;
            hits.push({
              type: "sticker",
              id: sticker.id,
              itemId: item.id,
              x: (g.x + dx * Math.cos(g.angle) - dy * Math.sin(g.angle)) / W,
              y: (g.y + dx * Math.sin(g.angle) + dy * Math.cos(g.angle)) / H,
              w: (sticker.size * g.w) / W,
              h: (sticker.size * g.w) / H,
              card: g,
            });
            if (selectedSticker === sticker.id) {
              ctx.strokeStyle = "#749bc8";
              ctx.lineWidth = 2;
              ctx.strokeRect(
                sticker.x * g.w - (sticker.size * g.w) / 2,
                sticker.y * cardH - (sticker.size * g.w) / 2,
                sticker.size * g.w,
                sticker.size * g.w,
              );
            }
          }
          ctx.restore();
        }
        for (const sticker of project.stickers || []) {
          drawSticker(ctx, sticker, W, H, images);
          hits.push({
            type: "sticker",
            id: sticker.id,
            x: sticker.x,
            y: sticker.y,
            w: sticker.size,
            h: (sticker.size * W) / H,
          });
          if (selectedSticker === sticker.id) {
            ctx.strokeStyle = "#749bc8";
            ctx.lineWidth = 3;
            ctx.strokeRect(
              sticker.x * W - (sticker.size * W) / 2,
              sticker.y * H - (sticker.size * W) / 2,
              sticker.size * W,
              sticker.size * W,
            );
          }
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
        for (const image of images.values()) image.close?.();
        images.clear();
      },
    };
  } catch (e) {
    for (const image of images.values()) image.close?.();
    for (const tile of tiles.values()) tile.width = tile.height = 1;
    throw e;
  }
}
