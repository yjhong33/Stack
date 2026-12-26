import {
  MODES,
  BACKGROUNDS,
  assetIds,
  THEMES,
  RATIOS,
  createProject,
  clone,
  clamp,
  cropRect,
  timeline,
} from "./core.js";
import * as store from "./storage.js";
import {
  importPhotos,
  sampleAssets,
  migrateLegacy,
  canvasBlob,
  decode,
} from "./media.js";
import { createSession } from "./render.js";
import {
  exportImage,
  exportVideo,
  mp4Config,
  recordingType,
  outputSize,
} from "./video.js";
import { backupAll, restoreBackup } from "./backup.js";
import { shareFile, isNative } from "./platform.js";
import { STICKERS, stickerSVG } from "./stickers.js";
import { pasteSticker, nativePhotos } from "./nativeAssets.js";
import { icon } from "./icons.js";
const $ = (s) => document.querySelector(s),
  root = $("#app");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const btn = (a, text, cls = "", attrs = "") =>
  `<button class="${cls}" data-a="${a}" ${attrs}>${text}</button>`;
const ib = (a, name, label, disabled = false) =>
  btn(
    a,
    icon(name),
    "iconbtn",
    `aria-label="${label}" ${disabled ? "disabled" : ""}`,
  );
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
let state = {
    route: "home",
    p: null,
    projects: [],
    assets: new Map(),
    selected: [],
    pickerTab: "date",
    pickerMonth: "",
    stickerScope: "card",
    selectedSticker: null,
    adding: false,
    index: 0,
    themeTab: "전체",
    playing: false,
    time: Infinity,
    quality: "1080",
    exportType: "video",
    videoFormat: "MP4",
    busy: false,
    dirty: false,
    saveFailed: false,
  },
  undo = [],
  redo = [],
  pending = [],
  introSample = null,
  previewSession = null,
  previewAbort = null,
  raf,
  saveTimer,
  saveChain = Promise.resolve(),
  file = null,
  fileUrl = null,
  aborter = null,
  cropImage = null,
  cropDraft = null,
  captionDraft = "",
  captionScope = "one",
  pickerOrigin = "home",
  opener = null,
  lastRoute = "home";
const urls = new Map();
function url(blob) {
  if (!blob) return "";
  if (!urls.has(blob)) urls.set(blob, URL.createObjectURL(blob));
  return urls.get(blob);
}
function asset(id) {
  return state.assets.get(id) || null;
}
async function getAsset(id) {
  return asset(id) || store.getAsset(id);
}
function thumbnail(a, cls = "asset-thumb") {
  return a
    ? `<img class="${cls}" src="${url(a.preview || a.blob)}" alt="${esc(a.name)}" loading="lazy" decoding="async">`
    : "";
}
function top(title, back = "editor", right = "") {
  return `<header class="phone-header">${ib("go:" + back, "back", "뒤로 가기")}<h1 class="project-title" tabindex="-1">${title}</h1>${right || '<span class="header-spacer"></span>'}</header>`;
}
function canvasBox(p, cls = "main-canvas-wrap") {
  if (
    state.p &&
    (["photos", "caption"].includes(state.route) ||
      (state.route === "decoration" && state.stickerScope === "card"))
  )
    p = { ...p, ratio: "4:5" };
  return `<div class="${cls}" style="--ratio:${p?.ratio?.replace(":", "/") || "9/16"}"><canvas id="preview" width="540" height="960" class="preview-canvas" role="img" aria-label="사진으로 구성한 영상 미리보기"></canvas></div>`;
}
function status() {
  return `<div class="save-status" id="save-status">${state.saveFailed ? "저장하지 못했어요. 다시 시도해 주세요." : state.dirty ? "저장 중…" : '<span class="saved-dot"></span>기기에 저장됨'}</div>`;
}
function thumbProject(p, cls = "thumb") {
  return p.thumbnail
    ? `<img class="${cls}" src="${url(p.thumbnail)}" alt="${esc(p.title)} 미리보기">`
    : '<span class="thumb"></span>';
}
function currentItem() {
  return state.p?.items[state.index] || state.p?.items[0];
}
function emptyProject() {
  return !state.p?.items.length;
}
function home() {
  return `<header class="phone-header">${ib("go:library", "library", "작업 보관함")}<span class="serif wordmark">Stack</span>${ib("go:settings", "settings", "설정")}</header><div class="home-top"><h2>사진을 꾸미고, 쌓아보세요.</h2><p>한 장씩 편집하고 이미지와 영상으로 저장해요.</p></div>${canvasBox(introSample, "main-canvas-wrap home-preview")}<div class="carousel-meta"><span>Classic · ${MODES[introSample?.motion || "scatter"]}</span><span class="tag">예시 사진</span>${ib("demo-next", "next", "다음 모션 예시")}</div><div class="content"><div class="row between"><h3 class="recent-header">최근 작업</h3>${btn("go:library", "모두 보기 " + icon("next"), "textbutton")}</div>${
    state.projects.length
      ? `<div class="projects-strip">${state.projects
          .slice(0, 5)
          .map((p) =>
            btn(
              "open:" + p.id,
              thumbProject(p) +
                `<div><h3>${esc(p.title)}</h3><p>${p.items.length}장 · ${MODES[p.motion]}${p.sample ? " · 예시" : ""}</p></div>`,
              "project-card",
            ),
          )
          .join("")}</div>`
      : '<p class="no-projects">사진을 골라 첫 스택을 만들어 보세요.</p>'
  }</div><div class="bottom"><div class="home-choose">${btn("new", icon("plus") + " 사진 고르기", "primary")}</div>${btn("sample", "예시 사진으로 먼저 만들어 보기", "demo-choice")}</div>`;
}
function intro() {
  const n = Number(state.route.at(-1)) - 1;
  return `<header class="phone-header"><span class="header-spacer"></span><span class="serif wordmark">Stack</span>${btn("intro-done", "건너뛰기", "textbutton")}</header><h1 class="intro-title">${["사진을 고르면,<br>추억이 움직여요.", "같은 사진도,<br>다른 분위기로.", "작은 순간은,<br>내 기기 안에."][n]}</h1>${canvasBox(introSample, "onboarding-art")}<div class="onboarding-controls"><p class="intro-description">${["사진만 골라도 완성되는 나만의 영상", "흩어 놓고, 쌓고, 네 컷으로 담아 보세요", "사진은 서버로 보내지 않아요"][n]}</p><div class="dots">${[0, 1, 2].map((i) => `<i class="${i === n ? "active" : ""}"></i>`).join("")}</div><div class="bottom">${btn(n === 2 ? "intro-start" : "go:intro" + (n + 2), n === 2 ? "사진 고르기" : "다음", "primary")}</div></div>`;
}
function picker() {
  const assets = [...state.assets.values()].filter(
      (a) => !a.sample && a.kind !== "sticker",
    ),
    groups = new Map();
  for (const a of assets) {
    if (state.pickerMonth && !a.date?.startsWith(state.pickerMonth)) continue;
    const key =
      state.pickerTab === "all" ? "전체 사진" : a.date || "촬영일 미확인";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(a);
  }
  const entries = [...groups].sort(([a], [b]) => b.localeCompare(a));
  return `${top(state.adding ? "사진 추가" : "사진 고르기", pickerOrigin)}<div class="picker-tabs">${btn("picker-tab:date", "날짜별", state.pickerTab === "date" ? "selected" : "")}${btn("picker-tab:all", "전체 사진", state.pickerTab === "all" ? "selected" : "")}</div><div class="content flexcontent scroll">${btn("upload", icon("plus") + " 사진 보관함 열기", "import")}${isNative() ? btn("native-photos", "날짜별로 사진첩 탐색", "secondary") : ""}<label class="month-filter">촬영 월 <input type="month" id="picker-month" value="${esc(state.pickerMonth)}" aria-label="촬영 월로 찾기"></label>${
    entries.length
      ? entries
          .map(
            ([date, photos]) =>
              `<div class="date-label"><span>${esc(date)}</span>${btn("group:" + date, "전체 선택", "textbutton")}</div><div class="photo-grid">${photos
                .map((a) => {
                  const selected = state.selected.includes(a.id);
                  return btn(
                    "select:" + a.id,
                    thumbnail(a) +
                      `<span class="check">${selected ? state.selected.indexOf(a.id) + 1 : ""}</span>`,
                    "photo-choice " + (selected ? "chosen" : ""),
                    `aria-label="${esc(a.name)} ${selected ? "선택 해제" : "선택"}" aria-pressed="${selected}"`,
                  );
                })
                .join("")}</div><div style="height:18px"></div>`,
          )
          .join("")
      : `<div class="page-empty">${icon("photo")}<p>기기에서 사진을 골라 주세요.<br>날짜를 읽을 수 있는 사진은 날짜별로 모아 드려요.</p></div>`
  }<div class="sample-note">${icon("shield")}<span>선택한 사진만 읽고, 기기 안에서 처리해요.<br>촬영일이 없는 사진의 날짜는 추측하지 않아요.</span></div></div><div class="bottom">${state.selected.length ? `<div class="selection-tray" aria-label="선택 순서">${state.selected.map((id, n) => btn("select:" + id, thumbnail(asset(id)) + `<b>${n + 1}</b>`, "", `aria-label="${n + 1}번째 선택 해제"`)).join("")}</div>` : ""}<div class="row between"><p class="picker-selected">${state.selected.length}장 선택 · 최대 24장</p>${btn("clear-selection", "선택 해제", "textbutton", state.selected.length ? "" : "disabled")}</div>${btn("create", state.adding ? "선택한 사진 추가" : `${state.selected.length}장 한 장씩 꾸미기`, "primary", state.selected.length ? "" : "disabled")}</div>`;
}
function editor() {
  const p = state.p,
    t = timeline(p);
  return `${top(esc(p.title), "home", `<div class="row">${ib("undo", "undo", "실행 취소", !undo.length)}${ib("redo", "redo", "다시 실행", !redo.length)}</div>`)}${canvasBox(p)}<p class="canvas-hint">사진을 눌러 한 장씩 편집 · 빈 곳을 눌러 배경 변경</p><div class="playback">${ib("play", state.playing ? "pause" : "play", state.playing ? "미리보기 정지" : "미리보기 재생")}<input type="range" id="scrub" min="0" max="${t.duration}" step=".03" value="${Number.isFinite(state.time) ? state.time : t.duration}" aria-label="영상 재생 위치"><span class="time" id="time">${(Number.isFinite(state.time) ? state.time : t.duration).toFixed(1)} / ${t.duration.toFixed(1)}초</span></div><div class="segments mode-segments">${Object.entries(
    MODES,
  )
    .map(([id, n]) =>
      btn(
        "motion:" + id,
        n,
        id === p.motion ? "selected" : "",
        `aria-pressed="${id === p.motion}"`,
      ),
    )
    .join(
      "",
    )}</div><div class="editor-info">${btn("ratio", p.ratio + " 비율 " + icon("next"), "textbutton")}${btn("speed", p.speed === 1 ? "보통 속도" : p.speed < 1 ? "느리게" : "빠르게", "textbutton")}${p.sample ? '<span class="tag">예시 사진</span>' : ""}</div><div class="toolrow">${[
    ["photos", "photo", "사진"],
    ["themes", "theme", "테마"],
    ["caption", "text", "글씨"],
    ["decoration", "star", "스티커"],
  ]
    .map(([id, i, n]) => btn("go:" + id, icon(i) + `<span>${n}</span>`))
    .join(
      "",
    )}</div>${status()}<div class="bottom export-buttons">${btn("export-image", icon("photo") + " 이미지", "secondary")}${btn("go:export", icon("save") + " 영상 저장", "primary")}</div>`;
}
function photos() {
  const item = currentItem();
  return `${top("한 장씩 꾸미기", "editor", `<span class="meta">${state.index + 1} / ${state.p.items.length}</span>`)}${canvasBox(state.p)}<p class="canvas-hint">사진을 누르면 자르기 · 여백을 누르면 문구</p><div class="content photo-panel"><div class="thumb-strip">${state.p.items.map((i, n) => btn("index:" + n, thumbnail(asset(i.assetId)), n === state.index ? "selected" : "", `aria-label="${n + 1}번째 사진 선택" aria-pressed="${n === state.index}"`)).join("")}</div><div class="photo-actions">${btn("move:-1", icon("back") + " 앞으로", "secondary", state.index === 0 ? "disabled" : "")}${btn("move:1", "뒤로 " + icon("next"), "secondary", state.index === state.p.items.length - 1 ? "disabled" : "")}${ib("remove", "trash", "선택 사진 제거", state.p.items.length === 1)}</div><div class="photo-controls">${btn("go:crop", icon("crop") + " 사진 편집", "secondary")}${btn("go:caption", icon("text") + " 문구", "secondary")}${btn("card-stickers", icon("star") + " 스티커", "secondary")}</div><div class="photo-option-row"><span>즉석사진 프레임</span>${btn("frame", item.frame ? "켜짐" : "꺼짐", "secondary", `aria-pressed="${item.frame}"`)}</div></div><div class="bottom">${btn("add-photos", icon("plus") + " 사진 추가", "secondary", state.p.items.length >= 24 ? "disabled" : "")}${btn("go:editor", "모아보기 →", "primary")}</div>`;
}
function crop() {
  return `${top("사진 편집", "photos")}<div class="crop-stage"><canvas id="crop-canvas" width="800" height="800" tabindex="0" role="img" aria-label="사진 편집. 드래그로 이동, 핀치나 플러스 마이너스 키로 확대 축소, 방향키로 이동"></canvas></div><div class="content"><p class="hint" style="text-align:center">사진을 직접 움직이거나 두 손가락으로 확대해 보세요.</p><div class="crop-directions">${[
    ["left", "←"],
    ["up", "↑"],
    ["down", "↓"],
    ["right", "→"],
  ]
    .map(([v, l]) =>
      btn(
        "crop-move:" + v,
        l,
        "secondary",
        `aria-label="사진 ${v === "left" ? "왼쪽" : v === "right" ? "오른쪽" : v === "up" ? "위" : "아래"}로 이동"`,
      ),
    )
    .join(
      "",
    )}</div><p class="hint" style="text-align:center">키보드: 방향키로 이동 · + / −로 확대·축소</p></div><div class="bottom export-buttons">${btn("go:photos", "취소", "secondary")}${btn("apply-crop", "적용", "primary")}</div>`;
}
function themes() {
  return `${top("테마")}${canvasBox(state.p, "theme-live")}<div class="content"><h2 class="page-title" style="font-size:20px;margin:8px 0 20px">같은 사진, 다른 분위기.</h2></div><div class="chips">${["전체", "일상", "여행", "기념일"].map((x) => btn("theme-tab:" + x, x, state.themeTab === x ? "selected" : "")).join("")}</div><div class="content flexcontent scroll themes-page"><div class="swatches" aria-label="배경">${Object.entries(
    BACKGROUNDS,
  )
    .map(([c, n]) =>
      btn(
        "background:" + c,
        "",
        "swatch",
        `style="--swatch:${c || THEMES[state.p.theme].paper}" aria-label="${n} 배경" aria-pressed="${(state.p.background || "") === c}"`,
      ),
    )
    .join("")}</div><div class="theme-grid">${Object.entries(THEMES)
    .filter(
      ([id]) =>
        state.themeTab === "전체" ||
        (state.themeTab === "일상" &&
          ["classic", "soft", "noir", "archive", "blue"].includes(id)) ||
        (state.themeTab === "여행" && id === "travel") ||
        (state.themeTab === "기념일" && ["birthday", "cherry"].includes(id)),
    )
    .map(([id, t]) =>
      btn(
        "theme:" + id,
        `<div class="theme-tile" style="background:${t.paper}"><div class="mini-print">${thumbnail(asset(state.p.items[0]?.assetId))}</div><div class="mini-print second">${thumbnail(asset(state.p.items[1]?.assetId) || asset(state.p.items[0]?.assetId))}</div></div><div class="label"><span>${t.name}</span><small>무료</small></div>${id === state.p.theme ? `<span class="badge-check">${icon("check")}</span>` : ""}`,
        "theme-card " + id + (id === state.p.theme ? " active" : ""),
        `aria-pressed="${id === state.p.theme}"`,
      ),
    )
    .join(
      "",
    )}</div><label class="field" for="filter">빈티지 필터<div class="row between"><span class="hint">사진의 색과 대비를 부드럽게</span><input id="filter" type="checkbox" ${state.p.filter ? "checked" : ""} style="width:24px;height:48px" aria-label="빈티지 필터 사용"></div></label><p class="hint">사진·순서·문구는 그대로 유지돼요.<br>모든 기본 테마와 저장은 무료예요.</p></div><div class="bottom">${btn("go:editor", "테마 적용", "primary")}</div>`;
}
function caption() {
  return `${top("손글씨 남기기", "photos")}<div class="content flexcontent scroll">${canvasBox(state.p, "small-canvas")}<p class="caption-preview-caption">${state.index + 1}번째 사진 · 프레임 아래에 표시돼요</p><label class="field" for="caption-input">사진 아래 문구<textarea class="caption-input" id="caption-input" rows="2" maxlength="40" placeholder="예: 우리의 느긋한 오후">${esc(captionDraft)}</textarea><span class="meta">최대 40자 · 적용 전까지 저장되지 않아요</span></label><div class="caption-radio">${btn("caption-scope:one", "이 사진만", captionScope === "one" ? "selected" : "", `aria-pressed="${captionScope === "one"}"`)}${btn("caption-scope:all", "모든 사진", captionScope === "all" ? "selected" : "", `aria-pressed="${captionScope === "all"}"`)}</div><label class="field" for="font">글씨 스타일<select id="font"><option value="hand" ${state.p.font === "hand" ? "selected" : ""}>손글씨</option><option value="clean" ${state.p.font === "clean" ? "selected" : ""}>단정한 글씨</option></select></label></div><div class="bottom export-buttons">${btn("go:photos", "취소", "secondary")}${btn("apply-caption", "문구 적용", "primary")}</div>`;
}
function stickerList() {
  if (!state.p) return [];
  return state.stickerScope === "card"
    ? (currentItem().stickers ||= [])
    : (state.p.stickers ||= []);
}
function decorations() {
  const selected = stickerList().find((s) => s.id === state.selectedSticker);
  return `${top("스티커 작업실", state.stickerScope === "card" ? "photos" : "editor")}${canvasBox(state.p)}<p class="canvas-hint">스티커를 눌러 선택하고 드래그해 보세요</p><div class="sticker-panel scroll"><div class="segments">${btn("sticker-scope:card", "이 사진에", state.stickerScope === "card" ? "selected" : "")}${btn("sticker-scope:scene", "전체 배경에", state.stickerScope === "scene" ? "selected" : "")}</div><div class="sticker-catalog">${Object.entries(
    STICKERS,
  )
    .map(([id, s]) =>
      btn(
        "sticker-add:" + id,
        stickerSVG(id),
        "",
        `aria-label="${s.name} 스티커 추가"`,
      ),
    )
    .join(
      "",
    )}</div><div class="photo-controls">${btn("sticker-upload", icon("plus") + " 이미지 스티커", "secondary")}${btn("sticker-paste", "복사한 스티커 붙이기", "secondary")}</div><p class="hint">아이폰 사진에서 피사체를 길게 눌러 복사한 후 붙여 넣으세요. 투명 PNG도 사용할 수 있어요.</p>${selected ? `<div class="sticker-adjust"><label>크기<input id="sticker-size" type="range" min=".04" max=".65" step=".01" value="${selected.size}"></label><label>회전<input id="sticker-rotation" type="range" min="-3.14" max="3.14" step=".02" value="${selected.rotation}"></label><div class="row">${["left", "up", "down", "right"].map((d, n) => btn("sticker-move:" + d, ["←", "↑", "↓", "→"][n], "secondary", `aria-label="스티커 ${d} 이동"`)).join("")}${ib("sticker-remove", "trash", "스티커 삭제")}</div><div class="swatches">${["#342e29", "#e2bb71", "#ba4251", "#faf3df", "#5c7895"].map((c) => btn("sticker-color:" + c, "", "swatch", `style="--swatch:${c}" aria-label="스티커 색 ${c}"`)).join("")}</div></div>` : ""}<div class="placed-stickers">${stickerList()
    .map((s, n) =>
      btn(
        "sticker-select:" + s.id,
        s.assetId ? thumbnail(asset(s.assetId)) : stickerSVG(s.kind, s.color),
        s.id === state.selectedSticker ? "selected" : "",
        `aria-label="${n + 1}번째 스티커 선택"`,
      ),
    )
    .join(
      "",
    )}</div></div><div class="bottom">${btn(state.stickerScope === "card" ? "go:photos" : "go:editor", "꾸미기 완료", "primary")}</div>`;
}
function exportPage() {
  const size = outputSize(state.p, state.quality);
  return `${top("영상 저장")}<div class="content flexcontent scroll">${canvasBox(state.p, "small-canvas")}<p class="export-summary">${state.p.items.length}장의 사진 · ${MODES[state.p.motion]} · ${state.p.ratio}</p><div class="export-controls"><div class="setting-row"><span>파일 형식</span><strong id="video-format">확인 중…</strong></div><label class="setting-row" for="quality"><span>영상 크기</span><select id="quality"><option value="1080" ${state.quality === "1080" ? "selected" : ""}>고화질 · 1080</option><option value="720" ${state.quality === "720" ? "selected" : ""}>작은 파일 · 720</option></select></label><div class="setting-row"><span>해상도</span><span>${size[0]} × ${size[1]}</span></div><div class="setting-row"><span>영상 길이</span><span>${timeline(state.p).duration.toFixed(1)}초 · 30fps</span></div></div><p class="export-warning" id="format-warning">기기에서 지원하는 영상 형식을 확인하고 있어요.</p></div><div class="bottom"><p class="hint" style="text-align:center">원본 사진을 서버로 보내지 않고 만들어요.</p>${btn("export-video", icon("save") + " 영상 만들기", "primary", 'disabled id="export-video"')}</div>`;
}
function result() {
  return `${top("파일 준비 완료")}<div class="content flexcontent scroll"><div class="success-mark">${icon("check")}</div><h2 class="success-title">작은 순간이 한 편으로.</h2><p class="success-sub">파일이 준비됐어요. 이제 간직해 보세요.</p><div class="output-preview">${file?.blob.type.startsWith("video") ? `<video controls playsinline src="${fileUrl}" aria-label="완성한 영상"></video>` : `<img src="${fileUrl}" alt="완성한 사진 모음">`}</div><p class="export-summary">${file?.name} · ${((file?.blob.size || 0) / 1024 / 1024).toFixed(1)}MB</p></div><div class="bottom">${btn("download", icon("save") + " 파일 다운로드", "primary")}${btn("share", "공유하기", "secondary")}${btn("go:home", "홈으로", "textbutton")}</div>`;
}
function library() {
  return `${top("작업 보관함", "home")}<div class="content flexcontent scroll"><div class="section-title"><h2>나의 작은 이야기</h2><small>${state.projects.length}개</small></div>${state.projects.length ? `<div class="library-grid">${state.projects.map((p) => `<article class="library-item"><button class="library-item-button" data-a="open:${p.id}">${thumbProject(p, "asset-thumb")}<div class="library-meta"><div><h3>${esc(p.title)}</h3><p>${p.items.length}장 · ${p.sample ? "예시 사진" : new Date(p.updatedAt).toLocaleDateString("ko")}</p></div></div></button><div class="row between">${btn("rename:" + p.id, "이름 바꾸기", "textbutton")}${ib("delete:" + p.id, "trash", "작업 삭제")}</div></article>`).join("")}</div>` : '<div class="page-empty">' + icon("library") + "<p>아직 저장한 작업이 없어요.<br>사진을 골라 첫 스택을 만들어 보세요.</p></div>"}</div><div class="bottom">${btn("new", icon("plus") + " 새로 만들기", "primary")}</div>`;
}
function settings() {
  return `${top("설정", "home")}<div class="content flexcontent scroll"><span class="serif" style="font-size:42px;display:block;margin:20px 0 8px">Stack</span><p class="hint">작은 순간을, 한 편으로.</p><div class="setting-row"><span>사진은 내 기기 안에</span>${icon("shield")}</div><p class="hint" style="margin:12px 0 24px">사진은 기기 내부에 저장돼요.<br>기기·브라우저 데이터 삭제에 대비해 백업해 주세요.</p>${btn("go:intro1", "앱 소개 다시 보기 " + icon("next"), "setting-action")}${btn("backup", "전체 작업 백업 " + icon("save"), "setting-action", state.projects.length ? "" : "disabled")}${btn("restore", "백업에서 복원 " + icon("plus"), "setting-action")}${isNative() ? "" : btn("install", "홈 화면에 추가 " + icon("plus"), "setting-action")}${btn("go:privacy", "개인정보 처리방침 " + icon("next"), "setting-action")}<p class="hint" style="margin-top:24px">기본 테마·제작·저장은 무료예요.<br>회원가입·광고·추적이 없습니다.</p><p class="about-version">Stack 1.0.0 · ${isNative() ? "iOS" : "웹"}</p></div><div class="bottom">${btn("go:home", "홈으로 돌아가기", "secondary")}</div>`;
}
function privacy() {
  return `${top("개인정보 처리방침", "settings")}<div class="content flexcontent scroll privacy-copy"><h2 class="page-title">사진은 내 기기 안에.</h2><h3>사진과 작업</h3><p>사용자가 직접 선택한 사진과 편집 내용은 이 기기의 앱 저장소에 저장됩니다. 사진 원본과 촬영일은 변경하지 않으며, 사진을 처리 서버에 전송하지 않습니다.</p><h3>외부 전송</h3><p>앱 설치·업데이트 시 앱 파일을 내려받습니다. 광고·분석·추적 SDK와 사용자 계정은 없습니다. 사용자가 공유하기를 선택하면 OS가 선택한 앱으로 파일을 전달합니다.</p><h3>저장과 삭제</h3><p>작업 보관함에서 작업을 삭제할 수 있습니다. 다른 작업에서 참조하지 않는 사진도 함께 삭제됩니다. 기기의 브라우저·앱 데이터를 지우면 저장한 작업이 삭제될 수 있습니다. 별도의 백업 파일을 보관해 주세요.</p><h3>예시 사진과 글꼴</h3><p>예시 사진은 제작 과정에서 생성한 이미지입니다. 손글씨에는 SIL Open Font License의 나눔손글씨 펜 글꼴을 사용합니다.</p><h3>기록 보관</h3><p>기기에 저장한 사진과 작업은 운영자가 열람하거나 복구할 수 없습니다. 중요한 작업은 백업 파일로 따로 보관해 주세요.</p></div>`;
}
const screens = {
  home,
  intro1: intro,
  intro2: intro,
  intro3: intro,
  picker,
  editor,
  photos,
  crop,
  themes,
  caption,
  decoration: decorations,
  export: exportPage,
  result,
  library,
  settings,
  privacy,
};
let lastPreview = null;
function render() {
  const focusedAction = document.activeElement?.dataset?.a;
  const oldCanvas = $("#preview");
  if (oldCanvas?.dataset.ready === "true") {
    lastPreview = document.createElement("canvas");
    lastPreview.width = oldCanvas.width;
    lastPreview.height = oldCanvas.height;
    lastPreview.getContext("2d").drawImage(oldCanvas, 0, 0);
    lastPreview.dataset.project = oldCanvas.dataset.project;
  }
  stopPreview();
  if (!screens[state.route]) state.route = "home";
  if (
    [
      "editor",
      "photos",
      "crop",
      "themes",
      "caption",
      "decoration",
      "export",
    ].includes(state.route) &&
    emptyProject()
  )
    state.route = "home";
  if (state.route === "result" && !file) state.route = "home";
  root.innerHTML = `<div class="phone-body">${screens[state.route]()}</div>`;
  if (focusedAction)
    [...root.querySelectorAll("[data-a]")]
      .find((b) => b.dataset.a === focusedAction)
      ?.focus({ preventScroll: true });
  mountPreview();
  if (state.route === "crop") mountCrop();
  if (state.route === "export") checkFormat();
}
function stopPreview() {
  cancelAnimationFrame(raf);
  previewAbort?.abort();
  previewSession?.close();
  previewSession = null;
}
function previewProject() {
  if (state.route === "home") return introSample;
  if (state.route.startsWith("intro")) {
    const p = clone(introSample);
    p.motion = ["scatter", "stack", "grid"][Number(state.route.at(-1)) - 1];
    return p;
  }
  if (
    ["caption", "photos"].includes(state.route) ||
    (state.route === "decoration" && state.stickerScope === "card")
  ) {
    const p = clone(state.p);
    p.motion = "stack";
    p.ratio = "4:5";
    p.seed = 8;
    p.items = [clone(currentItem())];
    p.stickers = [];
    if (state.route === "caption") p.items[0].caption = captionDraft;
    p.caption = "";
    p.font = $("#font")?.value || p.font;
    return p;
  }
  return clone(state.p);
}
async function mountPreview() {
  const canvas = $("#preview");
  if (!canvas) return;
  const p = previewProject();
  if (!p) return;
  previewAbort = new AbortController();
  const own = previewAbort;
  const [w, h] = outputSize(p, "720");
  canvas.width = w;
  canvas.height = h;
  if (lastPreview?.dataset.project === p.id) {
    const c = canvas.getContext("2d");
    c.fillStyle = THEMES[p.theme].paper;
    c.fillRect(0, 0, w, h);
    const scale = Math.min(w / lastPreview.width, h / lastPreview.height),
      dw = lastPreview.width * scale,
      dh = lastPreview.height * scale;
    c.drawImage(lastPreview, (w - dw) / 2, (h - dh) / 2, dw, dh);
  }
  try {
    const s = await createSession(p, getAsset, {
      width: w,
      signal: own.signal,
    });
    if (own.signal.aborted || !canvas.isConnected) {
      s.close();
      return;
    }
    previewSession = s;
    canvas.dataset.project = p.id;
    const t = timeline(p);
    let start =
      performance.now() - (Number.isFinite(state.time) ? state.time : 0) * 1000;
    function frame() {
      if (!canvas.isConnected || own.signal.aborted) return;
      const moving = state.route === "editor" && state.playing && !reduced();
      const time = moving
        ? ((performance.now() - start) / 1000) % t.duration
        : state.route === "editor"
          ? state.time
          : Infinity;
      s.draw(canvas, time, {
        selectedSticker:
          state.route === "decoration" ? state.selectedSticker : null,
      });
      if (moving) {
        const r = $("#scrub"),
          label = $("#time");
        if (r) r.value = time;
        if (label)
          label.textContent = `${time.toFixed(1)} / ${t.duration.toFixed(1)}초`;
        raf = requestAnimationFrame(frame);
      }
    }
    frame();
    canvas.dataset.ready = "true";
  } catch (e) {
    if (e.name !== "AbortError" && canvas.isConnected) showError(e.message);
  }
}
function toast(t) {
  $("#toast").textContent = t;
  $("#toast").classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => $("#toast").classList.remove("show"), 3200);
}
async function ask(
  title,
  text,
  { confirm = "확인", cancel = false, input } = {},
) {
  opener = document.activeElement;
  $("#dialog-content").innerHTML =
    `<h2 id="dialog-title">${esc(title)}</h2><p>${esc(text)}</p>${input !== undefined ? `<label class="field">작업 이름<input id="dialog-input" class="rename-input" maxlength="40" value="${esc(input)}"></label>` : ""}`;
  $("#dialog-ok").textContent = confirm;
  $("#dialog-cancel").hidden = !cancel;
  $("#dialog").showModal();
  if (input !== undefined) $("#dialog-input").focus();
  return new Promise((resolve) => {
    let accepted = false;
    $("#dialog-ok").onclick = () => {
      accepted = true;
      $("#dialog").close();
    };
    $("#dialog-cancel").onclick = () => $("#dialog").close();
    $("#dialog").addEventListener(
      "close",
      () => {
        const result =
          input !== undefined ? $("#dialog-input")?.value : accepted;
        resolve(accepted ? result : false);
        if (opener?.isConnected) opener.focus();
      },
      { once: true },
    );
  });
}
function showError(t) {
  return ask("잠시 확인해 주세요", t);
}
async function go(route, { replace = false } = {}) {
  if (state.busy) return;
  if (route === "decoration" && state.route === "editor") {
    state.stickerScope = "scene";
    state.selectedSticker = null;
  }
  if (state.route === "crop" && route !== "crop") {
    cropImage?.close?.();
    cropImage = null;
    cropDraft = null;
  }
  if (state.route === "caption" && route !== "caption") captionDraft = "";
  if (route === "caption") {
    captionDraft = currentItem()?.caption || state.p?.caption || "";
    captionScope = "one";
  }
  if (route === "crop") cropDraft = clone(currentItem().crop);
  if (["home", "library", "settings"].includes(route) && state.p && state.dirty)
    await flushSave();
  lastRoute = state.route;
  state.route = route;
  state.playing = false;
  state.time = Infinity;
  if (route === "home" || route === "library") await refreshProjects();
  const h = "#" + route;
  if (location.hash !== h)
    history[replace ? "replaceState" : "pushState"](
      { route, projectId: state.p?.id },
      "",
      h,
    );
  render();
}
window.addEventListener("popstate", async () => {
  const previous = state.route;
  if (state.busy) {
    history.pushState(
      { route: state.route, projectId: state.p?.id },
      "",
      "#" + state.route,
    );
    return;
  }
  try {
    if (state.dirty) await flushSave();
    if (previous === "crop") {
      cropImage?.close?.();
      cropImage = null;
      cropDraft = null;
    }
    const target = location.hash.slice(1) || "home",
      projectId = history.state?.projectId;
    if (
      [
        "editor",
        "photos",
        "crop",
        "caption",
        "themes",
        "decoration",
        "export",
      ].includes(target) &&
      projectId &&
      projectId !== state.p?.id
    ) {
      const p = await store.getProject(projectId);
      if (p) {
        state.p = p;
        state.index = 0;
        undo = [];
        redo = [];
        state.dirty = false;
        for (const item of p.items) {
          if (!asset(item.assetId)) {
            const a = await store.getAsset(item.assetId);
            if (a) state.assets.set(a.id, a);
          }
        }
      } else {
        state.route = "library";
        await refreshProjects();
        render();
        return;
      }
    }
    state.route = target;
    if (target === "crop")
      cropDraft = clone(currentItem()?.crop || { zoom: 1, x: 0, y: 0 });
    if (target === "caption") captionDraft = currentItem()?.caption || "";
    if (target === "home" || target === "library") await refreshProjects();
    state.playing = false;
    state.time = Infinity;
    render();
  } catch (e) {
    history.pushState(
      { route: previous, projectId: state.p?.id },
      "",
      "#" + previous,
    );
    await showError(e.message);
  }
});

function cleanupUrls() {
  const keep = new Set(
    [...state.assets.values()].flatMap((a) => [a.blob, a.preview]),
  );
  for (const p of state.projects) if (p.thumbnail) keep.add(p.thumbnail);
  if (state.p?.thumbnail) keep.add(state.p.thumbnail);
  for (const [blob, u] of urls) {
    if (!keep.has(blob)) {
      URL.revokeObjectURL(u);
      urls.delete(blob);
    }
  }
}
async function refreshProjects() {
  state.projects = (await store.listProjects()).sort(
    (a, b) => b.updatedAt - a.updatedAt,
  );
  cleanupUrls();
}
function saveStateLabel() {
  const el = $("#save-status");
  if (el)
    el.innerHTML = state.saveFailed
      ? "기기 저장 실패 · 백업을 확인해 주세요."
      : state.dirty
        ? "저장 중…"
        : '<span class="saved-dot"></span>기기에 저장됨';
}
async function flushSave() {
  clearTimeout(saveTimer);
  if (!state.p || !state.dirty) return;
  const p = clone(state.p),
    assets = pending.filter((a) => assetIds(p).includes(a.id));
  const revision = p.updatedAt;
  saveChain = saveChain
    .catch(() => {})
    .then(async () => {
      const canvas = $("#preview");
      if (
        canvas?.dataset.ready === "true" &&
        canvas.dataset.project === p.id &&
        ["editor"].includes(state.route)
      ) {
        try {
          p.thumbnail = await canvasBlob(canvas, "image/jpeg", 0.7);
        } catch {}
      }
      if (true) {
        const size = outputSize(p, "720");
        const thumb = document.createElement("canvas");
        thumb.width = 240;
        thumb.height = Math.round((240 * size[1]) / size[0]);
        const session = await createSession(p, getAsset, { width: 300 });
        try {
          session.draw(thumb);
          p.thumbnail = await canvasBlob(thumb, "image/jpeg", 0.8);
        } finally {
          session.close();
        }
      }
      await store.saveProject(p, assets);
      pending = pending.filter((a) => !assets.some((b) => a.id === b.id));
      if (state.p?.id === p.id && state.p.updatedAt === revision) {
        state.dirty = false;
        state.saveFailed = false;
        state.p.thumbnail = p.thumbnail;
      }
      saveStateLabel();
    });
  try {
    await saveChain;
  } catch (e) {
    state.saveFailed = true;
    saveStateLabel();
    throw Error(
      "기기에 저장하지 못했어요. 저장 공간을 확인해 주세요. 편집 내용은 유지됩니다.",
    );
  }
}
function commit(fn) {
  undo.push(clone(state.p));
  if (undo.length > 40) undo.shift();
  redo = [];
  fn();
  state.p.updatedAt = Math.max(Date.now(), state.p.updatedAt + 1);
  state.dirty = true;
  state.saveFailed = false;
  state.playing = false;
  state.time = Infinity;
  render();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => flushSave().catch((e) => toast(e.message)), 450);
}
async function startProject(assets, extra = {}) {
  const p = createProject(assets, extra);
  if (!p.items.length) return;
  state.busy = true;
  busyUI("사진을 모으고 있어요.", "기기에 새 작업을 준비하고 있어요.");
  $('[data-a="cancel-busy"]').hidden = true;
  try {
    state.p = p;
    state.index = 0;
    state.dirty = true;
    undo = [];
    redo = [];
    pending.push(...assets.filter((a) => !pending.some((b) => b.id === a.id)));
    await flushSave();
    state.busy = false;
    await go("photos");
  } catch (e) {
    state.busy = false;
    render();
    throw e;
  }
}
async function startPicker(adding = false) {
  if (state.dirty) await flushSave();
  state.adding = adding;
  pickerOrigin = adding ? "photos" : "home";
  state.selected = [];
  state.pickerMonth = "";
  await go("picker");
}
async function download(blob, name) {
  if (isNative()) {
    await shareFile(blob, name);
    return;
  }
  const a = document.createElement("a"),
    u = URL.createObjectURL(blob);
  a.href = u;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
}
function busyUI(title, sub) {
  stopPreview();
  root.innerHTML = `<div class="phone-body"><div class="progress-wrap"><span class="serif" style="font-size:44px">Stack</span><h1 class="progress-title">${title}</h1><p class="hint">${sub}</p><progress value="0" max="1" id="progress"></progress><span class="hint" id="progress-text">준비 중…</span>${btn("cancel-busy", "취소", "secondary")}</div></div>`;
}
function updateProgress(n) {
  if ($("#progress")) $("#progress").value = n;
  if ($("#progress-text"))
    $("#progress-text").textContent = Math.round(n * 100) + "%";
}
async function performExport(video) {
  if (state.busy) return;
  await flushSave();
  state.busy = true;
  state.playing = false;
  aborter = new AbortController();
  busyUI(
    video ? "순간을 한 편으로 모으고 있어요." : "이미지를 만들고 있어요.",
    "원본 사진은 기기 밖으로 나가지 않아요.",
  );
  const snapshot = clone(state.p);
  try {
    const opts = {
      quality: state.quality,
      signal: aborter.signal,
      progress: updateProgress,
    };
    const blob = video
      ? await exportVideo(snapshot, getAsset, opts)
      : await exportImage(snapshot, getAsset, opts);
    if (aborter.signal.aborted)
      throw new DOMException("취소했어요.", "AbortError");
    if (fileUrl) URL.revokeObjectURL(fileUrl);
    file = {
      blob,
      name:
        "Stack-" +
        new Date().toISOString().slice(0, 10) +
        (blob.type === "video/mp4"
          ? ".mp4"
          : blob.type === "video/webm"
            ? ".webm"
            : ".png"),
    };
    fileUrl = URL.createObjectURL(blob);
    state.busy = false;
    await go("result");
  } catch (e) {
    state.busy = false;
    state.route = video ? "export" : "editor";
    render();
    if (e.name === "AbortError") toast("파일 만들기를 취소했어요.");
    else await showError(e.message);
  } finally {
    aborter = null;
    state.busy = false;
  }
}
async function checkFormat() {
  const p = state.p,
    quality = state.quality;
  const config = await mp4Config(p, quality),
    record = recordingType();
  if (state.route !== "export" || quality !== state.quality) return;
  const label = $("#video-format"),
    warning = $("#format-warning"),
    button = $("#export-video");
  if (!label) return;
  state.videoFormat =
    config || record?.startsWith("video/mp4") ? "MP4" : record ? "WebM" : null;
  label.textContent = state.videoFormat || "영상 미지원";
  if (button) button.disabled = !state.videoFormat;
  warning.textContent = config
    ? "MP4 영상은 SNS에 올리기 좋은 형식이에요."
    : state.videoFormat === "MP4"
      ? "이 기기에서는 영상을 실시간으로 만들어요. 완료될 때까지 앱을 열어 주세요."
      : record
        ? "이 브라우저는 MP4 인코딩을 지원하지 않아 WebM으로 저장돼요. MP4가 필요하면 지원하는 브라우저를 이용해 주세요."
        : "이 브라우저에서는 영상 인코딩이 지원되지 않아요. 이미지 저장은 사용할 수 있어요.";
}
function drawCrop() {
  const c = $("#crop-canvas");
  if (!c || !cropImage || !cropDraft) return;
  const ctx = c.getContext("2d");
  const rect = cropRect(cropImage.width, cropImage.height, c.width, cropDraft);
  cropDraft = rect.crop;
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.drawImage(cropImage, rect.x, rect.y, rect.w, rect.h);
  ctx.strokeStyle = "#fff8";
  ctx.lineWidth = 1;
  for (const n of [1, 2]) {
    ctx.beginPath();
    ctx.moveTo((c.width * n) / 3, 0);
    ctx.lineTo((c.width * n) / 3, c.height);
    ctx.moveTo(0, (c.height * n) / 3);
    ctx.lineTo(c.width, (c.height * n) / 3);
    ctx.stroke();
  }
}
async function mountCrop() {
  const canvas = $("#crop-canvas"),
    item = currentItem(),
    a = await getAsset(item.assetId);
  try {
    const decoded = await decode(a.displayBlob || a.blob, 2000);
    if (!canvas.isConnected) {
      decoded.close?.();
      return;
    }
    cropImage?.close?.();
    cropImage = decoded;
    cropDraft ||= clone(item.crop);
    const stage = canvas.parentElement,
      size = Math.min(stage.clientWidth - 48, stage.clientHeight - 32, 460);
    canvas.style.width = Math.max(120, size) + "px";
    canvas.style.height = Math.max(120, size) + "px";
    drawCrop();
    const points = new Map();
    let start = null;
    const distance = () => {
      const p = [...points.values()];
      return p.length === 2 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0;
    };
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (points.size === 2) {
        start = { distance: distance(), crop: clone(cropDraft) };
      }
    };
    canvas.onpointermove = (e) => {
      if (!points.has(e.pointerId)) return;
      const old = points.get(e.pointerId),
        bounds = canvas.getBoundingClientRect();
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (points.size === 2 && start) {
        const ratio = distance() / Math.max(1, start.distance),
          zoom = clamp(start.crop.zoom * ratio, 1, 5),
          factor = zoom / start.crop.zoom,
          p = [...points.values()],
          cx = ((p[0].x + p[1].x) / 2 - bounds.left) / bounds.width - 0.5,
          cy = ((p[0].y + p[1].y) / 2 - bounds.top) / bounds.height - 0.5;
        cropDraft = {
          zoom,
          x: start.crop.x * factor + cx * (1 - factor),
          y: start.crop.y * factor + cy * (1 - factor),
        };
      } else if (points.size === 1) {
        cropDraft.x += (e.clientX - old.x) / bounds.width;
        cropDraft.y += (e.clientY - old.y) / bounds.height;
      }
      drawCrop();
    };
    const finish = (e) => {
      points.delete(e.pointerId);
      start = null;
    };
    canvas.onpointerup = finish;
    canvas.onpointercancel = finish;
    canvas.onlostpointercapture = finish;
    canvas.onwheel = (e) => {
      e.preventDefault();
      cropDraft.zoom = clamp(
        cropDraft.zoom * Math.exp(-e.deltaY * 0.002),
        1,
        5,
      );
      drawCrop();
    };
    canvas.onkeydown = (e) => {
      const key = e.key;
      if (
        [
          "ArrowLeft",
          "ArrowRight",
          "ArrowUp",
          "ArrowDown",
          "+",
          "=",
          "-",
          "_",
        ].includes(key)
      ) {
        e.preventDefault();
        if (["+", "="].includes(key))
          cropDraft.zoom = clamp(cropDraft.zoom + 0.15, 1, 5);
        else if (["-", "_"].includes(key))
          cropDraft.zoom = clamp(cropDraft.zoom - 0.15, 1, 5);
        else {
          cropDraft.x +=
            key === "ArrowLeft" ? -0.025 : key === "ArrowRight" ? 0.025 : 0;
          cropDraft.y +=
            key === "ArrowUp" ? -0.025 : key === "ArrowDown" ? 0.025 : 0;
        }
        drawCrop();
      }
    };
  } catch (e) {
    showError(e.message);
  }
}
let installPrompt;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
});
root.addEventListener("click", async (e) => {
  const button = e.target.closest("[data-a]");
  if (!button || button.disabled) return;
  const colon = button.dataset.a.indexOf(":");
  const a = colon < 0 ? button.dataset.a : button.dataset.a.slice(0, colon),
    v = colon < 0 ? undefined : button.dataset.a.slice(colon + 1);
  if (state.busy) {
    if (a === "cancel-busy") aborter?.abort();
    return;
  }
  try {
    if (a === "retry") location.reload();
    else if (a === "go") await go(v);
    else if (a === "intro-done") {
      await store.setSetting("intro-v1", true);
      await go("home");
    } else if (a === "intro-start") {
      await store.setSetting("intro-v1", true);
      await startPicker();
    } else if (a === "new") await startPicker();
    else if (a === "add-photos") await startPicker(true);
    else if (a === "sample") {
      await startProject(
        [...state.assets.values()].filter((x) => x.sample),
        { sample: true, title: "예시로 만든 이야기" },
      );
    } else if (a === "demo-next") {
      introSample.motion =
        Object.keys(MODES)[
          (Object.keys(MODES).indexOf(introSample.motion) + 1) % 3
        ];
      render();
    } else if (a === "upload") $("#upload").click();
    else if (a === "native-photos") {
      await importNativePhotos(state.pickerMonth);
    } else if (a === "card-stickers") {
      state.stickerScope = "card";
      state.selectedSticker = null;
      await go("decoration");
    } else if (a === "background") commit(() => (state.p.background = v));
    else if (a === "sticker-scope") {
      state.stickerScope = v;
      state.selectedSticker = null;
      render();
    } else if (a === "sticker-add") addSticker({ kind: v });
    else if (a === "sticker-upload") $("#sticker-upload").click();
    else if (a === "sticker-paste") {
      await importSticker(await pasteSticker());
    } else if (a === "sticker-select") {
      state.selectedSticker = v;
      render();
    } else if (a === "sticker-remove")
      commit(() => {
        const list = stickerList();
        list.splice(
          list.findIndex((s) => s.id === state.selectedSticker),
          1,
        );
        state.selectedSticker = null;
      });
    else if (a === "sticker-color")
      commit(() => {
        const s = stickerList().find((s) => s.id === state.selectedSticker);
        if (s) s.color = v;
      });
    else if (a === "sticker-move")
      commit(() => {
        const s = stickerList().find((s) => s.id === state.selectedSticker);
        if (s) {
          s.x = clamp(
            s.x + (v === "left" ? -0.02 : v === "right" ? 0.02 : 0),
            0,
            1,
          );
          s.y = clamp(
            s.y + (v === "up" ? -0.02 : v === "down" ? 0.02 : 0),
            0,
            1,
          );
        }
      });
    else if (a === "picker-tab") {
      state.pickerTab = v;
      render();
    } else if (a === "select") {
      const max = state.adding ? 24 - state.p.items.length : 24;
      if (state.selected.includes(v))
        state.selected = state.selected.filter((id) => id !== v);
      else if (state.selected.length < max) state.selected.push(v);
      else toast("한 작업에는 최대 24장까지 담을 수 있어요.");
      render();
    } else if (a === "group") {
      const ids = [...state.assets.values()]
        .filter(
          (x) =>
            !x.sample &&
            (v === "전체 사진" || (x.date || "촬영일 미확인") === v),
        )
        .map((x) => x.id);
      const all = ids.every((x) => state.selected.includes(x));
      if (all) state.selected = state.selected.filter((x) => !ids.includes(x));
      else
        state.selected = [...new Set([...state.selected, ...ids])].slice(
          0,
          state.adding ? 24 - state.p.items.length : 24,
        );
      render();
    } else if (a === "clear-selection") {
      state.selected = [];
      render();
    } else if (a === "create") {
      const assets = state.selected.map((id) => asset(id)).filter(Boolean);
      if (!assets.length) return;
      if (state.adding) {
        const additions = assets.filter(
          (x) => !state.p.items.some((i) => i.assetId === x.id),
        );
        if (!additions.length) {
          toast("이미 작업에 담긴 사진이에요.");
          return;
        }
        commit(() => state.p.items.push(...createProject(additions).items));
        await go("editor");
      } else await startProject(assets);
    } else if (a === "motion") {
      commit(() => (state.p.motion = v));
    } else if (a === "undo" || a === "redo") {
      const from = a === "undo" ? undo : redo,
        to = a === "undo" ? redo : undo;
      if (from.length) {
        to.push(clone(state.p));
        state.p = from.pop();
        state.p.updatedAt = Date.now();
        state.index = Math.min(state.index, state.p.items.length - 1);
        state.dirty = true;
        render();
        await flushSave();
      }
    } else if (a === "play") {
      state.playing = !state.playing;
      if (reduced() && state.playing) {
        state.playing = false;
        toast("기기의 모션 줄이기 설정에 따라 정지 장면을 보여 드려요.");
      }
      if (state.playing) state.time = 0;
      render();
    } else if (a === "ratio") {
      const choice = await choose(
        "화면 비율",
        Object.keys(RATIOS).map((id) => ({ id, label: id })),
        state.p.ratio,
      );
      if (choice) commit(() => (state.p.ratio = choice));
    } else if (a === "speed") {
      const choice = await choose(
        "등장 속도",
        [
          { id: "0.75", label: "느리게" },
          { id: "1", label: "보통" },
          { id: "1.5", label: "빠르게" },
        ],
        String(state.p.speed),
      );
      if (choice) commit(() => (state.p.speed = Number(choice)));
    } else if (a === "index") {
      state.index = Number(v);
      render();
    } else if (a === "move") {
      const target = state.index + Number(v);
      if (target >= 0 && target < state.p.items.length)
        commit(() => {
          [state.p.items[state.index], state.p.items[target]] = [
            state.p.items[target],
            state.p.items[state.index],
          ];
          state.index = target;
        });
    } else if (a === "frame")
      commit(() => (currentItem().frame = !currentItem().frame));
    else if (a === "remove") {
      commit(() => {
        state.p.items.splice(state.index, 1);
        state.index = Math.max(0, state.index - 1);
      });
    } else if (a === "apply-crop") {
      const value = clone(cropDraft);
      commit(() => (currentItem().crop = value));
      await go("photos");
    } else if (a === "crop-move") {
      if (cropDraft) {
        cropDraft.x += v === "left" ? -0.03 : v === "right" ? 0.03 : 0;
        cropDraft.y += v === "up" ? -0.03 : v === "down" ? 0.03 : 0;
        drawCrop();
      }
    } else if (a === "theme-tab") {
      state.themeTab = v;
      render();
    } else if (a === "theme") commit(() => (state.p.theme = v));
    else if (a === "caption-scope") {
      captionScope = v;
      captionDraft = $("#caption-input").value;
      const input = $("#caption-input"),
        font = $("#font").value;
      render();
      $("#caption-input").value = captionDraft;
      $("#font").value = font;
    } else if (a === "apply-caption") {
      const text = $("#caption-input").value.trim(),
        font = $("#font").value;
      commit(() => {
        if (captionScope === "all") {
          for (const item of state.p.items) item.caption = text;
          state.p.caption = "";
        } else {
          currentItem().caption = text;
          state.p.caption = "";
        }
        state.p.font = font;
      });
      await go("photos");
    } else if (a === "decoration") {
      commit(() => {
        if (v === "shuffle") state.p.seed++;
        else state.p.decoration = v;
      });
    } else if (a === "export-image") await performExport(false);
    else if (a === "export-video") await performExport(true);
    else if (a === "download" && file) await download(file.blob, file.name);
    else if (a === "share" && file) {
      try {
        const shared = await shareFile(file.blob, file.name);
        if (!shared) {
          await download(file.blob, file.name);
          toast("이 브라우저에서는 다운로드로 저장해요.");
        }
      } catch (e) {
        if (e.name !== "AbortError")
          await showError(
            "공유하지 못했어요. 다운로드로 파일을 저장해 주세요.",
          );
      }
    } else if (a === "open") {
      if (state.dirty) await flushSave();
      const p = await store.getProject(v);
      if (!p) throw Error("작업을 찾을 수 없어요.");
      state.p = p;
      state.index = 0;
      state.dirty = false;
      undo = [];
      redo = [];
      for (const item of p.items) {
        if (!asset(item.assetId)) {
          const a = await store.getAsset(item.assetId);
          if (a) state.assets.set(a.id, a);
        }
      }
      await go("editor");
    } else if (a === "rename") {
      const p = await store.getProject(v),
        name = await ask("작업 이름", "나중에 찾기 쉬운 이름을 남겨 주세요.", {
          input: p.title,
          cancel: true,
          confirm: "저장",
        });
      if (typeof name === "string" && name.trim()) {
        p.title = name.trim().slice(0, 40);
        p.updatedAt = Date.now();
        await store.saveProject(p);
        if (state.p?.id === p.id) state.p = p;
        await refreshProjects();
        render();
      }
    } else if (a === "delete") {
      if (
        await ask(
          "이 작업을 삭제할까요?",
          "다른 작업에서 쓰지 않는 사진도 함께 삭제돼요. 원본 사진첩은 바뀌지 않아요.",
          { cancel: true, confirm: "삭제" },
        )
      ) {
        await store.deleteProject(v);
        const remaining = await store.listAssets();
        const samples = [...state.assets.values()].filter((a) => a.sample);
        state.assets = new Map(
          [...samples, ...remaining].map((a) => [a.id, a]),
        );
        if (state.p?.id === v) {
          state.p = null;
          state.dirty = false;
        }
        await refreshProjects();
        render();
      }
    } else if (a === "backup") {
      state.busy = true;
      busyUI("작업을 백업하고 있어요.", "사진이 많으면 잠시 걸릴 수 있어요.");
      $("#progress").remove();
      $('[data-a="cancel-busy"]').hidden = true;
      try {
        const blob = await backupAll();
        await download(
          blob,
          "Stack-backup-" + new Date().toISOString().slice(0, 10) + ".json",
        );
      } finally {
        state.busy = false;
        render();
      }
    } else if (a === "restore") $("#restore").click();
    else if (a === "install") {
      if (installPrompt) {
        await installPrompt.prompt();
        await installPrompt.userChoice;
        installPrompt = null;
      } else
        await ask(
          "홈 화면에 Stack 추가",
          "iPhone Safari에서는 공유 버튼 → 홈 화면에 추가를 선택해 주세요. Android·데스크톱에서는 브라우저 메뉴의 앱 설치를 이용할 수 있어요.",
        );
    }
  } catch (err) {
    if (state.busy) {
      state.busy = false;
      render();
    }
    await showError(
      err.message || "작업을 완료하지 못했어요. 다시 시도해 주세요.",
    );
  }
});
async function choose(title, options, active) {
  opener = document.activeElement;
  $("#dialog-content").innerHTML =
    `<h2 id="dialog-title">${esc(title)}</h2><div class="ratio-choices">${options.map((o) => `<button data-choice="${o.id}" class="${active === o.id ? "selected" : ""}" aria-pressed="${active === o.id}">${esc(o.label)}</button>`).join("")}</div><p style="margin-top:16px">선택하면 미리보기에 바로 반영돼요.</p>`;
  $("#dialog-ok").textContent = "닫기";
  $("#dialog-cancel").hidden = true;
  $("#dialog").showModal();
  return new Promise((resolve) => {
    let chosen = null;
    const handler = (e) => {
      const b = e.target.closest("[data-choice]");
      if (b) {
        chosen = b.dataset.choice;
        $("#dialog").close();
      }
    };
    $("#dialog-content").addEventListener("click", handler);
    $("#dialog-ok").onclick = () => $("#dialog").close();
    $("#dialog").addEventListener(
      "close",
      () => {
        $("#dialog-content").removeEventListener("click", handler);
        resolve(chosen);
        opener?.isConnected && opener.focus();
      },
      { once: true },
    );
  });
}
let liveSnapshot = false;
function beginLiveEdit() {
  if (!liveSnapshot) {
    undo.push(clone(state.p));
    if (undo.length > 40) undo.shift();
    redo = [];
    liveSnapshot = true;
  }
}
function liveChanged() {
  state.p.updatedAt = Date.now();
  state.dirty = true;
  state.time = Infinity;
  previewSession?.update(previewProject());
  previewSession?.draw($("#preview"), Infinity, {
    selectedSticker: state.selectedSticker,
  });
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => flushSave().catch((e) => toast(e.message)), 600);
}
root.addEventListener("change", (e) => {
  if (e.target.id.startsWith("sticker-")) liveSnapshot = false;
});
function addSticker(extra) {
  if (stickerList().length >= 32) {
    toast("스티커는 32개까지 붙일 수 있어요.");
    return;
  }
  commit(() => {
    const s = {
      id: crypto.randomUUID(),
      kind: "star",
      x: 0.72,
      y: 0.75,
      size: 0.22,
      rotation: 0,
      color: "#e2bb71",
      ...extra,
    };
    stickerList().push(s);
    state.selectedSticker = s.id;
  });
}
async function importSticker(blob) {
  if (!blob) return;
  if (blob.size > 12 * 1024 * 1024)
    throw Error("스티커 이미지는 12MB까지 사용할 수 있어요.");
  const image = await decode(blob, 1200);
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext("2d").drawImage(image, 0, 0);
  image.close?.();
  const png = await canvasBlob(canvas, "image/png"),
    a = {
      id: crypto.randomUUID(),
      kind: "sticker",
      name: "내 스티커",
      blob: png,
      preview: png,
      width: canvas.width,
      height: canvas.height,
      date: null,
      importedAt: Date.now(),
    };
  state.assets.set(a.id, a);
  pending.push(a);
  addSticker({ assetId: a.id });
}
$("#sticker-upload").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  try {
    await importSticker(f);
  } catch (e) {
    showError(e.message);
  }
});
document.addEventListener("paste", async (e) => {
  if (state.route !== "decoration") return;
  const file = [...e.clipboardData.items]
    .find((i) => i.type.startsWith("image/"))
    ?.getAsFile();
  if (file) {
    e.preventDefault();
    try {
      await importSticker(file);
    } catch (e) {
      showError(e.message);
    }
  }
});
async function importNativePhotos(month) {
  const result = await nativePhotos(month);
  if (!result) return;
  for (const a of result) {
    state.assets.set(a.id, a);
    pending.push(a);
  }
  render();
}
let canvasGesture = null;
root.addEventListener("pointerdown", (e) => {
  if (
    e.target.id !== "preview" ||
    state.busy ||
    !["photos", "editor", "decoration"].includes(state.route)
  )
    return;
  const c = e.target,
    r = c.getBoundingClientRect(),
    x = (e.clientX - r.left) / r.width,
    y = (e.clientY - r.top) / r.height,
    hit = previewSession?.hitTest(x, y);
  canvasGesture = {
    x,
    y,
    lastX: x,
    lastY: y,
    hit,
    moved: false,
    pointer: e.pointerId,
  };
  if (state.route === "decoration" && hit?.type === "sticker") {
    state.selectedSticker = hit.id;
    beginLiveEdit();
    c.setPointerCapture(e.pointerId);
  }
});
root.addEventListener("pointermove", (e) => {
  const g = canvasGesture;
  if (
    !g ||
    g.pointer !== e.pointerId ||
    state.route !== "decoration" ||
    g.hit?.type !== "sticker"
  )
    return;
  const c = $("#preview"),
    r = c.getBoundingClientRect(),
    x = (e.clientX - r.left) / r.width,
    y = (e.clientY - r.top) / r.height,
    sticker = stickerList().find((s) => s.id === g.hit.id);
  if (!sticker) return;
  let dx = (x - g.lastX) * c.width,
    dy = (y - g.lastY) * c.height;
  if (g.hit.card) {
    const card = g.hit.card,
      angle = card.angle;
    const xx = dx * Math.cos(angle) + dy * Math.sin(angle);
    dy = -dx * Math.sin(angle) + dy * Math.cos(angle);
    dx = xx;
    sticker.x = clamp(sticker.x + dx / card.w, 0, 1);
    sticker.y = clamp(
      sticker.y + dy / (card.w * (currentItem().frame ? 1.24 : 1)),
      0,
      1,
    );
  } else {
    sticker.x = clamp(sticker.x + dx / c.width, 0, 1);
    sticker.y = clamp(sticker.y + dy / c.height, 0, 1);
  }
  g.moved ||= Math.hypot(x - g.x, y - g.y) > 0.008;
  g.lastX = x;
  g.lastY = y;
  liveChanged();
});
root.addEventListener("pointerup", async (e) => {
  const g = canvasGesture;
  if (!g || g.pointer !== e.pointerId) return;
  canvasGesture = null;
  liveSnapshot = false;
  if (state.route === "decoration") {
    if (g.hit?.type === "sticker") {
      state.selectedSticker = g.hit.id;
      render();
    }
    return;
  }
  if (g.moved) return;
  if (state.route === "photos") {
    const c = $("#preview"),
      r = c.getBoundingClientRect(),
      y = (e.clientY - r.top) / r.height;
    const hit = g.hit;
    await go(hit && y > hit.y + hit.h * 0.3 ? "caption" : "crop");
  } else if (g.hit?.type === "photo") {
    state.index = state.p.items.findIndex((i) => i.id === g.hit.itemId);
    await go("photos");
  } else {
    const keys = Object.keys(BACKGROUNDS);
    commit(
      () =>
        (state.p.background =
          keys[(keys.indexOf(state.p.background || "") + 1) % keys.length]),
    );
  }
});
root.addEventListener("pointercancel", () => {
  canvasGesture = null;
  liveSnapshot = false;
});
let captionTimer;
root.addEventListener("input", (e) => {
  if (e.target.id === "scrub") {
    state.playing = false;
    state.time = Number(e.target.value);
    previewSession?.draw($("#preview"), state.time);
    $("#time").textContent =
      `${state.time.toFixed(1)} / ${timeline(state.p).duration.toFixed(1)}초`;
    cancelAnimationFrame(raf);
  } else if (["sticker-size", "sticker-rotation"].includes(e.target.id)) {
    const sticker = stickerList().find((s) => s.id === state.selectedSticker);
    if (sticker) {
      beginLiveEdit();
      sticker[e.target.id === "sticker-size" ? "size" : "rotation"] = Number(
        e.target.value,
      );
      liveChanged();
    }
  } else if (e.target.id === "caption-input") {
    captionDraft = e.target.value;
    previewSession?.update(previewProject());
    previewSession?.draw($("#preview"));
  }
});
root.addEventListener("change", async (e) => {
  if (e.target.id === "picker-month") {
    state.pickerMonth = e.target.value;
    render();
    return;
  }
  if (e.target.id === "quality") {
    state.quality = e.target.value;
    render();
  } else if (e.target.id === "filter")
    commit(() => (state.p.filter = e.target.checked ? 1 : 0));
  else if (e.target.id === "font") {
    previewSession?.update(previewProject());
    previewSession?.draw($("#preview"));
  }
});
$("#upload").addEventListener("change", async (e) => {
  const files = [...e.target.files];
  e.target.value = "";
  if (!files.length) return;
  state.busy = true;
  aborter = new AbortController();
  busyUI("사진을 불러오고 있어요.", "사진 원본은 기기 안에 보관해요.");
  try {
    const { assets, errors } = await importPhotos(files, {
      signal: aborter.signal,
      progress: updateProgress,
    });
    if (aborter.signal.aborted) return;
    for (const a of assets) {
      state.assets.set(a.id, a);
      pending.push(a);
    }
    const max = state.adding ? 24 - state.p.items.length : 24;
    state.selected = [
      ...new Set([...state.selected, ...assets.map((a) => a.id)]),
    ].slice(0, max);
    state.busy = false;
    render();
    if (errors.length)
      await ask("일부 사진을 가져오지 못했어요", errors.join("\n"));
    else if (assets.length) toast(`${assets.length}장을 가져왔어요.`);
  } catch (err) {
    if (err.name !== "AbortError") await showError(err.message);
    else toast("사진 가져오기를 취소했어요.");
  } finally {
    state.busy = false;
    aborter = null;
    render();
  }
});
$("#restore").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  state.busy = true;
  busyUI(
    "백업을 복원하고 있어요.",
    "기존 작업은 그대로 두고 새 사본을 만들어요.",
  );
  $('[data-a="cancel-busy"]').hidden = true;
  try {
    const count = await restoreBackup(f);
    for (const a of await store.listAssets()) state.assets.set(a.id, a);
    await refreshProjects();
    state.busy = false;
    await go("library");
    toast(`${count}개 작업을 복원했어요.`);
  } catch (e) {
    state.busy = false;
    render();
    await showError(e.message);
  } finally {
    state.busy = false;
  }
});
window.addEventListener("beforeunload", (e) => {
  if (state.dirty || state.busy) {
    e.preventDefault();
    e.returnValue = "";
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    state.playing = false;
    cancelAnimationFrame(raf);
    if (state.dirty) flushSave().catch(() => {});
  }
});
async function initialize() {
  try {
    await store.openStore();
    const samples = await sampleAssets();
    for (const a of samples) state.assets.set(a.id, a);
    introSample = createProject(samples.slice(0, 5), { sample: true });
    introSample.items.forEach((i, n) => (i.caption = samples[n].name));
    for (const a of await store.listAssets()) state.assets.set(a.id, a);
    if (!(await store.getSetting("prototype-imported"))) {
      const migrated = await migrateLegacy(await store.readLegacy());
      if (migrated?.projects.length) {
        await store.restoreProjects(migrated.projects, migrated.assets);
        for (const a of migrated.assets) state.assets.set(a.id, a);
      }
      await store.setSetting("prototype-imported", true);
    }
    await refreshProjects();
    const seen = await store.getSetting("intro-v1");
    state.route = seen ? "home" : "intro1";
    if (
      [
        "home",
        "library",
        "settings",
        "privacy",
        "intro1",
        "intro2",
        "intro3",
      ].includes(location.hash.slice(1))
    )
      state.route = location.hash.slice(1);
    history.replaceState({ route: state.route }, "", "#" + state.route);
    render();
    if (
      "serviceWorker" in navigator &&
      !isNative() &&
      !globalThis.STACK_PORTABLE
    )
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});
  } catch (e) {
    root.innerHTML = `<div class="page-empty"><span class="serif" style="font-size:44px">Stack</span><p>앱을 시작하지 못했어요.<br>${esc(e.message)}<br>저장 공간과 브라우저 설정을 확인해 주세요.</p><button class="primary" data-a="retry">다시 시도</button></div>`;
  }
}
initialize();
