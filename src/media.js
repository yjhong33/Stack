import exifr from "exifr";
import { localDate, createProject } from "./core.js";
/** Photos per import. They are sorted by day first and chosen afterwards. */
const MANY = 60;
/** Changes with the pictures: a piece saved with older examples keeps them. */
const SAMPLE_ID = "stack-sample-c";
export const isSample = (a) => a.id.startsWith(SAMPLE_ID);
const STORY_ID = "stack-story-";
export const isStory = (a) => a.id.startsWith(STORY_ID);
const STORY_NAMES = [
  "you & me",
  "our heart",
  "hold me close",
  "best day ever",
  "hello, me",
  "good mood",
  "just for me",
  "can't stop smiling",
  "sea breeze",
  "pop!",
  "so sweet",
  "meow",
];
/** Four of a couple, then two sets of four of a woman. All were made by AI:
    none of them is a real person. */
export const SAMPLE_NAMES = [
  "you & me",
  "our heart",
  "hold me close",
  "best day ever",
  "hello, me",
  "good mood",
  "just for me",
  "can't stop smiling",
  "a little wink",
  "with love",
  "say cheese",
  "so happy",
];
/** Portraits keep their heads when a print shows them square. */
export const SAMPLE_CROP = { zoom: 1, x: 0, y: 0.33 };
const CELL = [560, 700];
export async function decode(blob, max = 1600) {
  let image;
  try {
    image = await createImageBitmap(blob, { imageOrientation: "from-image" });
    if (Math.max(image.width, image.height) > max) {
      const ratio = max / Math.max(image.width, image.height),
        small = await createImageBitmap(image, {
          resizeWidth: Math.round(image.width * ratio),
          resizeHeight: Math.round(image.height * ratio),
          resizeQuality: "high",
        });
      image.close();
      return small;
    }
    return image;
  } catch {
    const url = URL.createObjectURL(blob);
    try {
      image = await new Promise((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = () =>
          reject(
            Error("이 사진 형식을 열 수 없어요. JPG 또는 PNG로 바꿔 주세요."),
          );
        i.src = url;
      });
      const ratio = Math.min(
        1,
        max / Math.max(image.naturalWidth, image.naturalHeight),
      );
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(image.naturalWidth * ratio));
      c.height = Math.max(1, Math.round(image.naturalHeight * ratio));
      c.getContext("2d").drawImage(image, 0, 0, c.width, c.height);
      return c;
    } finally {
      URL.revokeObjectURL(url);
    }
  }
}
/** Browsers encode when idle, which can take seconds on a still screen. After a
    short wait the picture is encoded right away instead. */
export const canvasBlob = (canvas, type = "image/jpeg", q = 0.88) =>
  new Promise((resolve, reject) => {
    const done = (b) => {
      clearTimeout(late);
      if (b) resolve(b);
      else reject(Error("이미지를 만들지 못했어요."));
    };
    const late = setTimeout(() => {
      try {
        const [head, data] = canvas.toDataURL(type, q).split(","),
          text = atob(data),
          bytes = new Uint8Array(text.length);
        for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i);
        done(
          bytes.length &&
            new Blob([bytes], { type: head.slice(5).split(";")[0] }),
        );
      } catch (e) {
        reject(e);
      }
    }, 120);
    canvas.toBlob(done, type, q);
  });
export async function importPhotos(
  files,
  { progress = () => {}, signal } = {},
) {
  const assets = [],
    errors = [];
  let total = 0;
  for (const [i, file] of [...files].slice(0, MANY).entries()) {
    if (signal?.aborted) throw new DOMException("취소했어요.", "AbortError");
    try {
      if (file.size > 40 * 1024 * 1024)
        throw Error("사진 한 장은 40MB까지 지원해요.");
      total += file.size;
      if (total > 400 * 1024 * 1024)
        throw Error("한 번에 400MB까지 가져올 수 있어요.");
      const decoded = await decode(file, 800);
      let meta = {};
      try {
        meta =
          (await exifr.parse(file, {
            pick: ["DateTimeOriginal", "CreateDate"],
            reviveValues: true,
          })) || {};
      } catch {}
      const taken = meta.DateTimeOriginal || meta.CreateDate,
        date = localDate(taken);
      const c = document.createElement("canvas");
      const r = Math.min(1, 360 / Math.max(decoded.width, decoded.height));
      c.width = Math.max(1, Math.round(decoded.width * r));
      c.height = Math.max(1, Math.round(decoded.height * r));
      c.getContext("2d").drawImage(decoded, 0, 0, c.width, c.height);
      const preview = await canvasBlob(c);
      assets.push({
        id: crypto.randomUUID(),
        blob: file,
        preview,
        name: file.name.slice(0, 160),
        date,
        time: date
          ? `${String(taken.getHours()).padStart(2, "0")}:${String(taken.getMinutes()).padStart(2, "0")}`
          : null,
        width: decoded.width,
        height: decoded.height,
        importedAt: Date.now(),
      });
      decoded.close?.();
    } catch (e) {
      errors.push(`${file.name}: ${e.message}`);
    }
    progress((i + 1) / Math.min(files.length, MANY));
  }
  if (files.length > MANY) errors.push(`한 번에 ${MANY}장까지만 가져왔어요.`);
  return { assets, errors };
}
/** Twelve pictures from one file, four to a row. */
async function cutSheet(url, id, names) {
  const response = await fetch(url);
  if (!response.ok) throw Error("예시 사진을 불러오지 못했어요.");
  const sheet = await decode(await response.blob(), 2240);
  const cut = async (name, i) => {
    const c = document.createElement("canvas");
    [c.width, c.height] = CELL;
    c.getContext("2d").drawImage(
      sheet,
      ((i % 4) * sheet.width) / 4,
      (Math.floor(i / 4) * sheet.height) / 3,
      sheet.width / 4,
      sheet.height / 3,
      0,
      0,
      ...CELL,
    );
    const blob = await canvasBlob(c, "image/jpeg", 0.95);
    return {
      id: id + i,
      blob,
      preview: blob,
      name,
      date: null,
      sample: true,
      width: CELL[0],
      height: CELL[1],
    };
  };
  const assets = await Promise.all(names.map(cut));
  sheet.close?.();
  return assets;
}
export const sampleAssets = () =>
  cutSheet("./assets/sample-sheet.jpg", SAMPLE_ID, SAMPLE_NAMES);
/** The opening story and the guide show drawings (scripts/art/cartoon.js). */
export const storyAssets = () =>
  cutSheet("./assets/story-sheet.webp", STORY_ID, STORY_NAMES);
export async function migrateLegacy(old) {
  if (!old?.photos) return null;
  const samples = await sampleAssets();
  const assets = [],
    projects = [];
  for (const [n, entry] of (old.projects || []).entries()) {
    if (!entry.draft?.selected?.length) continue;
    const refs = [];
    for (const idx of entry.draft.selected) {
      const a = old.photos[idx];
      if (!a) continue;
      let asset;
      if (a.blob) {
        asset = { ...a, id: a.id || crypto.randomUUID(), preview: a.blob };
        delete asset.url;
      } else asset = samples[a.sample || 0];
      assets.push(asset);
      refs.push(asset);
    }
    if (!refs.length) continue;
    const p = createProject(refs, {
      look: undefined,
      title: entry.name || "이전 작업",
      motion: entry.draft.mode || "scatter",
      theme: entry.draft.theme === "soft" ? "soft" : "classic",
      caption: entry.draft.caption || "",
      decoration: entry.draft.deco || "star",
      sample: refs.every((a) => a.sample),
    });
    p.items = p.items.map((item, i) => ({
      ...item,
      caption: entry.draft.caption || "",
      frame: !(entry.draft.rawIds || []).includes(refs[i].id),
    }));
    projects.push(p);
  }
  return {
    projects,
    assets: [...new Map(assets.map((a) => [a.id, a])).values()],
  };
}
