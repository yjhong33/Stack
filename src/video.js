import { Muxer, ArrayBufferTarget } from "mp4-muxer";
import { createSession } from "./render.js";
import { RATIOS, timeline } from "./core.js";
import { canvasBlob } from "./media.js";
const abort = () => new DOMException("취소했어요.", "AbortError");
const tick = () => new Promise((r) => setTimeout(r, 0));
export function outputSize(p, quality = "1080") {
  const base = RATIOS[p.ratio],
    factor = quality === "720" ? 2 / 3 : quality === "2160" ? 2 : 1;
  return base.map((n) => Math.round((n * factor) / 2) * 2);
}
export async function mp4Config(p, quality = "1080") {
  if (!globalThis.VideoEncoder || !globalThis.VideoFrame) return null;
  const [width, height] = outputSize(p, quality);
  for (const codec of ["avc1.420028", "avc1.4d0028", "avc1.640028"]) {
    const config = {
      codec,
      width,
      height,
      bitrate: width * height * 5,
      framerate: 30,
      avc: { format: "avc" },
      hardwareAcceleration: "no-preference",
    };
    try {
      if ((await VideoEncoder.isConfigSupported(config)).supported)
        return config;
    } catch {}
  }
  return null;
}
export function recordingType() {
  if (!globalThis.MediaRecorder) return null;
  return (
    [
      "video/mp4;codecs=avc1.42E01E",
      "video/mp4",
      "video/webm;codecs=vp9",
      "video/webm;codecs=vp8",
      "video/webm",
    ].find((x) => MediaRecorder.isTypeSupported(x)) || null
  );
}
/** One PNG for every scene, in order, so no photo is left out. */
export async function exportImages(
  p,
  getAsset,
  { quality = "1080", signal, progress = () => {} } = {},
) {
  const [width, height] = outputSize(p, quality),
    count = timeline(p).groups.length,
    blobs = [];
  const session = await createSession(p, getAsset, { width, signal });
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  try {
    for (let scene = 0; scene < count; scene++) {
      if (signal?.aborted) throw abort();
      session.draw(c, Infinity, { scene });
      blobs.push(await canvasBlob(c, "image/png"));
      progress((scene + 1) / count);
    }
    return blobs;
  } finally {
    session.close();
    c.width = c.height = 1;
  }
}
export async function exportVideo(
  p,
  getAsset,
  { quality = "1080", signal, progress = () => {} } = {},
) {
  const config = await mp4Config(p, quality);
  const [width, height] = outputSize(p, quality);
  const session = await createSession(p, getAsset, { width, signal });
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const timing = timeline(p);
  try {
    if (config) {
      const target = new ArrayBufferTarget(),
        muxer = new Muxer({
          target,
          video: { codec: "avc", width, height },
          fastStart: "in-memory",
          firstTimestampBehavior: "offset",
        });
      let failure = null;
      const encoder = new VideoEncoder({
        output: (chunk, meta) => {
          try {
            muxer.addVideoChunk(chunk, meta);
          } catch (e) {
            failure = e;
          }
        },
        error: (e) => (failure = e),
      });
      try {
        encoder.configure(config);
        // Whole pictures only where a scene begins, so still parts stay steady.
        const whole = new Set(
          timing.groups.map((g) => Math.ceil(g.start * 30 - 1e-6)),
        );
        for (let i = 0; i < timing.frames; i++) {
          if (signal?.aborted) throw abort();
          if (failure) throw failure;
          session.draw(c, Math.min(i / 30, timing.duration));
          const frame = new VideoFrame(c, {
            timestamp: Math.round((i * 1e6) / 30),
            duration: Math.round(1e6 / 30),
          });
          try {
            encoder.encode(frame, { keyFrame: whole.has(i) });
          } finally {
            frame.close();
          }
          while (encoder.encodeQueueSize > 8 && !failure && !signal?.aborted)
            await tick();
          if (i % 4 === 0) {
            progress(i / timing.frames);
            await tick();
          }
        }
        await encoder.flush();
        if (failure) throw failure;
        if (signal?.aborted) throw abort();
        muxer.finalize();
        progress(1);
        return new Blob([target.buffer], { type: "video/mp4" });
      } finally {
        if (encoder.state !== "closed") encoder.close();
      }
    }
    const mimeType = recordingType();
    if (!mimeType)
      throw Error(
        "이 브라우저에서는 영상을 만들 수 없어요. 이미지로 저장하거나 다른 브라우저를 이용해 주세요.",
      );
    const stream = c.captureStream(30),
      rec = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: width * height * 5,
      }),
      chunks = [];
    try {
      const stopped = new Promise((resolve, reject) => {
        rec.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data);
        };
        rec.onstop = resolve;
        rec.onerror = () => reject(Error("영상 인코딩에 실패했어요."));
      });
      rec.start(200);
      const start = performance.now();
      while ((performance.now() - start) / 1000 < timing.duration) {
        if (signal?.aborted) break;
        if (document.hidden)
          throw Error(
            "영상을 만드는 동안 앱을 열어 주세요. 편집 내용은 그대로 유지돼요.",
          );
        const t = (performance.now() - start) / 1000;
        session.draw(c, t);
        progress(t / timing.duration);
        await new Promise((r) => setTimeout(r, 30));
      }
      if (rec.state !== "inactive") rec.stop();
      await stopped;
      if (signal?.aborted) throw abort();
      const blob = new Blob(chunks, { type: mimeType.split(";")[0] });
      if (blob.size < 1000)
        throw Error("빈 영상이 생성됐어요. 다시 시도해 주세요.");
      progress(1);
      return blob;
    } finally {
      if (rec.state !== "inactive") rec.stop();
      stream.getTracks().forEach((t) => t.stop());
    }
  } finally {
    session.close();
    c.width = c.height = 1;
  }
}
