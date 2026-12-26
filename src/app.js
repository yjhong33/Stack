import { S, app, MODAL } from "./state.js";
import {
  RATIOS,
  assetIds,
  createProject,
  clamp,
  clone,
  defaultLook,
  captionFor,
  fontFor,
  isLook2,
  perScene,
  timeline,
} from "./core.js";
import * as store from "./storage.js";
import {
  importPhotos,
  sampleAssets,
  migrateLegacy,
  canvasBlob,
  decode,
  SAMPLE_NAMES,
} from "./media.js";
import { createPreview } from "./render.js";
import {
  exportImages,
  exportVideo,
  mp4Config,
  recordingType,
} from "./video.js";
import { backupAll, restoreBackup } from "./backup.js";
import { shareFiles, isNative } from "./platform.js";
import { ART } from "./stickers.js";
import * as native from "./nativeAssets.js";
import * as stage from "./stage.js";
import * as pick from "./picker.js";
import { patch } from "./patch.js";
import { screen, esc, libraryGrid } from "./screens.js";

const $ = (s) => document.querySelector(s),
  root = $("#app"),
  dialog = $("#dialog");
let pending = [], // imported but not yet stored with a project
  saveTimer,
  saveChain = Promise.resolve(),
  aborter = null,
  installPrompt = null,
  opener = null,
  toastUndo = false;

/* ---- small services ---- */
const urls = new Map();
app.url = S.url = (blob) => {
  if (!blob) return "";
  if (!urls.has(blob)) urls.set(blob, URL.createObjectURL(blob));
  return urls.get(blob);
};
function cleanUrls() {
  const used = new Set(S.projects.map((p) => p.thumbnail));
  for (const a of S.assets.values())
    used.add(a.preview).add(a.blob).add(a.displayBlob);
  for (const [blob, u] of urls)
    if (!used.has(blob)) {
      URL.revokeObjectURL(u);
      urls.delete(blob);
    }
}
const getAsset = async (id) => S.assets.get(id) || store.getAsset(id);
const preview = createPreview(getAsset, () => stage.paint());
stage.setPreview(preview);
const prepare = (p) => preview.prepare(p).catch((e) => app.toast(e.message));

app.toast = (text, undo = false) => {
  const el = $("#toast");
  toastUndo = undo;
  el.innerHTML = `<div><span>${esc(text)}</span>${undo ? '<button type="button" data-a="undo">실행 취소</button>' : ""}</div>`;
  el.classList.add("show");
  clearTimeout(app.toast.timer);
  app.toast.timer = setTimeout(hideToast, undo ? 5000 : 3200);
};
function hideToast() {
  $("#toast").classList.remove("show");
  toastUndo = false;
}
/** A small question or message. Resolves to the typed text, true or false. */
function ask(
  title,
  text,
  { confirm = "확인", cancel = false, input, danger } = {},
) {
  const from = document.activeElement;
  $("#dialog-content").innerHTML =
    `<h2 id="dialog-title">${esc(title)}</h2>${text ? `<p>${esc(text)}</p>` : ""}${input !== undefined ? `<input id="dialog-input" aria-label="${esc(title)}" maxlength="40" value="${esc(input)}">` : ""}`;
  $("#dialog-ok").textContent = confirm;
  $("#dialog-ok").className = danger ? "pri danger" : "pri";
  $("#dialog-cancel").hidden = !cancel;
  dialog.showModal();
  if (input !== undefined) $("#dialog-input").select();
  return new Promise((resolve) => {
    let ok = false;
    const accept = () => {
      ok = true;
      dialog.close();
    };
    $("#dialog-ok").onclick = accept;
    $("#dialog-cancel").onclick = () => dialog.close();
    dialog.onkeydown = (e) => {
      if (
        e.key === "Enter" &&
        e.target.id === "dialog-input" &&
        !e.isComposing
      ) {
        e.preventDefault();
        accept();
      }
    };
    dialog.addEventListener(
      "close",
      () => {
        resolve(ok && (input !== undefined ? $("#dialog-input").value : true));
        if (from?.isConnected) from.focus();
      },
      { once: true },
    );
  });
}
const showError = (e) =>
  ask(e?.message || "작업을 끝내지 못했어요. 다시 시도해 주세요.");

/* ---- drawing the screen ---- */
function measure() {
  const s = getComputedStyle(root),
    n = (k) => parseFloat(s[k]) || 0,
    w = root.clientWidth - n("paddingLeft") - n("paddingRight"),
    h = root.clientHeight - n("paddingTop") - n("paddingBottom");
  Object.assign(S.size, { w, h, land: w > h && w >= 560 });
}
app.render = () => {
  measure();
  patch(root, screen());
  if (S.pick && ["browse"].includes(S.route)) pick.hydrate(root);
  stage.paint();
};
let shown = "";
function focusSheet() {
  // Move focus into a sheet when it opens, and back when it closes.
  const now = S.sheet;
  if (now === shown) return;
  if (now) {
    if (!shown) opener = document.activeElement;
    const input = now === "text" && root.querySelector('[data-i="caption"]');
    (input || root.querySelector(".sheet h2"))?.focus({ preventScroll: true });
    if (input) input.setSelectionRange(input.value.length, input.value.length);
  } else if (opener?.isConnected && root.contains(opener))
    opener.focus({ preventScroll: true });
  shown = now;
}
app.open = (sheet) => {
  stage.stop();
  S.editKey = "";
  if (S.coach) app.seenCoach();
  if (sheet !== "adjust") S.sel = null;
  if (sheet === "photos") {
    const start = S.scene * perScene(S.p);
    if (Math.floor(S.photo / perScene(S.p)) !== S.scene) S.photo = start;
  }
  S.sheet = sheet;
  app.render();
  focusSheet();
};
app.shut = () => {
  if (S.busy && MODAL.includes(S.sheet)) {
    if (!aborter) return;
    aborter.abort();
  }
  if (S.sheet === "out") dropOutput();
  if (S.sheet === "src" && S.route !== "edit") S.adding = false;
  S.sheet = "";
  S.editKey = "";
  document.activeElement?.blur?.();
  app.render();
  focusSheet();
};
app.seenCoach = () => {
  S.coach = false;
  store.setSetting("coach-v2", true).catch(() => {});
};
app.go = async (route, { replace = false } = {}) => {
  if (S.route === "edit" && route !== "browse" && route !== "denied")
    await flushSave();
  if (route === "home" || route === "library") await refresh();
  stage.stop();
  Object.assign(S, { route, sheet: "", sel: null, focus: -1, peek: null });
  stage.reset();
  shown = "";
  if (route === "home" && !S.projects.length) prepare(S.sample);
  const hash = "#" + route;
  if (location.hash !== hash)
    history[replace ? "replaceState" : "pushState"]({ route }, "", hash);
  app.render();
  root.querySelector("h1")?.focus({ preventScroll: true });
};
window.addEventListener("popstate", async () => {
  const stay = () => history.pushState({ route: S.route }, "", "#" + S.route);
  if (S.busy) return stay();
  if (S.peek) return ((S.peek = null), stay(), app.render());
  if (S.sheet) return (stay(), app.shut());
  if (S.focus >= 0) return (stay(), stage.closeCard());
  let to = location.hash.slice(1) || "home";
  if ((to === "edit" && !S.p) || (to === "browse" && !S.pick)) to = "home";
  if (
    !["home", "browse", "edit", "library", "settings", "privacy"].includes(to)
  )
    to = "home";
  try {
    await app.go(to, { replace: true });
  } catch (e) {
    stay();
    showError(e);
  }
});

/* ---- saving ---- */
async function refresh() {
  S.projects = (await store.listProjects()).sort(
    (a, b) => b.updatedAt - a.updatedAt,
  );
  S.work = clamp(S.work, 0, Math.max(0, S.projects.length - 1));
  cleanUrls();
}
async function flushSave() {
  clearTimeout(saveTimer);
  if (!S.p || !S.dirty) return;
  const p = clone(S.p),
    assets = pending.filter((a) => assetIds(p).includes(a.id));
  saveChain = saveChain
    .catch(() => {})
    .then(async () => {
      try {
        await preview.prepare(p);
        const c = stage.snapshot(p);
        p.thumbnail = await canvasBlob(c, "image/jpeg", 0.82);
        c.width = c.height = 1;
      } catch {} // A missing picture must never block saving the work itself.
      await store.saveProject(p, assets);
      pending = pending.filter((a) => !assets.includes(a));
      if (S.p?.id === p.id && S.p.updatedAt === p.updatedAt) {
        S.dirty = false;
        S.p.thumbnail = p.thumbnail;
      }
      if (S.saveFailed) {
        S.saveFailed = false;
        app.render();
      }
    });
  try {
    await saveChain;
  } catch {
    S.saveFailed = true;
    app.render();
    throw Error(
      "기기에 저장하지 못했어요. 저장 공간을 확인해 주세요. 편집 내용은 그대로 있어요.",
    );
  }
}
const later = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(
    () => flushSave().catch((e) => app.toast(e.message)),
    600,
  );
};
const touch = () => {
  S.p.updatedAt = Math.max(Date.now(), S.p.updatedAt + 1);
  S.dirty = true;
  later();
};
/** Every change goes through here: applied at once, one undo step per action. */
app.edit = (fn, { key = "", quiet = false } = {}) => {
  if (!key || key !== S.editKey) {
    S.undo.push(clone(S.p));
    if (S.undo.length > 40) S.undo.shift();
    S.redo = [];
  }
  S.editKey = key;
  fn(S.p);
  if (toastUndo) hideToast();
  touch();
  if (quiet) stage.paint();
  else app.render();
};
function travel(from, to) {
  if (!from.length) return;
  to.push(S.p);
  S.p = from.pop();
  S.sel = null;
  S.editKey = "";
  if (S.sheet === "adjust") S.sheet = "";
  const was = S.focus;
  S.focus = Math.min(S.focus, S.p.items.length - 1);
  S.photo = Math.min(S.photo, S.p.items.length - 1);
  S.scene = Math.min(S.scene, timeline(S.p).groups.length - 1);
  if (was >= 0) stage.reset();
  hideToast();
  touch();
  prepare(S.p);
  app.render();
  focusSheet();
}
/* ---- pieces ---- */
function enter(p) {
  stage.stop();
  preview.reset();
  Object.assign(S, {
    p,
    undo: [],
    redo: [],
    editKey: "",
    focus: -1,
    sel: null,
    scene: 0,
    photo: 0,
    saveFailed: false,
    adding: false,
    pick: null,
    stickerPage: 0,
  });
  pick.forget();
  prepare(p);
}
async function start(assets, extra = {}) {
  if (S.dirty) await flushSave();
  // Named after the day most of the photos were taken.
  const days = assets.map((a) => a.date).filter(Boolean),
    count = (d) => days.filter((v) => v === d).length,
    main = days.reduce((a, d) => (count(d) > count(a) ? d : a), days[0]);
  enter(
    createProject(assets, {
      title: main ? pick.dayLabel(main) : "새 스택",
      ...extra,
    }),
  );
  S.dirty = true;
  later();
  S.coach = !(await store.getSetting("coach-v2"));
  // Leaving the picker in history would lead back to an empty screen.
  await app.go("edit", { replace: S.route === "browse" });
}
async function openWork(id) {
  if (S.dirty) await flushSave();
  const p = await store.getProject(id);
  if (!p) throw Error("작업을 찾을 수 없어요.");
  for (const aid of assetIds(p))
    if (!S.assets.has(aid)) {
      const a = await store.getAsset(aid);
      if (a) S.assets.set(a.id, a);
    }
  enter(p);
  S.dirty = false;
  await app.go("edit");
}
/** Uses chosen photos for a new piece, or adds them to the open one. */
async function use(assets) {
  if (!assets.length) return;
  for (const a of assets) if (!S.assets.has(a.id)) S.assets.set(a.id, a);
  pending.push(...assets.filter((a) => a.importedNow));
  for (const a of assets) delete a.importedNow;
  if (!S.adding) return start(assets);
  S.adding = false;
  S.pick = null;
  const room = 24 - S.p.items.length,
    added = createProject(assets.slice(0, room)).items;
  if (S.route !== "edit") await app.go("edit", { replace: true });
  app.edit((p) => p.items.push(...added));
  S.photo = S.p.items.length - added.length;
  S.scene = Math.floor(S.photo / perScene(S.p));
  prepare(S.p);
  app.open("photos");
}
app.removePhoto = (i) => {
  if (S.p.items.length < 2) return app.toast("한 장은 남겨 두어야 해요");
  app.edit((p) => p.items.splice(i, 1), { quiet: true });
  const last = S.p.items.length - 1;
  S.photo = Math.min(S.photo, last);
  S.scene = Math.min(S.scene, timeline(S.p).groups.length - 1);
  if (S.focus >= 0) {
    S.focus = Math.min(S.focus, last);
    S.sel = null;
    stage.reset();
  }
  app.render();
  app.toast("사진을 뺐어요", true);
};
const scope = (p) => (S.focus >= 0 ? [p.items[S.focus]] : p.items);

/* ---- stickers ---- */
function addSticker(extra) {
  if (stage.stickers().length >= 32)
    return app.toast("스티커는 32개까지 붙일 수 있어요");
  const card = S.focus >= 0,
    s = {
      id: crypto.randomUUID(),
      kind: "star",
      art: 2,
      x: card ? 0.78 : 0.5,
      y: card ? 0.7 : 0.5,
      size: extra.kind === "tape" ? 0.34 : card ? 0.24 : 0.2,
      rotation: -0.12,
      color: "#342e29",
      ...extra,
    };
  app.edit((p) => stage.stickers(p).push(s), { quiet: true });
  S.sel = s.id;
  S.sheet = "";
  app.render();
  shown = "";
  root.querySelector(".stage canvas")?.focus({ preventScroll: true });
}
app.dropSticker = () => {
  app.edit(
    (p) => {
      const list = stage.stickers(p),
        i = list.findIndex((s) => s.id === S.sel);
      if (i >= 0) list.splice(i, 1);
    },
    { quiet: true },
  );
  S.sel = null;
  S.sheet = "";
  shown = "";
  app.render();
  app.toast("스티커를 뗐어요", true);
};
async function importSticker(blob) {
  if (!blob) return;
  if (blob.size > 12 * 1024 * 1024)
    throw Error("스티커 이미지는 12MB까지 쓸 수 있어요.");
  const image = await decode(blob, 1200),
    c = document.createElement("canvas");
  c.width = image.width;
  c.height = image.height;
  c.getContext("2d").drawImage(image, 0, 0);
  image.close?.();
  const png = await canvasBlob(c, "image/png"),
    a = {
      id: crypto.randomUUID(),
      kind: "sticker",
      name: "내 스티커",
      blob: png,
      preview: png,
      width: c.width,
      height: c.height,
      date: null,
      importedAt: Date.now(),
    };
  S.assets.set(a.id, a);
  pending.push(a);
  addSticker({ assetId: a.id, size: 0.3 });
  prepare(S.p);
}
async function pasteSticker() {
  if (isNative()) return importSticker(await native.pasteSticker());
  let items;
  try {
    items = await navigator.clipboard.read();
  } catch {
    return app.toast("이미지를 복사한 뒤 붙여넣기 단축키를 눌러 주세요");
  }
  for (const item of items) {
    const type = item.types.find((t) => t.startsWith("image/"));
    if (type) return importSticker(await item.getType(type));
  }
  app.toast("복사한 이미지가 없어요");
}

/* ---- choosing photos ---- */
async function byDate() {
  if (isNative()) {
    S.access = await native.photoAccess();
    if (S.access === "prompt") S.access = await native.requestPhotoAccess();
    if (S.access === "denied") return app.go("denied");
  }
  await pick.openBrowser();
}
const progress = (n) => {
  if (!S.busy) return;
  S.busy.progress = n;
  app.render();
};
async function finishPicking() {
  const { picked, source } = S.pick;
  if (source === "web") return use(picked.map((id) => S.assets.get(id)));
  aborter = new AbortController();
  const { signal } = aborter;
  S.busy = { kind: "import", progress: 0 };
  app.render();
  const done = [];
  let failed = 0,
    reason = "";
  for (const id of picked) {
    if (signal.aborted) break;
    try {
      done.push({ ...(await native.loadPhoto(id)), importedNow: true });
    } catch (e) {
      failed++;
      reason = e.message;
    }
    progress((done.length + failed) / picked.length);
  }
  S.busy = null;
  aborter = null;
  app.render();
  if (signal.aborted) return app.toast("가져오기를 멈췄어요");
  if (
    failed &&
    !(
      done.length &&
      (await ask(`${failed}장을 가져오지 못했어요`, reason, {
        cancel: true,
        confirm: `${done.length}장만 넣기`,
      }))
    )
  )
    return done.length
      ? undefined
      : ask(`${failed}장을 가져오지 못했어요`, reason);
  await use(done);
}
$("#upload").addEventListener("change", async (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  if (!files.length) return;
  aborter = new AbortController();
  const { signal } = aborter;
  S.busy = { kind: "import", progress: 0 };
  S.sheet = "src";
  app.render();
  try {
    const { assets, errors } = await importPhotos(files, { signal, progress });
    if (signal.aborted) throw new DOMException("", "AbortError");
    S.busy = null;
    aborter = null;
    if (errors.length)
      await ask("일부 사진을 가져오지 못했어요", errors.join("\n"));
    for (const a of assets) a.importedNow = true;
    if (assets.length) await use(assets);
    else app.render();
  } catch (err) {
    S.busy = null;
    app.render();
    if (err.name === "AbortError") app.toast("가져오기를 멈췄어요");
    else await showError(err);
  } finally {
    aborter = null;
  }
});
$("#sticker-upload").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  await importSticker(f).catch(showError);
});
document.addEventListener("paste", (e) => {
  if (S.route !== "edit" || S.busy) return;
  const f = [...(e.clipboardData?.items || [])]
    .find((i) => i.type.startsWith("image/"))
    ?.getAsFile();
  if (!f) return;
  e.preventDefault();
  importSticker(f).catch(showError);
});

/* ---- files ---- */
function dropOutput() {
  for (const f of S.out?.files || []) URL.revokeObjectURL(f.url);
  S.out = null;
}
async function make(kind) {
  if (S.busy) return;
  const inside = S.sheet === "out";
  await flushSave();
  stage.stop();
  dropOutput();
  aborter = new AbortController();
  const { signal } = aborter,
    video = kind === "video";
  S.busy = { kind, progress: 0 };
  S.out = { kind, files: [], all: true, scene: S.scene, error: "" };
  S.sel = null;
  if (!inside) S.sheet = "";
  app.render();
  if (inside) stage.loop();
  const p = clone(S.p),
    options = { quality: S.quality, signal, progress };
  try {
    if (video && !(await mp4Config(p, S.quality))) {
      const type = recordingType();
      if (!type)
        throw Error(
          "이 브라우저는 영상 만들기를 지원하지 않아요. 사진으로 저장할 수 있어요.",
        );
      S.busy.note = type.startsWith("video/mp4")
        ? "영상을 재생하면서 만들어요. 끝날 때까지 앱을 열어 두세요."
        : "이 브라우저는 MP4를 만들지 못해 WebM으로 저장해요.";
      app.render();
    }
    const blobs = video
      ? [await exportVideo(p, getAsset, options)]
      : await exportImages(p, getAsset, options);
    if (signal.aborted) throw new DOMException("", "AbortError");
    const day = new Date().toISOString().slice(0, 10);
    S.out.files = blobs.map((blob, i) => ({
      blob,
      url: URL.createObjectURL(blob),
      name: `Stack-${day}${blobs.length > 1 ? `-${i + 1}` : ""}.${blob.type.includes("mp4") ? "mp4" : video ? "webm" : "png"}`,
    }));
    const list = S.out.files.map(
      (f) => new File([f.blob], f.name, { type: f.blob.type }),
    );
    S.out.canShare = isNative() || !!navigator.canShare?.({ files: list });
  } catch (e) {
    if (e.name === "AbortError") {
      S.busy = null;
      if (S.sheet !== "out" || !S.out) {
        dropOutput();
        app.render();
      } else app.shut();
      return app.toast("만들기를 멈췄어요. 작업은 그대로 있어요");
    }
    S.out.error =
      e.message || "저장 공간이 부족할 수 있어요. 작업은 그대로 있어요.";
  } finally {
    S.busy = null;
    aborter = null;
  }
  S.focus = -1;
  stage.reset();
  S.sheet = "out";
  app.render();
  if (S.out.error) stage.loop();
  focusSheet();
}
function download(blob, name) {
  const a = document.createElement("a"),
    u = URL.createObjectURL(blob);
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}
const chosenFiles = () =>
  S.out.all ? S.out.files : [S.out.files[S.out.scene]];
async function saveFiles() {
  for (const f of chosenFiles()) {
    download(f.blob, f.name);
    await new Promise((r) => setTimeout(r, 250));
  }
  app.toast("파일로 저장했어요");
}
async function waiting(note, work) {
  S.busy = { kind: "wait", note };
  S.sheet = "wait";
  app.render();
  try {
    return await work();
  } finally {
    S.busy = null;
    S.sheet = "";
    app.render();
  }
}
$("#restore").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const count = await waiting("백업을 복원하고 있어요", () =>
      restoreBackup(f),
    );
    for (const a of await store.listAssets()) S.assets.set(a.id, a);
    await app.go("library");
    app.toast(`작업 ${count}개를 복원했어요`);
  } catch (err) {
    await showError(err);
  }
});

/* ---- actions ---- */
const actions = {
  start: async () => {
    await store.setSetting("intro-v1", true);
    await app.go("home", { replace: true });
  },
  skip: () => {
    S.introDone = true;
    app.render();
  },
  replay: async () => {
    await app.go("intro");
    prepare(S.sample);
    stage.showIntro();
  },
  go: (v) => app.go(v),
  back: () => (S.focus >= 0 ? stage.closeCard() : app.go("home")),
  whole: () => stage.closeCard(),
  shut: () => app.shut(),
  sheet: (v) => (S.sheet === v ? app.shut() : app.open(v)),
  cancel: () => aborter?.abort(),
  new: () => {
    S.adding = false;
    app.open("src");
  },
  "add-photos": () => {
    S.adding = true;
    app.open("src");
  },
  work: (v) => {
    S.work = Number(v);
    app.render();
  },
  open: openWork,
  menu: (v) => {
    S.menu = v;
    app.open("menu");
  },
  lib: (v) => {
    const pages = Math.ceil(S.projects.length / libraryGrid().per);
    S.libPage = clamp(S.libPage + Number(v), 0, pages - 1);
    app.render();
  },
  rename: async (id) => {
    app.shut();
    const p = await store.getProject(id),
      name = await ask("작업 이름", "", {
        input: p.title,
        cancel: true,
        confirm: "저장",
      });
    if (typeof name !== "string" || !name.trim()) return;
    p.title = name.trim().slice(0, 40);
    p.updatedAt = Date.now();
    await store.saveProject(p);
    if (S.p?.id === id) S.p.title = p.title;
    await refresh();
    app.render();
  },
  delete: async (id) => {
    const p = S.projects.find((q) => q.id === id);
    app.shut();
    if (
      !(await ask(
        `‘${p.title}’ 작업을 삭제할까요?`,
        "꾸민 작업만 지워져요. 사진 원본은 그대로예요.",
        { cancel: true, confirm: "삭제", danger: true },
      ))
    )
      return;
    await store.deleteProject(id);
    const samples = [...S.assets.values()].filter((a) => a.sample);
    S.assets = new Map(
      [...samples, ...pending, ...(await store.listAssets())].map((a) => [
        a.id,
        a,
      ]),
    );
    if (S.p?.id === id) Object.assign(S, { p: null, dirty: false });
    await refresh();
    app.render();
    app.toast("작업을 삭제했어요");
  },
  /* choosing */
  "by-date": byDate,
  system: () => $("#upload").click(),
  sample: () =>
    start(
      [...S.assets.values()].filter((a) => a.sample),
      { sample: true, title: "예시 스택" },
    ).then(() => {
      S.p.items.forEach((item, i) => (item.caption = SAMPLE_NAMES[i]));
      touch();
      app.render();
    }),
  "pick-back": async () => {
    const adding = S.adding;
    S.pick = null;
    pick.forget();
    await app.go(adding ? "edit" : "home", { replace: true });
    if (adding) app.open("photos");
    S.adding = false;
  },
  pick: (id) => pick.toggle(id),
  view: (v) => {
    Object.assign(S.pick, { view: v, page: 0, open: false });
    app.render();
  },
  day: (v) => {
    Object.assign(S.pick, { day: Number(v), page: 0, open: false });
    app.render();
  },
  "day-all": () => pick.toggleDay(),
  page: (v) => pick.turn(Number(v)),
  flip: (v) => {
    S.pick[S.pick.open ? "at" : "day"] = Number(v);
    app.render();
  },
  unfold: () => {
    Object.assign(S.pick, { open: true, at: 0 });
    app.render();
  },
  fold: () => {
    S.pick.open = false;
    app.render();
  },
  month: (v) => pick.toMonth(v),
  "month-step": (v) => pick.stepMonth(Number(v)),
  "tray-pick": (v) => {
    S.pick.tray = S.pick.tray === Number(v) ? -1 : Number(v);
    app.render();
  },
  tray: (v) => pick.moveTray(Number(v)),
  "tray-remove": () => pick.toggle(S.pick.picked[S.pick.tray], false),
  finish: finishPicking,
  manage: async () => {
    await native.managePhotoAccess();
    S.access = await native.photoAccess();
    await pick.reload();
  },
  "open-settings": () => native.openSettings(),
  unpeek: () => {
    S.peek = null;
    app.render();
  },
  /* editing */
  undo: () => travel(S.undo, S.redo),
  redo: () => travel(S.redo, S.undo),
  "retry-save": () => flushSave(),
  play: () => stage.play(),
  "next-scene": () => {
    stage.stop();
    S.scene = (S.scene + 1) % timeline(S.p).groups.length;
    app.render();
  },
  ratio: () =>
    app.edit((p) => {
      const list = Object.keys(RATIOS);
      p.ratio = list[(list.indexOf(p.ratio) + 1) % list.length];
    }),
  card: (v) => {
    const open = S.sheet === "photos" ? "" : S.sheet;
    stage.openCard(Number(v), open);
    if (!open) shown = "";
  },
  photo: (v) => {
    S.photo = Number(v);
    S.scene = Math.floor(S.photo / perScene(S.p));
    app.render();
  },
  move: (v) => {
    const from = S.photo,
      to = from + Number(v);
    if (to < 0 || to >= S.p.items.length) return;
    S.photo = to;
    S.scene = Math.floor(to / perScene(S.p));
    app.edit(
      ({ items }) => ([items[from], items[to]] = [items[to], items[from]]),
    );
  },
  "remove-photo": (v) => app.removePhoto(v ? Number(v) : S.focus),
  motion: (v) => {
    S.scene = 0;
    app.edit((p) => (p.motion = v));
  },
  shuffle: () => app.edit((p) => p.seed++),
  theme: (v) => app.edit((p) => (p.theme = v)),
  "new-look": () => {
    app.edit((p) => (p.look = 2));
    app.toast("새 카드로 바꿨어요", true);
  },
  background: (v) => app.edit((p) => (p.background = v)),
  frame: (v) => app.edit((p) => scope(p).forEach((i) => (i.frame = v === "1"))),
  look: (v) =>
    app.edit((p) =>
      scope(p).forEach((i) => {
        if (isLook2(p) && v === defaultLook(p)) delete i.filter;
        else i.filter = v;
      }),
    ),
  "apply-all": () => {
    const from = S.p.items[S.focus],
      field = S.sheet === "look" ? "filter" : "frame";
    app.edit((p) =>
      p.items.forEach((i) => {
        if (from[field] === undefined) delete i[field];
        else i[field] = from[field];
      }),
    );
    app.toast(`${S.p.items.length}장 모두에 적용했어요`, true);
  },
  font: (v) => app.edit((p) => (p.items[Math.max(0, S.focus)].font = v)),
  "caption-all": () => {
    const from = S.p.items[S.focus],
      text = captionFor(S.p, from),
      font = fontFor(S.p, from);
    app.edit((p) =>
      p.items.forEach((i) => Object.assign(i, { caption: text, font })),
    );
    app.toast(`${S.p.items.length}장에 같은 문구를 넣었어요`, true);
  },
  "sticker-add": (v) => addSticker({ kind: v, color: ART[v].c }),
  "sticker-file": () => $("#sticker-upload").click(),
  "sticker-paste": pasteSticker,
  "sticker-page": () => {
    S.stickerPage++;
    app.render();
  },
  "sticker-remove": () => app.dropSticker(),
  color: (v) => stage.tune((s) => (s.color = v)),
  "no-decoration": () => app.edit((p) => (p.decoration = "none")),
  scale: (v) =>
    S.sel
      ? stage.tune((s) => (s.size *= Number(v)))
      : stage.reframe((c) => (c.zoom = clamp(c.zoom * Number(v), 1, 5))),
  turn: (v) => stage.tune((s) => (s.rotation += Number(v))),
  nudge: (v) => {
    const [x, y] = v.split(",").map(Number);
    if (S.sel) stage.tune((s) => ((s.x += x * 0.03), (s.y += y * 0.03)));
    else stage.reframe((c) => ((c.x += x * 0.05), (c.y += y * 0.05)));
  },
  "crop-reset": () =>
    stage.reframe((c) => Object.assign(c, { zoom: 1, x: 0, y: 0 })),
  /* files */
  make,
  speed: (v) => {
    if (S.p.speed === Number(v)) return;
    app.edit((p) => (p.speed = Number(v)), { quiet: true });
    return make("video");
  },
  quality: () => {
    S.quality = S.quality === "1080" ? "720" : "1080";
    return make(S.out.kind);
  },
  scope: (v) => {
    S.out.all = v === "all";
    app.render();
  },
  download: saveFiles,
  share: async () => {
    try {
      if (!(await shareFiles(chosenFiles()))) await saveFiles();
    } catch (e) {
      // The system reports closing its share sheet as an error; that is fine.
      if (e.name !== "AbortError" && !/cancel/i.test(e.message || "")) throw e;
    }
  },
  backup: async () => {
    const blob = await waiting("작업을 백업하고 있어요", backupAll),
      name = `Stack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    if (isNative()) await actions.shareBackup(blob, name);
    else {
      download(blob, name);
      app.toast("백업 파일을 저장했어요");
    }
  },
  shareBackup: (blob, name) =>
    shareFiles([{ blob, name }]).catch((e) => {
      if (!/cancel/i.test(e.message || "")) throw e;
    }),
  restore: () => $("#restore").click(),
  install: async () => {
    if (!installPrompt)
      return ask(
        "홈 화면에 추가",
        "iPhone Safari에서는 공유 버튼을 누르고 ‘홈 화면에 추가’를 골라 주세요. 다른 브라우저에서는 메뉴의 앱 설치를 쓸 수 있어요.",
      );
    await installPrompt.prompt();
    installPrompt = null;
  },
  retry: () => location.reload(),
};
async function act(e) {
  const b = e.target.closest("[data-a]");
  if (!b || b.disabled) return;
  if (pick.swallow || deckMoved) return;
  const [, name, value] = b.dataset.a.match(/^([^:]+):?([\s\S]*)$/);
  if (S.busy && !["cancel", "shut"].includes(name)) return;
  try {
    await actions[name]?.(value);
  } catch (err) {
    S.busy = null;
    app.render();
    await showError(err);
  }
}
root.addEventListener("click", act);
$("#toast").addEventListener("click", act);

/* ---- typing ---- */
root.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.i === "caption") {
    const text = t.value.slice(0, 40);
    app.edit(
      (p) => {
        if (p.caption) {
          // Older pieces kept one caption for all photos; give each its own first.
          for (const i of p.items) i.caption ||= p.caption;
          p.caption = "";
        }
        p.items[Math.max(0, S.focus)].caption = text;
      },
      { key: "caption" + S.focus, quiet: true },
    );
    for (const [name, list] of [
      ["undo", S.undo],
      ["redo", S.redo],
    ])
      root
        .querySelector(`.head [data-a="${name}"]`)
        ?.toggleAttribute("disabled", !list.length);
  } else if (t.dataset.i === "axis") {
    S.pick.at = Number(t.value);
    app.render();
  }
});
root.addEventListener("change", (e) => {
  if (e.target.dataset.i === "month")
    pick.toMonth(e.target.value)?.catch(showError);
});
root.addEventListener("click", (e) => {
  if (e.target.dataset.i === "month")
    try {
      e.target.showPicker?.();
    } catch {}
});
document.addEventListener("keydown", (e) => {
  if (dialog.open) return;
  const typing = e.target.matches?.("input");
  if (e.key === "Escape") {
    if (S.peek) actions.unpeek();
    else if (S.sheet) app.shut();
    else if (S.sel) {
      S.sel = null;
      app.render();
    } else if (S.route === "edit" && S.focus >= 0) stage.closeCard();
    else return;
    e.preventDefault();
  } else if (
    typing &&
    e.key === "Enter" &&
    !e.isComposing &&
    e.target.dataset.i === "caption"
  )
    app.shut();
  else if (
    (e.metaKey || e.ctrlKey) &&
    e.key.toLowerCase() === "z" &&
    S.route === "edit" &&
    !S.busy
  ) {
    e.preventDefault();
    travel(...(e.shiftKey ? [S.redo, S.undo] : [S.undo, S.redo]));
  } else if (e.target.dataset?.g === "stage" && !S.busy) stage.key(e);
});

/* ---- fingers ---- */
let drag = null,
  deckMoved = false;
root.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  const zone = e.target.closest("[data-g]")?.dataset.g;
  if (zone === "stage") return stage.down(e, e.target);
  if (zone === "pick") pick.down(e);
  drag = zone && {
    zone,
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    t: e.timeStamp,
    el: e.target.closest(".sheet"),
  };
});
window.addEventListener("pointermove", (e) => {
  if (e.target?.dataset?.g === "stage") stage.move(e, e.target);
  if (!drag || drag.id !== e.pointerId) return;
  if (drag.zone === "pick") pick.move(e);
  if (drag.zone === "sheet") {
    drag.el.style.transition = "none";
    drag.el.style.transform = `translateY(${Math.max(0, e.clientY - drag.y)}px)`;
  }
});
const release = (e) => {
  if (e.target?.dataset?.g === "stage") stage.up(e);
  const d = drag;
  if (!d || d.id !== e.pointerId) return;
  drag = null;
  if (d.zone === "pick") return pick.up(e);
  if (d.zone === "sheet") {
    const y = e.clientY - d.y;
    d.el.style.transition = d.el.style.transform = "";
    if (y > 70 || (y > 20 && y / (e.timeStamp - d.t) > 0.5)) app.shut();
    return;
  }
  const dx = e.clientX - d.x;
  if (Math.abs(dx) < 40 || e.type !== "pointerup") return;
  deckMoved = true;
  setTimeout(() => (deckMoved = false), 0);
  const k = dx < 0 ? 1 : -1;
  if (d.zone === "deck" && S.projects[S.work + k]) actions.work(S.work + k);
  if (d.zone === "library") actions.lib(k);
};
window.addEventListener("pointerup", release);
window.addEventListener("pointercancel", release);
root.addEventListener(
  "wheel",
  (e) => e.target.dataset.g === "stage" && !S.busy && stage.wheel(e),
  { passive: false },
);
root.addEventListener(
  "contextmenu",
  (e) => e.target.closest("[data-g]") && e.preventDefault(),
);

/* ---- window ---- */
const vv = window.visualViewport;
function resize() {
  // Raise the caption sheet above an on-screen keyboard.
  const typing = document.activeElement?.dataset?.i === "caption",
    kb =
      typing && vv
        ? Math.max(0, Math.round(innerHeight - vv.height * vv.scale))
        : 0;
  S.size.kb = kb > 80 ? kb : 0;
  document.documentElement.style.setProperty("--kb", S.size.kb + "px");
  if (S.size.kb) window.scrollTo(0, 0);
  app.render();
}
addEventListener("resize", resize);
vv?.addEventListener("resize", resize);
root.addEventListener(
  "focusout",
  (e) => e.target.dataset?.i === "caption" && setTimeout(resize, 50),
);
addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
});
addEventListener("beforeunload", (e) => {
  if (S.dirty || S.busy) {
    e.preventDefault();
    e.returnValue = "";
  }
});
document.addEventListener("visibilitychange", async () => {
  if (document.hidden) {
    if (S.playing) stage.stop();
    if (S.dirty) flushSave().catch(() => {});
  } else if (
    isNative() &&
    ["denied", "browse", "settings"].includes(S.route) &&
    !S.busy
  ) {
    // Access may have been changed in iPhone settings meanwhile.
    const was = S.access;
    S.access = await native.photoAccess().catch(() => was);
    if (S.access === was) return;
    if (S.route === "denied" && S.access !== "denied")
      byDate().catch(showError);
    else if (S.route === "browse" && S.access !== "denied")
      pick.reload().catch(showError);
    else app.render();
  }
});

async function initialize() {
  try {
    await store.openStore();
    const samples = await sampleAssets();
    for (const a of samples) S.assets.set(a.id, a);
    S.sample = createProject(samples, { sample: true });
    S.sample.items.forEach((item, i) => (item.caption = samples[i].name));
    for (const a of await store.listAssets()) S.assets.set(a.id, a);
    if (!(await store.getSetting("prototype-imported"))) {
      const old = await migrateLegacy(await store.readLegacy());
      if (old?.projects.length) {
        await store.restoreProjects(old.projects, old.assets);
        for (const a of old.assets) S.assets.set(a.id, a);
      }
      await store.setSetting("prototype-imported", true);
    }
    await refresh();
    if (isNative()) S.access = await native.photoAccess().catch(() => "");
    const hash = location.hash.slice(1),
      seen = await store.getSetting("intro-v1");
    S.route = !seen
      ? "intro"
      : ["library", "settings", "privacy"].includes(hash)
        ? hash
        : "home";
    history.replaceState({ route: S.route }, "", "#" + S.route);
    app.render();
    if (S.route === "intro" || !S.projects.length) await prepare(S.sample);
    if (S.route === "intro") stage.showIntro();
    if (
      "serviceWorker" in navigator &&
      !isNative() &&
      !globalThis.STACK_PORTABLE
    )
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    navigator.storage?.persist?.().catch(() => {});
  } catch (e) {
    root.innerHTML = `<div class="view"><section class="page"><div class="message"><h2>앱을 시작하지 못했어요</h2><p>${esc(e.message)}<br>저장 공간과 브라우저 설정을 확인해 주세요.</p></div><button type="button" class="pri" data-a="retry">다시 시도</button></section></div>`;
  }
}
initialize();
