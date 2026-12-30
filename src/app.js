import { S, app, MODAL } from "./state.js";
import {
  BACKGROUNDS,
  assetIds,
  createProject,
  clamp,
  clone,
  defaultLook,
  captionFor,
  fontFor,
  isLook2,
  hasLine,
  isCut,
  isFull,
  FOURS,
  light,
  STYLES,
  perScene,
  timeline,
} from "./core.js";
import * as store from "./storage.js";
import {
  importPhotos,
  sampleAssets,
  storyAssets,
  SAMPLE_CROP,
  migrateLegacy,
  canvasBlob,
  decode,
} from "./media.js";
import { createPreview } from "./render.js";
import {
  exportImages,
  exportVideo,
  mp4Config,
  recordingType,
} from "./video.js";
import { backupAll, restoreBackup } from "./backup.js";
import { shareFiles, isNative, buzz } from "./platform.js";
import { ART } from "./stickers.js";
import { TEMPLATES, TALES, dress, fromTemplate } from "./templates.js";
import * as native from "./nativeAssets.js";
import * as stage from "./stage.js";
import * as pick from "./picker.js";
import * as guide from "./guide.js";
import { calm, Speed } from "./motion.js";
import { patch } from "./patch.js";
import { screen, esc, today, MAIL, STYLE_TABS } from "./screens.js";

const $ = (s) => document.querySelector(s),
  root = $("#app"),
  dialog = $("#dialog");
let pending = [], // imported but not yet stored with a project
  saveTimer,
  saveChain = Promise.resolve(),
  aborter = null,
  installPrompt = null,
  opener = null,
  helpFrom = "home", // where the guide was opened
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
const getAsset = async (id) =>
  S.assets.get(id) || pick.stand(id) || store.getAsset(id);
const preview = createPreview(getAsset, () => stage.fresh());
stage.setPreview(preview);
const prepare = (p) => preview.prepare(p).catch((e) => app.toast(e.message));
const demos = () => {
  TEMPLATES.forEach((t) => prepare(stage.demo(t.id)));
  TALES.forEach((id) => prepare(stage.drawn(id)));
};
app.refresh = () => stage.refresh();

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
  ask(e?.message || "문제가 생겼어요. 다시 시도해 주세요.");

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
  if (S.route === "browse" && S.pick) {
    pick.arrange();
    pick.hydrate(root);
  }
  guide.place();
  stage.paint();
};
/* Screens and sheets that leave are moved to a layer of their own and fade out
   there, so the next one can be used at once. */
const ghosts = $("#ghosts");
function leave(el, frames, duration = 240) {
  if (!el || calm()) return;
  const style = el.style.transform;
  for (const n of [el, ...el.querySelectorAll("*")]) {
    for (const name of [
      "data-a",
      "data-g",
      "data-t",
      "data-i",
      "data-key",
      "id",
    ])
      n.removeAttribute(name);
  }
  ghosts.append(el);
  if (style) frames[0].transform = style;
  const a = el.animate(frames, {
    duration,
    easing: "cubic-bezier(.4,0,.6,1)",
    fill: "forwards",
  });
  a.onfinish = a.oncancel = () => el.remove();
}
const DEPTH = {
  intro: 0,
  home: 1,
  library: 1,
  settings: 1,
  browse: 2,
  privacy: 3,
  help: 3,
  edit: 3,
};
const SPRING = "cubic-bezier(.2,.9,.25,1)";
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
  S.tones = false;
  if (!["adjust", "words"].includes(sheet)) S.sel = null;
  if (sheet === "photos") {
    const start = S.scene * perScene(S.p);
    if (Math.floor(S.photo / perScene(S.p)) !== S.scene) S.photo = start;
  }
  S.sheet = sheet;
  app.render();
  focusSheet();
};
app.shut = (speed = 0) => {
  if (S.busy && MODAL.includes(S.sheet)) {
    if (!aborter) return;
    aborter.abort();
  }
  const sheet = root.querySelector(".sheet"),
    dim = root.querySelector(".dim"),
    words = root.querySelector('[data-i="words"]');
  leave(dim, [{ opacity: 1 }, { opacity: 0 }], 200);
  leave(
    sheet,
    [{ transform: "none" }, { transform: "translateY(102%)" }],
    speed > 900 ? 160 : 240,
  );
  if (S.sheet === "out") dropOutput();
  S.sheet = "";
  S.editKey = "";
  if (words && !words.value.trim() && stage.selected())
    return app.dropSticker();
  document.activeElement?.blur?.();
  app.render();
  focusSheet();
};
app.go = async (route, { replace = false } = {}) => {
  if (S.route === "edit" && route !== "browse") await flushSave();
  if (route === "home" || route === "library") await refresh();
  stage.stop();
  const from = S.route,
    way = Math.sign((DEPTH[route] || 0) - (DEPTH[from] || 0)),
    picture = picturePlace(from, route),
    old = root.querySelector(".view");
  Object.assign(S, {
    route,
    sheet: "",
    sel: null,
    focus: -1,
    peek: null,
    tour: null,
    tones: false,
  });
  stage.reset();
  shown = "";
  if (route !== "edit") demos();
  if (from !== route)
    leave(
      old,
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: `translateX(${way * -28}px)` },
      ],
      200,
    );
  const hash = "#" + route;
  if (location.hash !== hash)
    history[replace ? "replaceState" : "pushState"]({ route }, "", hash);
  app.render();
  if (route === "home") stage.present();
  if (from !== route && !calm())
    root.querySelector(".view").animate(
      [
        {
          opacity: 0,
          transform: picture ? "none" : `translateX(${way * 44}px)`,
        },
        { opacity: 1, transform: "none" },
      ],
      { duration: picture ? 260 : 420, easing: SPRING },
    );
  if (picture) land(route, picture);
  root.querySelector("h1")?.focus({ preventScroll: true });
  const tour = { home: "home", browse: "pick", edit: "edit" }[route];
  if (tour === "pick") return;
  if (tour) setTimeout(() => S.route === route && guide.begin(tour), 700);
};
/** The picture both screens share travels from one to the other. */
function picturePlace(from, to) {
  const el =
    from === "home" && to === "browse"
      ? root.querySelector(`.tpl[data-n="${S.tpl}"] canvas`)
      : to === "edit" && from === "browse"
        ? root.querySelector('canvas[data-t="draft"]')
        : to === "edit" && opening
          ? opening
          : null;
  if (!el?.isConnected) return null;
  const r = el.getBoundingClientRect();
  if (from !== "browse") return r;
  const { box } = pick.spots(r.width, r.height);
  return (
    box && {
      left: r.left + box.x,
      top: r.top + box.y,
      width: box.w,
      height: box.h,
    }
  );
}
let opening = null; // the thumbnail a piece is opened from
function land(route, r) {
  if (route === "edit") return stage.arrive(r);
  const el = root.querySelector(".draft"),
    b = el.getBoundingClientRect(),
    k = r.height / b.height;
  el.animate(
    [
      {
        transform: `translate(${r.left + r.width / 2 - b.left - b.width / 2}px,${r.top + r.height / 2 - b.top - b.height / 2}px) scale(${k})`,
      },
      { transform: "none" },
    ],
    { duration: 520, easing: "cubic-bezier(.2,1,.3,1)" },
  );
}
window.addEventListener("popstate", async () => {
  const stay = () => history.pushState({ route: S.route }, "", "#" + S.route);
  if (S.busy) return stay();
  if (S.tour) return (stay(), guide.skip());
  if (S.peek) return (stay(), pick.unpeek());
  if (S.sheet) return (stay(), app.shut());
  if (S.focus >= 0) return (stay(), stage.closeCard());
  let to = location.hash.slice(1) || "home";
  if ((to === "edit" && !S.p) || (to === "browse" && !S.pick)) to = "home";
  if (to === "help" || !Object.keys(DEPTH).includes(to)) to = "home";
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
      "기기에 저장하지 못했어요. 저장 공간을 확인해 주세요. 편집 중인 내용은 남아 있어요.",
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
  preview.reset(assetIds(p));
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
    draft: null,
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
  const own = !assets.every((a) => a.sample);
  const p = {
    ...clone(S.draft || fromTemplate("scatter")),
    id: crypto.randomUUID(),
    items: createProject(assets).items,
    title: main ? pick.dayLabel(main) : own ? "새 스택" : "예시 스택",
    // Four photos start as paper and photos only; a line is the person's own.
    line: "",
    ...(own ? {} : { sample: true }),
    ...(own || (S.draft && isFull(S.draft)) ? {} : { font: "caveat" }),
    createdAt: Date.now(),
    updatedAt: Date.now(),
    ...extra,
  };
  assets.forEach((a, i) => {
    if (a.sample)
      Object.assign(p.items[i], { caption: a.name, crop: { ...SAMPLE_CROP } });
  });
  enter(p);
  S.dirty = true;
  later();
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
  const room = (S.p.max || 24) - S.p.items.length,
    added = createProject(assets.slice(0, room)).items;
  if (S.route !== "edit") await app.go("edit", { replace: true });
  S.scene = Math.floor(S.p.items.length / perScene(S.p));
  app.edit((p) => p.items.push(...added));
  S.photo = S.p.items.length - added.length;
  prepare(S.p);
}
app.removePhoto = (i) => {
  if (S.p.items.length < 2) return app.toast("사진이 한 장은 있어야 해요");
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
  app.toast("사진을 삭제했어요", true);
};
const scope = (p) => (S.focus >= 0 ? [p.items[S.focus]] : p.items);

/* ---- colours ---- */
function setTint(v) {
  app.edit(
    (p) => {
      if (S.focus >= 0 && !isCut(p)) {
        if (v) p.items[S.focus].tint = v;
        else delete p.items[S.focus].tint;
      } else {
        // A colour for all cards replaces the ones chosen card by card.
        for (const i of p.items) delete i.tint;
        if (v) p.tint = v;
        else delete p.tint;
      }
    },
    { key: "tint" + S.focus },
  );
}
let toneTimer = 0;
function showTones() {
  S.tones = true;
  clearTimeout(toneTimer);
  toneTimer = setTimeout(() => {
    if (!S.tones) return;
    S.tones = false;
    if (S.route === "edit") app.render();
  }, 3600);
  app.render();
}
/** A colour cannot be seen behind a photo, so choosing one takes it away. */
const setGround = (v, opts) =>
  app.edit((p) => {
    p.background = v;
    if (["photo", "none"].includes(p.pattern)) p.pattern = "sun";
  }, opts);
/** A tap on the background moves on to the next colour. */
app.nextColor = () => {
  // With a photo or nothing behind, a tap must not throw that choice away.
  if (isLook2(S.p) && ["photo", "none"].includes(S.p.pattern))
    return app.open("bg");
  const list = Object.keys(BACKGROUNDS).slice(1),
    at = list.indexOf(S.p.background),
    next = list[(at + 1) % list.length];
  setGround(next, { key: "tone" });
  if (S.sheet) app.render();
  else showTones();
};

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
  if (s.kind === "text") delete s.art;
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
  app.toast("스티커를 삭제했어요", true);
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
function addWords() {
  const card = S.focus >= 0;
  addSticker({
    kind: "text",
    text: "Good day",
    font: S.lastFont || "tail",
    style: "plain",
    color:
      card ||
      S.p.pattern === "none" ||
      light(S.p.background || STYLES[S.p.theme]?.bg || "#eeeeee") > 0.55
        ? "#231d1a"
        : "#fffdf8",
    size: card ? 0.13 : 0.1,
    x: 0.5,
    y: card ? 0.2 : 0.3,
    rotation: -0.05,
  });
  if (S.sel) app.open("words");
}
async function pasteSticker() {
  if (isNative()) return importSticker(await native.pasteSticker());
  let items;
  try {
    items = await navigator.clipboard.read();
  } catch {
    return app.toast("이미지를 복사한 다음 붙여넣어 주세요");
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
  }
  await pick.reload();
  guide.begin("pick");
}
/** Opens the picker for a new piece or, with `adding`, for the open one. */
async function choose(adding) {
  S.adding = adding;
  if (!adding) {
    S.draft = fromTemplate(TEMPLATES[S.tpl].id);
    S.p = S.dirty ? S.p : null;
  }
  // Reading the state never asks; the person may have changed it meanwhile.
  if (isNative()) S.access = await native.photoAccess().catch(() => S.access);
  await pick.openBrowser();
  if (S.pick?.days.length) setTimeout(() => S.pick && guide.begin("pick"), 700);
}
const progress = (n) => {
  if (!S.busy) return;
  S.busy.progress = n;
  app.render();
};
async function finishPicking() {
  const { picked, source } = S.pick;
  if (source === "web" || picked.every((id) => S.assets.has(id)))
    return use(picked.map((id) => S.assets.get(id)));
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
      done.push(
        S.assets.get(id) || {
          ...(await native.loadPhoto(id)),
          importedNow: true,
        },
      );
    } catch (e) {
      failed++;
      reason = e.message;
    }
    progress((done.length + failed) / picked.length);
  }
  S.busy = null;
  aborter = null;
  app.render();
  if (signal.aborted) return app.toast("가져오기를 취소했어요");
  if (
    failed &&
    !(
      done.length &&
      (await ask(`${failed}장을 가져오지 못했어요`, reason, {
        cancel: true,
        confirm: `${done.length}장만 추가`,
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
  app.render();
  try {
    const { assets, errors } = await importPhotos(files, { signal, progress });
    if (signal.aborted) throw new DOMException("", "AbortError");
    S.busy = null;
    aborter = null;
    if (errors.length)
      await ask("일부 사진을 가져오지 못했어요", errors.join("\n"));
    for (const a of assets) a.importedNow = true;
    if (assets.length && S.pick) {
      for (const a of assets) S.assets.set(a.id, a);
      await pick.welcome(assets);
      setTimeout(() => S.pick && guide.begin("pick"), 1400);
    } else app.render();
  } catch (err) {
    S.busy = null;
    app.render();
    if (err.name === "AbortError") app.toast("가져오기를 취소했어요");
    else await showError(err);
  } finally {
    aborter = null;
  }
});
/** A photo only for the page behind the prints. */
async function importBack(file) {
  if (!file) return;
  app.toast("사진을 불러오는 중이에요");
  const id = S.p?.id,
    { assets, errors } = await importPhotos([file]);
  if (errors.length) throw Error(errors[0]);
  if (S.p?.id !== id) return;
  const [a] = assets;
  S.assets.set(a.id, a);
  pending.push(a);
  app.edit((p) => {
    p.back = a.id;
    p.pattern = "photo";
    p.clear = true;
  });
  prepare(S.p);
  app.toast("배경을 바꿨어요", true);
}
$("#back-upload").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  await importBack(f).catch(showError);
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
/* The finished video takes over from the preview where that one is, so it does
   not seem to start twice. Playing, not merely loaded: only then is there a
   picture to show. */
root.addEventListener(
  "playing",
  (e) => {
    const v = e.target,
      out = S.out;
    if (!out || out.playing || out.joining || !v.closest(".out-view")) return;
    const show = () => {
        if (S.out !== out || out.playing) return;
        out.playing = true;
        app.render();
      },
      at = stage.loopAt();
    out.joining = true;
    if (!Number.isFinite(at) || !Number.isFinite(v.duration)) return show();
    v.addEventListener("seeked", show, { once: true });
    setTimeout(show, 900);
    v.currentTime = (at + 0.1) % v.duration;
  },
  true,
);
let again = "";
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
  S.focus = -1;
  if (!inside) stage.reset();
  S.sheet = "out";
  app.render();
  stage.loop();
  if (!inside) focusSheet();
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
        ? "저장하는 동안 앱을 닫지 말아 주세요"
        : "이 브라우저에서 만든 영상은 일부 앱에서 열리지 않을 수 있어요";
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
      aborter = null;
      if (again && S.sheet === "out") {
        const next = again;
        again = "";
        return make(next);
      }
      again = "";
      if (S.sheet !== "out" || !S.out) {
        dropOutput();
        app.render();
      } else app.shut();
      return app.toast("저장을 취소했어요");
    }
    S.out.error =
      e.message || "저장 공간이 부족할 수 있어요. 편집한 내용은 남아 있어요.";
  } finally {
    S.busy = null;
    aborter = null;
  }
  app.render();
  if (S.out.error) stage.loop();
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
  app.toast("저장했어요");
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
    const count = await waiting("복원하는 중이에요", () => restoreBackup(f));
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
    await store.setSetting("intro-v2", true);
    await app.go("home", { replace: true });
  },
  enter: () => app.go("home", { replace: true }),
  skip: () => {
    S.introDone = true;
    app.render();
  },
  story: (v) => stage.turnStory(Number(v)),
  go: (v) => app.go(v),
  back: () => (S.focus >= 0 ? stage.closeCard() : app.go("home")),
  shape: (v) => {
    S.shape = v;
    app.render();
  },
  use: (v) => {
    S.tpl = Number(v);
    return choose(false);
  },
  "tour-next": () => guide.next(),
  "tour-skip": () => guide.skip(),
  help: async () => {
    helpFrom = S.route;
    S.lesson = 0;
    await app.go("help");
    stage.showLesson();
  },
  lesson: (v) => {
    S.lesson += Number(v);
    stage.showLesson();
    root.querySelector(".lesson-text h2")?.focus({ preventScroll: true });
  },
  "lesson-again": () => stage.showLesson(),
  "help-close": () => app.go(helpFrom),
  "help-start": () => app.go("home"),
  whole: () => stage.closeCard(),
  shut: () => app.shut(),
  sheet: (v) => (S.sheet === v ? app.shut() : app.open(v)),
  open: (id, el) => {
    opening = el?.querySelector("img");
    return openWork(id).finally(() => (opening = null));
  },
  cancel: () => aborter?.abort(),
  "add-photos": () => choose(true),
  "more-room": () => {
    app.edit((p) => (p.max = 24));
    app.toast("이제 24장까지 넣을 수 있어요", true);
  },
  menu: (v) => {
    S.menu = v;
    app.open("menu");
  },
  rename: async (id) => {
    app.shut();
    const p = await store.getProject(id),
      name = await ask("이름 바꾸기", "", {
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
      !(await ask(`‘${p.title}’ 삭제할까요?`, "원본 사진은 지워지지 않아요.", {
        cancel: true,
        confirm: "삭제",
        danger: true,
      }))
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
    app.toast("삭제했어요");
  },
  /* choosing */
  "by-date": byDate,
  system: () => {
    if (S.sheet) app.shut();
    $("#upload").click();
  },
  albums: () => {
    app.open("albums");
    return pick.readAlbums();
  },
  album: (id) => {
    app.shut();
    return pick.toAlbum(id);
  },
  sample: () => {
    pick.samples();
    setTimeout(() => S.pick && guide.begin("pick"), 1800);
  },
  "pick-back": async () => {
    const adding = S.adding;
    S.adding = false;
    await app.go(adding ? "edit" : "home", { replace: true });
    S.pick = S.draft = null;
    pick.forget();
  },
  pick: (id) => pick.toggle(id),
  drop: (id) => pick.toggle(id, false),
  view: (v) => {
    Object.assign(S.pick, { view: v, open: false, at: 0 });
    pick.unfold(false);
  },
  "day-all": (v) => pick.toggleDay(Number(v)),
  flip: (v) => pick.go(Number(v)),
  unfold: () => pick.unfold(),
  fold: () => pick.unfold(false),
  month: (v) => pick.toMonth(v),
  "month-step": (v) => pick.stepMonth(Number(v)),
  "day-step": (v) => pick.stepDay(Number(v)),
  finish: finishPicking,
  manage: async () => {
    await native.managePhotoAccess();
    S.access = await native.photoAccess();
    await pick.reload();
  },
  mail: () => (location.href = `mailto:${MAIL}?subject=Stack%20문의`),
  "open-settings": () => native.openSettings(),
  unpeek: () => pick.unpeek(),
  "peek-pick": async () => {
    const { id } = S.peek;
    await pick.unpeek();
    pick.toggle(id);
  },
  /* editing */
  undo: () => travel(S.undo, S.redo),
  redo: () => travel(S.redo, S.undo),
  "retry-save": () => flushSave(),
  "next-scene": () => {
    stage.stop();
    S.scene = (S.scene + 1) % timeline(S.p).groups.length;
    app.render();
  },
  kit: (v) => {
    Object.assign(S, { kit: v, tinting: false, tones: false });
    app.render();
    // The choice in use may be further along the row.
    root
      .querySelector('.kit-row [aria-pressed="true"]')
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  },
  tints: () => {
    S.tinting = !S.tinting;
    app.render();
  },
  paint: (v) => setGround(v),
  "no-ground": () => actions.ground("none"),
  "own-ground": () => {
    actions.ground("photo");
    app.open("bg");
  },
  stick: (v) => actions["sticker-add"](v),
  "own-sticker": () => {
    S.shelf = "mine";
    app.open("sticker");
  },
  style: () => (STYLE_TABS[S.sheet] ? app.shut() : app.open(S.style)),
  tab: (v) => {
    if (S.sheet === v) return;
    S.style = v;
    app.open(v);
  },
  ratio: (v) => S.p.ratio !== v && app.edit((p) => (p.ratio = v)),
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
    app.edit((p) => {
      if (p.motion === "booth" && p.theme === "check" && FOURS[v])
        dress(p, v === "step" ? "cut" : "classic");
      // The large page is photo paper; the others fill the screen.
      if (v === "full" && p.ratio === "9:16") p.ratio = "2:3";
      else if (isFull(p) && !FOURS[v] && p.ratio === "2:3") p.ratio = "9:16";
      p.motion = v;
    });
  },
  tilt: (v) => app.edit((p) => (p.tilt = [0.25, 1, 2][v])),
  pattern: (v) => app.edit((p) => (p.pattern = v)),
  tone: (v) => {
    setGround(v, { key: "tone" });
    showTones();
  },
  tint: (v) => setTint(v),
  words: () =>
    stage.selected()?.kind === "text" ? app.open("words") : addWords(),
  "words-font": (v) => {
    S.lastFont = v;
    stage.tune((s) => (s.font = v));
    prepare(S.p);
  },
  "words-style": (v) => stage.tune((s) => (s.style = v)),
  shelf: (v) => {
    S.shelf = v;
    app.render();
    root.querySelector(".shelf")?.scrollTo(0, 0);
  },
  shuffle: () => app.edit((p) => p.seed++),
  theme: (v) =>
    app.edit((p) => {
      if (hasLine(p)) return dress(p, v);
      p.theme = v;
      if (!isLook2(p)) return;
      // The paper is taken as it is pictured: in its own colour, around photos.
      delete p.tint;
      if (p.items.every((i) => !i.frame))
        p.items.forEach((i) => (i.frame = true));
    }),
  "new-look": () => {
    app.edit((p) => (p.look = 2));
    app.toast("새 디자인으로 바꿨어요", true);
  },
  background: (v) => setGround(v),
  /** Nothing, colour and pattern, or a photo behind the prints. */
  ground: (v) => {
    const was = S.p.pattern;
    if (was && !["photo", "none"].includes(was)) S.wasPattern = was;
    app.edit((p) => (p.pattern = v === "color" ? S.wasPattern || "sun" : v));
    prepare(S.p);
  },
  behind: (v) => {
    app.edit((p) => {
      p.pattern = "photo";
      p.back = v;
    });
    prepare(S.p);
  },
  "back-file": () => $("#back-upload").click(),
  clear: (v) => {
    app.edit((p) => (p.clear = v === "1"));
    prepare(S.p);
  },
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
      fields = S.sheet === "look" ? ["filter"] : ["frame", "tint"];
    app.edit((p) =>
      p.items.forEach((i) => {
        for (const field of fields)
          if (from[field] === undefined) delete i[field];
          else i[field] = from[field];
      }),
    );
    app.toast(`${S.p.items.length}장에 모두 적용했어요`, true);
  },
  font: (v) => {
    app.edit((p) => {
      if (hasLine(p)) p.font = v;
      else p.items[Math.max(0, S.focus)].font = v;
    });
    prepare(S.p);
  },
  "caption-all": () => {
    const from = S.p.items[S.focus],
      text = captionFor(S.p, from),
      font = fontFor(S.p, from);
    app.edit((p) =>
      p.items.forEach((i) => Object.assign(i, { caption: text, font })),
    );
    app.toast(`${S.p.items.length}장에 같은 문구를 넣었어요`, true);
  },
  "sticker-add": (v) => addSticker({ kind: v, color: ART[v]?.c || "#342e29" }),
  "sticker-file": () => $("#sticker-upload").click(),
  "sticker-paste": pasteSticker,
  "sticker-remove": () => app.dropSticker(),
  color: (v) => stage.tune((s) => (s.color = v), { key: "ink" + S.sel }),
  "no-decoration": () => app.edit((p) => (p.decoration = "none")),
  scale: (v) => stage.tune((s) => (s.size *= Number(v))),
  turn: (v) => stage.tune((s) => (s.rotation += Number(v))),
  "crop-reset": () =>
    stage.reframe((c) => Object.assign(c, { zoom: 1, x: 0, y: 0 })),
  /* files */
  make,
  speed: (v) => {
    if (S.p.speed === Number(v)) return;
    app.edit((p) => (p.speed = Number(v)), { quiet: true });
    return make("video");
  },
  kind: async (v) => {
    if (S.out?.kind === v) return;
    if (S.busy) {
      // Changing one's mind stops the first file and starts the other.
      again = v;
      return aborter?.abort();
    }
    return make(v);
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
    const blob = await waiting("백업하는 중이에요", () =>
        backupAll((id) => S.assets.get(id)),
      ),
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
  if (pick.swallow || pulled) return;
  const [, name, value] = b.dataset.a.match(/^([^:]+):?([\s\S]*)$/);
  if (S.busy && !["cancel", "shut", "kind"].includes(name)) return;
  try {
    await actions[name]?.(value, b);
  } catch (err) {
    S.busy = null;
    app.render();
    await showError(err);
  }
}
root.addEventListener("click", act);
// A new touch is never the leftover click of the last gesture.
root.addEventListener(
  "pointerdown",
  () => {
    pick.listen();
  },
  true,
);
$("#toast").addEventListener("click", act);

/* ---- typing ---- */
root.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.i === "caption") {
    const text = t.value.slice(0, 40);
    app.edit(
      (p) => {
        if (hasLine(p)) return void (p.line = text);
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
  } else if (t.dataset.i === "words") {
    const text = t.value.slice(0, 60);
    if (text.trim())
      stage.tune((s) => (s.text = text), { key: "words" + S.sel, quiet: true });
  } else if (t.dataset.i === "ink") actions.color(t.value);
  else if (t.dataset.i === "tint") setTint(t.value);
  else if (t.dataset.i === "ground") setGround(t.value, { key: "ground" });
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
    if (S.tour) guide.skip();
    else if (S.peek) actions.unpeek();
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
    ["caption", "words"].includes(e.target.dataset.i)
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
  else if (e.target.dataset?.g === "scrub") pick.scrubKey(e);
  else if (
    ["ArrowLeft", "ArrowRight"].includes(e.key) &&
    !typing &&
    !S.sheet &&
    !S.tour
  ) {
    const k = e.key === "ArrowLeft" ? -1 : 1;
    if (S.route === "browse" && pick.day())
      S.pick.view === "flip" ? pick.go(pick.deck.at + k) : pick.stepDay(k);
  }
});

/* ---- fingers ---- */
let drag = null,
  pulled = false; // the click after a sheet was dragged
root.addEventListener("pointerdown", (e) => {
  if (e.button) return;
  const el = e.target.closest("[data-g]"),
    zone = el?.dataset.g;
  if (zone === "stage") return stage.down(e, e.target);
  if (!zone || (drag && drag.id !== e.pointerId)) return;
  drag = { zone, el, id: e.pointerId, y: e.clientY, speed: new Speed() };
  if (zone === "pick") pick.down(e);
  if (zone === "scrub") pick.scrub(e, el);
  if (zone === "sheet") drag.sheet = el.closest(".sheet");
});
window.addEventListener("pointermove", (e) => {
  if (e.target?.dataset?.g === "stage") stage.moveTo(e, e.target);
  if (!drag || drag.id !== e.pointerId) return;
  if (drag.zone === "pick") pick.move(e);
  if (drag.zone === "scrub") pick.scrub(e, drag.el);
  if (drag.zone === "sheet") {
    const y = e.clientY - drag.y;
    drag.speed.add(e.clientX, e.clientY, e.timeStamp);
    if (Math.abs(y) > 6) drag.on = true;
    if (!drag.on) return;
    drag.sheet.style.transition = "none";
    // Pulling up gives a little, pulling down follows the finger.
    drag.sheet.style.transform = `translateY(${y > 0 ? y : y * 0.12}px)`;
  }
});
const release = (e) => {
  if (e.target?.dataset?.g === "stage") stage.up(e);
  const d = drag;
  if (!d || d.id !== e.pointerId) return;
  drag = null;
  if (d.zone === "pick") pick.up(e);
  if (d.zone === "scrub") pick.scrubbed();
  if (d.zone !== "sheet" || !d.on) return;
  pulled = true;
  setTimeout(() => (pulled = false), 80);
  const y = e.clientY - d.y,
    v = d.speed.get()[1];
  if (
    e.type === "pointerup" &&
    (y > d.sheet.offsetHeight * 0.32 || (y > 12 && v > 480))
  )
    return app.shut(v);
  d.sheet.style.transition = "";
  d.sheet.style.transform = "";
};
window.addEventListener("pointerup", release);
window.addEventListener("pointercancel", release);
root.addEventListener(
  "scroll",
  (e) => e.target.classList?.contains("roll") && pick.rolled(e.target),
  { capture: true, passive: true },
);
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
  const typing = ["caption", "words"].includes(
      document.activeElement?.dataset?.i,
    ),
    kb =
      typing && vv
        ? Math.max(0, Math.round(innerHeight - vv.height * vv.scale))
        : 0;
  if (kb > 80) lastKb = kb;
  raise(kb > 80 ? kb : 0);
  follow();
  app.render();
}
let lastKb = 0,
  settle = 0;
function raise(kb) {
  S.size.kb = kb;
  document.documentElement.classList.toggle("typing", !!kb);
  document.documentElement.style.setProperty("--kb", kb + "px");
}
/** iOS also slides the page up to show the field being typed in. The sheet
    already sits above the keyboard, so undo that, or stay inside what is left
    in view when iOS insists. */
function follow() {
  if (!vv || vv.scale > 1.01) return;
  if (window.scrollY || vv.offsetTop > 0.5) window.scrollTo(0, 0);
  const slid = S.size.kb ? Math.max(0, Math.round(vv.offsetTop)) : 0;
  document.documentElement.style.setProperty(
    "--slid",
    Math.min(slid, S.size.kb) + "px",
  );
}
addEventListener("resize", resize);
addEventListener("scroll", follow);
vv?.addEventListener("resize", resize);
vv?.addEventListener("scroll", follow);
root.addEventListener("focusin", (e) => {
  if (!isNative() || !["caption", "words"].includes(e.target.dataset?.i))
    return;
  // Make room before the keyboard arrives, so iOS has no reason to slide the
  // page. The true height follows; without a keyboard the sheet comes back.
  if (!S.size.kb) {
    raise(lastKb || Math.round(innerHeight * (S.size.land ? 0.5 : 0.42)));
    app.render();
  }
  clearTimeout(settle);
  settle = setTimeout(resize, 900);
});
root.addEventListener(
  "focusout",
  (e) =>
    ["caption", "words"].includes(e.target.dataset?.i) &&
    setTimeout(resize, 50),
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
    if (S.dirty) flushSave().catch(() => {});
    return;
  }
  // Left open overnight, home still shows the right day.
  const day = document.querySelector("[data-today]");
  if (day) day.textContent = today();
  if (isNative() && ["browse", "settings"].includes(S.route) && !S.busy) {
    // Access may have been changed in iPhone settings meanwhile.
    const was = S.access;
    S.access = await native.photoAccess().catch(() => was);
    if (S.access === was) return;
    if (S.route === "browse") pick.reload().catch(showError);
    else app.render();
  }
});

async function initialize() {
  try {
    await store.openStore();
    const [samples, drawings] = await Promise.all([
      sampleAssets(),
      storyAssets(),
    ]);
    for (const a of [...samples, ...drawings]) S.assets.set(a.id, a);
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
      seen = await store.getSetting("intro-v2");
    S.route = !seen
      ? "intro"
      : ["library", "settings", "privacy"].includes(hash)
        ? hash
        : "home";
    // Later launches open on the story's first scene, then go to the templates.
    S.opener = S.route === "home" && !calm();
    if (S.opener) S.route = "intro";
    history.replaceState({ route: S.route }, "", "#" + S.route);
    app.render();
    demos();
    if (S.route === "home") {
      stage.present();
      setTimeout(() => S.route === "home" && guide.begin("home"), 900);
    }
    if (S.route === "intro") {
      await Promise.all(TALES.map((id) => prepare(stage.drawn(id))));
      stage.showIntro();
    }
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
