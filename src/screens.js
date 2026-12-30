import { S, MODAL } from "./state.js";
import {
  STYLES,
  LOOKS,
  MODES,
  MODES_SHOWN,
  FOURS,
  BACKGROUNDS,
  PATTERNS,
  TINTS,
  THEMES,
  RATIOS,
  pageOf,
  isTrim,
  timeline,
  isLook2,
  isCut,
  backOf,
  isFull,
  hasLine,
  defaultLook,
  captionFor,
  fontFor,
} from "./core.js";
import { icon } from "./icons.js";
import { FONTS } from "./fonts.js";
import { ART, SHELVES, TEXT_STYLES, stickerName } from "./stickers.js";
import { TEMPLATES, SHAPES } from "./templates.js";
import { selected, themesFor } from "./stage.js";
import { isNative } from "./platform.js";
import * as pick from "./picker.js";
import { SCENES, LINES } from "./story.js";
import * as guide from "./guide.js";

export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const btn = (a, text, cls = "", attrs = "") =>
  `<button type="button" class="${cls}" data-a="${esc(a)}" ${attrs}>${text}</button>`;
const ib = (a, name, label, attrs = "", cls = "") =>
  btn(a, icon(name), "ico " + cls, `aria-label="${label}" ${attrs}`);
const cv = (t, w, h) =>
  `<canvas data-t="${t}" style="width:${w}px;height:${h}px" aria-hidden="true"></canvas>`;
/** Glass switch with a sliding thumb. */
const seg = (items, label = "") => {
  const at = Math.max(
    0,
    items.findIndex((i) => i[2]),
  );
  return `<div role="group" class="seg" ${label ? `aria-label="${label}"` : ""} style="--n:${items.length};--at:${at}"><i></i>${items
    .map(([a, text, on, l]) =>
      btn(
        a,
        text,
        "",
        `aria-pressed="${!!on}" ${l ? `aria-label="${l}"` : ""}`,
      ),
    )
    .join("")}</div>`;
};
const head = (left, title, right = '<span class="gap48"></span>') =>
  `<header class="head">${left}<h1 tabindex="-1">${title}</h1>${right}</header>`;
const off = (v) => (v ? "disabled" : "");
const pressed = (v) => `aria-pressed="${!!v}"`;

export const size = () => (S.size.h < 700 && !S.size.land ? "small" : "");
const sceneCount = () => timeline(S.p).groups.length;
function when(t) {
  const d = new Date(t),
    day = (v) => new Date(v).setHours(0, 0, 0, 0),
    ago = Math.round((day(Date.now()) - day(t)) / 864e5);
  return ago <= 0
    ? "오늘"
    : ago === 1
      ? "어제"
      : `${d.getMonth() + 1}월 ${d.getDate()}일`;
}
const r = (p) => pageOf(p)[0] / pageOf(p)[1];

function progress() {
  const n = Math.round((S.busy.progress || 0) * 100),
    label = `${S.busy.kind === "import" ? "사진을 가져오는 중" : "만드는 중"} ${n}%`;
  return `<div class="making"><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}" aria-label="${label}"><i style="transform:scaleX(${n / 100})"></i><b>${label}</b></div>${btn("cancel", "취소", "line")}</div>`;
}
/* ---- pages ---- */
function intro() {
  return `<section class="page intro"><canvas data-t="reel" class="fill" role="img" aria-label="필름 카드가 쌓이고, 템플릿을 고르고, 날짜별로 사진을 담고, 꾸며서 한 장으로 완성하는 소개 영상"></canvas>${
    S.introDone
      ? `<div class="intro-end">${btn("start", "시작하기", "pri")}</div>`
      : S.opener
        ? btn("enter", "", "side whole", 'aria-label="바로 시작하기"')
        : `<div class="story" aria-hidden="true">${SCENES.map((_, i) => `<span class="${i < S.introScene ? "past" : i === S.introScene ? "on" : ""}"><i data-live="1"></i></span>`).join("")}</div><p class="sr" aria-live="polite">${LINES[S.introScene]}</p>${btn("story:-1", "", "side left", 'aria-label="앞 장면"')}${btn("story:1", "", "side right", 'aria-label="다음 장면"')}${btn("skip", "건너뛰기", "txt skip-intro glass")}`
  }</section>`;
}
/** The three places of the app, always at the bottom. */
const tabs = (on) =>
  `<nav class="tabs glass" aria-label="메뉴">${[
    ["home", "home", "홈"],
    ["library", "library", "보관함"],
    ["settings", "gear", "설정"],
  ]
    .map(([id, i, name]) =>
      btn(
        "go:" + id,
        icon(i) + `<span>${name}</span>`,
        "",
        on === id ? 'aria-current="page"' : "",
      ),
    )
    .join("")}</nav>`;
const top = (title, right = "") =>
  `<header class="head top"><h1 tabindex="-1">${title}</h1>${right}</header>`;
/** "12월 27일 일요일" for today, in the phone's own time. */
export const today = (d = new Date()) =>
  `${d.getMonth() + 1}월 ${d.getDate()}일 ${"일월화수목금토"[d.getDay()]}요일`;
function home() {
  const card = (n) => {
    const q = TEMPLATES[n];
    return btn(
      "use:" + n,
      `<span class="frame"><canvas data-t="tpl|${q.id}" aria-hidden="true"></canvas></span><b>${q.name}</b><small>${q.line}</small>`,
      "tpl",
      `data-n="${n}" data-key="t${q.id}" aria-label="${q.name}, ${q.line}. 이 템플릿으로 만들기"`,
    );
  };
  return `<section class="page home">${top('<span class="word">Stack</span>', ib("help", "help", "사용법 보기"))}<div class="feed"><div class="slogan"><p>오늘의 순간을 한 장에</p><small><span data-today>${today()}</span> · <b>오늘</b></small></div><h2>어떤 모양으로 만들까요?</h2><div class="shapes" role="group" aria-label="모양">${Object.entries(
    SHAPES,
  )
    .map(([id, [name, count, wire]]) =>
      btn(
        "shape:" + id,
        `${cv("wire|" + wire, 36, 52)}<span><b>${name}</b><small>${count}</small></span>`,
        "",
        pressed(S.shape === id),
      ),
    )
    .join(
      "",
    )}</div><div class="pairs" data-key="s-${S.shape}">${SHAPES[S.shape][3].map(card).join("")}</div></div>${tabs("home")}</section>`;
}
const img = (id) => {
  const src = pick.thumb(id);
  return `<img data-thumb="${esc(id)}" ${src ? `src="${src}"` : ""} alt="" draggable="false">`;
};
const badge = (n) => `<b class="n">${n}</b>`;
const dayName = (key) =>
  key ? pick.dayLabel(key) : S.pick.sample ? "예시 사진" : "날짜 없음";
const photoLabel = (id, n) => {
  const a = S.pick.entries.get(id);
  return `${dayName(a?.date)} ${a?.time ? pick.clock(a.time) : ""} 사진${n >= 0 ? `, ${n + 1}번째로 선택됨` : ""}`;
};
/** Nothing to choose from yet: offer the ways to bring photos in. */
function noPhotos() {
  const k = S.pick,
    near = k.older || k.newer,
    native = isNative(),
    any = pick.webPhotos().length || near,
    way = (a, i, t, s, cls = "") =>
      btn(
        a,
        `${icon(i, 26)}<span><b>${t}</b><small>${s}</small></span>`,
        "way glass " + cls,
      );
  if (near)
    return `<div class="empty"><p>${pick.monthLabel(k.month)}에 찍은 사진이 없어요</p>${btn("month:" + near, `${pick.monthLabel(near)} 사진 보기`, "line")}</div>`;
  return `<div class="ways">${any ? "" : "<h2>사진을 골라 주세요</h2>"}${
    native && S.access === "denied"
      ? `<p class="note">사진 접근이 꺼져 있어요. 설정에서 켜면 날짜별로 볼 수 있어요. 켜지 않아도 사진을 직접 골라 가져올 수 있어요.</p>${btn("open-settings", "설정 열기", "line")}`
      : native && S.access === "prompt"
        ? way(
            "by-date",
            "calendar",
            "날짜별로 보기",
            "사진 접근 권한이 필요해요",
          )
        : ""
  }${way("system", "picture", "사진 직접 고르기", "고른 사진만 가져와요")}${S.adding ? "" : way("sample", "sample", "예시 사진으로 둘러보기", "권한 없이 바로 써볼 수 있어요")}</div>`;
}
function dock() {
  const cvs = document.querySelector('#app canvas[data-t="draft"]'),
    k = S.pick,
    held = S.adding ? S.p.items.length : 0,
    n = held + k.picked.length,
    max = pick.limit(),
    name = S.adding ? S.p.title : TEMPLATES[S.tpl].name;
  const spots =
    cvs && k.picked.length
      ? pick
          .spots(cvs.clientWidth, cvs.clientHeight)
          .list.map((q) => {
            const at = k.picked.findIndex((id) => pick.standsFor(id, q.item));
            return at < 0
              ? ""
              : btn(
                  "drop:" + k.picked[at],
                  "",
                  "spot-btn",
                  `data-key="s${esc(k.picked[at])}" aria-label="${at + 1}번째 사진 삭제" style="left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;transform:translate(-50%,-50%) rotate(${q.angle}rad)"`,
                );
          })
          .join("")
      : "";
  return `<div class="dock"><div class="draft"><canvas data-t="draft" class="fill" role="img" aria-label="${esc(name)}에 사진 ${n}장을 넣었어요"></canvas>${spots}<span class="count" aria-live="polite"><b>${n}</b> / ${max}장</span></div></div>`;
}
/** Under the cards: a bar for every day of the month, or the hours of a day. */
function bars() {
  const k = S.pick,
    d = pick.day(),
    at = pick.slots(),
    lens = '<span class="lens" data-live="1"></span>',
    slider = (cls, name, n, now, inner) =>
      `<div class="${cls}" data-g="scrub" role="slider" tabindex="0" aria-label="${name}" aria-valuemin="1" aria-valuemax="${at.length}" aria-valuenow="${n + 1}" aria-valuetext="${now}">${inner}${lens}</div>`,
    left = (x) => `left:${(x * 100).toFixed(2)}%`;
  if (!k.open) {
    const n = pick.monthDays(k.month),
      max = Math.max(...k.days.map((q) => q.ids.length)),
      empty = Array.from({ length: n }, (_, i) => i + 1)
        .filter((i) => !k.days.some((q) => Number(q.key.slice(8, 10)) === i))
        .map((i) => {
          const all = n + (k.days.some((q) => !q.key) ? 1 : 0);
          return `<i class="none" style="${left((i - 0.5) / all)}"></i>`;
        })
        .join("");
    return slider(
      "bars",
      "날짜별 사진 수",
      Math.max(0, k.day),
      `${dayName(d.key)} ${d.ids.length}장`,
      empty +
        k.days
          .map(
            (q, i) =>
              `<i class="${q.ids.some((id) => k.picked.includes(id)) ? "has" : ""}" style="${left(at[i])};--h:${(0.3 + 0.7 * Math.sqrt(q.ids.length / max)).toFixed(2)}"></i>`,
          )
          .join(""),
    );
  }
  const timed = d.ids.every((id) => k.entries.get(id)?.time);
  return `${k.sample ? "" : btn("fold", icon("back", 18) + "날짜", "fold glass", 'aria-label="날짜 고르기로 돌아가기"')}${slider(
    "hours",
    timed ? "찍은 시각" : "사진 차례",
    k.at,
    `${timed ? pick.clock(k.entries.get(d.ids[k.at])?.time) + ", " : ""}${d.ids.length}장 중 ${k.at + 1}번째`,
    d.ids
      .map(
        (id, i) =>
          `<i class="${k.picked.includes(id) ? "has" : ""}" style="${left(at[i])}"></i>`,
      )
      .join("") +
      (timed
        ? [
            [6, "오전 6시"],
            [12, "낮 12시"],
            [18, "오후 6시"],
          ]
            .map(
              ([h, t]) =>
                `<em style="${left(0.02 + (0.96 * h) / 24)}">${t}</em>`,
            )
            .join("")
        : ""),
  )}`;
}
function browse() {
  const k = S.pick,
    { land } = S.size,
    d = pick.day(),
    n = k.picked.length;
  let main;
  if (k.loading && !d)
    main = '<p class="empty" role="status">사진을 찾고 있어요</p>';
  else if (!d) main = noPhotos();
  else {
    const flip = k.view === "flip",
      mark = (at) => (at >= 0 ? badge(at + 1) : '<b class="o"></b>'),
      all = d.ids.every((id) => k.picked.includes(id)),
      step = (n, i, name) =>
        ib(
          "day-step:" + n,
          i,
          name,
          off(!k.days[k.day + n] && !(n < 0 ? k.older : k.newer)),
        ),
      hint = !flip
        ? btn("day-all:" + k.day, all ? "선택 해제" : "모두 선택", "hint")
        : `<span class="hint">${k.open ? `사진 ${d.ids.length}장 · 위로 밀어 추가` : `사진 ${d.ids.length}장 · 눌러서 펼쳐 보기`}</span>`;
    main = `<div class="day"><div><h2>${d.key ? `<label>${dayName(d.key)} ${pick.weekday(d.key)}${icon("down", 16)}<input type="month" data-i="month" value="${k.month}" aria-label="다른 달 보기"></label>` : dayName("")}</h2>${hint}</div>${k.sample ? "" : step(-1, "back", "이전 날") + step(1, "next", "다음 날")}</div>`;
    if (flip) {
      const list = k.open ? d.ids : k.days,
        at = k.open ? k.at : k.day;
      main += `<div class="flip" data-g="pick">${list
        .map((v, i) => {
          if (Math.abs(i - at) > 6) return "";
          const id = k.open
              ? v
              : v.ids.find((x) => !k.picked.includes(x)) || v.ids[0],
            here = i === at,
            m = k.open ? k.picked.indexOf(id) : -1,
            held = k.open
              ? 0
              : v.ids.filter((x) => k.picked.includes(x)).length,
            plates = k.open ? 0 : Math.min(2, v.ids.length - 1),
            name = k.open
              ? k.sample
                ? here
                  ? esc(k.entries.get(id)?.name)
                  : ""
                : pick.clock(k.entries.get(id)?.time)
              : v.key
                ? `${Number(v.key.slice(5, 7))}.${Number(v.key.slice(8))}`
                : dayName("");
          return btn(
            here ? (k.open ? "pick:" + id : "unfold") : "flip:" + i,
            `${'<span class="plate"></span>'.repeat(plates)}<span class="face ${m >= 0 ? "on" : ""}">${img(id)}${k.open ? mark(m) : held ? badge(held) : ""}</span><em>${name}${here ? ` <small>${k.open ? `${i + 1} / ${list.length}` : v.ids.length + "장"}</small>` : ""}</em>`,
            "arc" + (here ? " here" : ""),
            `data-live="1" data-n="${i}" ${here ? `data-p="${esc(id)}"` : ""} data-key="a${k.open ? "p" + esc(v) : "d" + v.key}" ${k.open && here ? pressed(m >= 0) : ""} aria-label="${k.open ? photoLabel(id, m) : `${dayName(v.key)} ${v.ids.length}장${here ? " 펼쳐 보기" : ""}`}"`,
          );
        })
        .join("")}</div>`;
    } else
      main += `<div class="roll ${k.way < 0 ? "before" : ""}" data-live="1" data-g="pick" data-key="g${d.key || "none"}"><div class="cells">${d.ids
        .map((id) => {
          const at = k.picked.indexOf(id);
          return btn(
            "pick:" + id,
            img(id) + mark(at),
            "cell" + (at >= 0 ? " on" : ""),
            `data-p="${esc(id)}" data-key="c${esc(id)}" ${pressed(at >= 0)} aria-label="${photoLabel(id, at)}"`,
          );
        })
        .join("")}</div></div>`;
  }
  const few =
    k.source === "native" && S.access === "limited"
      ? btn(
          "manage",
          "사진 더 허용",
          "txt acc",
          'aria-label="허용한 사진만 보여요. 더 허용하기"',
        )
      : "";
  const plain = k.sample || (!k.days.length && !k.older && !k.newer),
    title = plain
      ? k.sample
        ? "예시 사진"
        : "사진 고르기"
      : `<span class="month">${pick.monthLabel(k.month)} 사진 고르기</span>${btn("albums", `<b>${esc(k.album?.title || "모든 사진")}</b>` + icon("down", 16), "album-btn", 'aria-haspopup="dialog" aria-label="앨범 바꾸기, 지금 ' + esc(k.album?.title || "모든 사진") + '"')}`;
  return `<section class="page browse v-${k.view} ${d ? "" : "bare"} ${land ? "land" : ""}">${head(
    ib("pick-back", "back", "뒤로"),
    title,
    k.days.length && !k.sample
      ? ib("system", "plus", "사진 더 가져오기")
      : undefined,
  )}${dock()}${
    k.days.length
      ? `<div class="mode">${seg(
          [
            ["view:grid", icon("grid", 20) + "모아보기", k.view === "grid"],
            ["view:flip", icon("flip", 20) + "넘겨보기", k.view === "flip"],
          ],
          "사진 보는 방식",
        )}${few}</div>`
      : ""
  }<div class="browse-main">${main}</div><div class="scrub-row">${d && k.view === "flip" ? bars() : ""}</div><div class="cta">${
    S.busy
      ? progress()
      : k.days.length || n
        ? btn(
            "finish",
            n ? (S.adding ? `${n}장 추가하기` : "다음") : "사진을 골라 주세요",
            "pri",
            off(!n),
          )
        : ""
  }</div></section>`;
}
const th = (n, on, label, action) =>
  btn(
    action,
    `<canvas data-t="item|${S.p.items[n].id}" aria-hidden="true"></canvas>`,
    "th" + (on ? " on" : ""),
    `data-key="i${S.p.items[n].id}" aria-label="${label}" ${on ? 'aria-current="true"' : ""}`,
  );
const groundOf = (p) =>
  (isTrim(p) && (p.tint || STYLES[p.theme].card)) ||
  p.background ||
  (isLook2(p) ? STYLES[p.theme].bg : THEMES[p.theme].paper);
const swatch = (a, color, name, on) =>
  btn(
    a,
    `<i style="background:${color}"></i><span>${name}</span>`,
    "sw",
    pressed(on),
  );
const custom = (i, value, on) =>
  `<label class="sw custom ${on ? "on" : ""}"><i></i><span>직접 선택</span><input type="color" data-i="${i}" value="${value}" aria-label="색 직접 고르기"></label>`;
const INKS = {
  "#fffdf8": "하양",
  "#231d1a": "먹",
  "#c9414f": "체리",
  "#c96f4a": "테라코타",
  "#e0ad4a": "머스터드",
  "#7d947a": "세이지",
  "#8fb0c9": "스카이",
  "#2f55a8": "코발트",
};
const ARTS = {
  "#ff4d6d": "빨강",
  "#ffd23f": "노랑",
  "#7aa8ff": "하늘",
  "#2ec98a": "초록",
  "#ff8fb7": "분홍",
};
/** Quick colours that appear after a tap on the background. */
function tones() {
  const list = Object.entries(BACKGROUNDS).slice(1),
    at = Math.max(
      0,
      list.findIndex(([c]) => c === S.p.background),
    ),
    near = [-2, -1, 0, 1, 2].map(
      (k) => list[(at + k + list.length) % list.length],
    );
  return `<div class="tones glass" role="group" aria-label="배경색">${near
    .map(([c, name]) =>
      btn(
        "tone:" + c,
        `<i style="background:${c}"></i>`,
        "",
        `data-key="n${c}" aria-label="${name}" ${pressed(c === S.p.background)}`,
      ),
    )
    .join("")}${ib("sheet:bg", "more", "배경 더 보기")}</div>`;
}
const unsaved = btn("retry-save", "저장 안 됨 · 다시", "txt red");
function edit() {
  const p = S.p,
    foc = S.focus >= 0,
    n = sceneCount(),
    sel = selected(),
    max = p.max || 24;
  const tool = (id, name, i = id, action = "sheet:" + id, attrs = "") =>
    btn(
      action,
      icon(i, 25) + `<span>${name}</span>`,
      S.sheet === id ? "on" : "",
      attrs,
    );
  const tools = foc
    ? tool("text", "문구") +
      tool("frame", "종이") +
      tool("look", "필터") +
      tool("sticker", "스티커") +
      tool("trash", "삭제", "trash", "remove-photo", off(p.items.length < 2))
    : "";
  let row = "";
  if (sel) {
    const inks =
      sel.kind === "text" ? INKS : sel.art === 2 && ART[sel.kind] ? ARTS : null;
    row = `<div class="colors glass">${
      inks
        ? Object.entries(inks)
            .slice(0, S.size.w < 360 ? 4 : 6)
            .map(([c, name]) =>
              btn(
                "color:" + c,
                `<i style="background:${c}"></i>`,
                "",
                `aria-label="${name}" ${pressed(sel.color === c)}`,
              ),
            )
            .join("")
        : `<span>${sel.assetId ? "내 스티커" : stickerName(sel.kind)}</span>`
    }${sel.kind === "text" ? ib("sheet:words", "text", "텍스트 편집") : ""}${ib("sheet:adjust", "tune", "크기와 기울기 조절")}${ib("sticker-remove", "trash", "삭제")}</div>`;
  } else if (foc)
    row = `<div class="strip" role="group" aria-label="사진 바로 가기">${p.items.map((_, i) => th(i, i === S.focus, `${i + 1}번째 사진`, "card:" + i)).join("")}</div>`;
  const over = S.lifting
    ? `<div class="bin glass ${S.binning ? "on" : ""}" data-key="bin">${icon("trash", 22)}<span>${S.binning ? "놓으면 삭제돼요" : "여기로 끌어 삭제"}</span></div>`
    : foc && !S.sheet && !sel
      ? moved(p.items[S.focus])
        ? btn(
            "crop-reset",
            "처음 상태로 되돌리기",
            "how glass",
            'data-key="how"',
          )
        : '<p class="how glass" data-key="how">사진을 움직여 원하는 위치에 맞춰 보세요<br>두 손가락을 벌리거나 오므리면 크기가 바뀌어요</p>'
      : foc || S.sheet || sel
        ? ""
        : S.tones
          ? tones()
          : (p.items.length < max
              ? btn(
                  "add-photos",
                  icon("plus", 20) + `<span>${p.items.length}/${max}</span>`,
                  "float add glass",
                  `data-key="add" aria-label="사진 추가, 지금 ${p.items.length}장, ${max}장까지"`,
                )
              : "") +
            (n > 1
              ? btn(
                  "next-scene",
                  `<span>${S.scene + 1} / ${n}</span>` + icon("next", 18),
                  "float scene glass",
                  'data-key="scene" aria-label="다음 장면 보기"',
                )
              : "");
  const label = foc
    ? `${S.focus + 1}번째 사진 편집. 화살표로 옮기고 더하기, 빼기로 확대해요`
    : `완성본 미리보기, 사진 ${p.items.length}장. 엔터를 누르면 사진이 크게 열려요`;
  const head = foc
    ? `${ib("back", "close", "사진 닫기")}<div class="pair glass">${ib("undo", "undo", "실행 취소", off(!S.undo.length))}${ib("redo", "redo", "다시 실행", off(!S.redo.length))}</div><i></i>${S.saveFailed ? unsaved : `<span class="sub">${S.focus + 1} / ${p.items.length}</span>`}${btn("whole", "완료", "done glass")}`
    : `${ib("back", "home", "홈으로")}<i></i>${S.saveFailed ? unsaved : ""}${ib("undo", "undo", "실행 취소", off(!S.undo.length))}${ib("redo", "redo", "다시 실행", off(!S.redo.length))}${ib("sheet:photos", "photos", "사진 순서와 삭제")}${ib("style", "layout", "모양과 비율")}`;
  const foot = foc
    ? `${row}<div class="tools glass" role="group" aria-label="이 사진 꾸미기">${tools}</div>`
    : `${sel ? `<div class="picked">${row}</div>` : kit()}<div class="kit-go">${
        S.busy && S.sheet !== "out"
          ? progress()
          : btn("make:video", icon("film", 21) + "영상", "line") +
            btn("make:image", icon("save", 21) + "사진 저장", "pri")
      }</div>`;
  return `<section class="page edit ${foc ? "one" : ""} ${S.size.land ? "land" : ""} ${S.sheet && !["out"].includes(S.sheet) ? "sheeted t-" + S.sheet : ""}"><header class="head"><h1 tabindex="-1" class="sr">${esc(p.title)}</h1>${head}</header><div class="stage"><canvas data-t="stage" data-g="stage" data-project="${p.id}" class="fill" tabindex="0" role="application" aria-roledescription="편집 화면" aria-label="${label}"></canvas>${over}</div><div class="foot" ${S.sheet ? "inert" : ""}>${foot}</div></section>`;
}
/* ---- the tools under the whole piece ----
   Four rows, one of them always open: a tap changes the piece at once. */
const KIT = { theme: "프레임", bg: "배경", sticker: "스티커", look: "필터" };
/** The papers this piece can have, and whether it has none. */
function prints(p) {
  const name = (t) => STYLES[t].name;
  if (!isLook2(p))
    return themesFor(p).map((t) => ({
      a: "theme:" + t,
      t: "theme|" + t,
      w: 41,
      h: 64,
      name: THEMES[t].name,
      on: p.theme === t,
    }));
  if (hasLine(p)) {
    const mount = p.motion === "booth" && p.theme === "check",
      papers = ["classic", "cut", "noir"],
      [a, b] = RATIOS[p.ratio];
    if (!mount && !papers.includes(p.theme)) papers.unshift(p.theme);
    return ["mount", ...papers].map((t) => ({
      a: "theme:" + t,
      t: "dress|" + t,
      w: Math.min(58, Math.round((64 * a) / b)),
      h: 64,
      name: { mount: "체크 액자", noir: "흑백" }[t] || name(t),
      on: t === "mount" ? mount : p.theme === t && !mount,
    }));
  }
  const strip = isCut(p),
    bare = !strip && p.items.every((i) => !i.frame),
    list = themesFor(p).map((t) => ({
      a: "theme:" + t,
      t: "print|" + t,
      w: 58,
      h: 64,
      name: name(t),
      on: !bare && p.theme === t,
    }));
  if (!strip)
    list.push({
      a: "frame:0",
      t: "print|",
      w: 58,
      h: 64,
      name: "사진만",
      on: bare,
    });
  return list;
}
function kit() {
  const p = S.p,
    look2 = isLook2(p),
    // Four large photos cover the page, so there is no background to choose.
    tabs = Object.entries(KIT).filter(
      ([id]) => id !== "bg" || !(look2 && isFull(p)),
    ),
    on = tabs.some(([id]) => id === S.kit) ? S.kit : "theme",
    it = (a, inner, name, state = "", cls = "") =>
      btn(a, `<span>${inner}</span><em>${name}</em>`, cls, state),
    pic = ({ a, t, w, h, name, on }) => it(a, cv(t, w, h), name, pressed(on));
  let row;
  if (on === "theme") {
    const list = prints(p),
      bare = p.items.every((i) => !i.frame) && !isCut(p);
    row =
      look2 && S.tinting && !bare
        ? it("tints", icon("back"), "프레임") + tints(p.tint || "")
        : (look2
            ? bare
              ? ""
              : it("tints", '<i class="wheel"></i>', "색")
            : it("new-look", icon("shuffle"), "새 디자인")) +
          list.map(pic).join("");
  } else if (on === "bg") {
    const now = p.pattern || (look2 && STYLES[p.theme].pattern) || "",
      plain = now !== "none" && now !== "photo";
    row =
      (look2
        ? it(
            "no-ground",
            '<i class="none"></i>',
            "없음",
            pressed(now === "none"),
            "round",
          ) +
          it(
            "own-ground",
            icon("picture"),
            "내 사진",
            pressed(now === "photo"),
            "round",
          )
        : "") +
      it("sheet:bg", icon("more"), look2 ? "색·무늬" : "모든 색", "", "round") +
      Object.entries(BACKGROUNDS)
        .map(([v, name]) =>
          it(
            "paint:" + v,
            `<i style="background:${v || (look2 ? STYLES[p.theme].bg : THEMES[p.theme].paper)}"></i>`,
            name,
            pressed(plain && (p.background || "") === v),
            "round",
          ),
        )
        .join("");
  } else if (on === "sticker")
    row =
      it("words", "<b>Aa</b>", "글씨") +
      it("own-sticker", icon("picture"), "내 이미지") +
      it("sheet:sticker", icon("more"), "모두 보기") +
      (SHELVES[S.shelf] || SHELVES.euro).ids
        .slice(0, 16)
        .map((id) =>
          it("stick:" + id, cv("art|" + id, 48, 48), stickerName(id)),
        )
        .join("");
  else {
    const same = p.items.map((i) => i.filter || (look2 ? defaultLook(p) : ""));
    row = Object.entries(LOOKS)
      .map(([id, l]) =>
        pic({
          a: "look:" + id,
          t: "look|" + id,
          w: 58,
          h: 64,
          name: l.name,
          on: same.every((v) => v === id),
        }),
      )
      .join("");
  }
  return `<div class="kit-tabs" role="group" aria-label="꾸미기">${tabs
    .map(([id, name]) => btn("kit:" + id, name, "", pressed(on === id)))
    .join(
      "",
    )}</div><div class="kit-row" data-key="kit-${on}${on === "theme" && S.tinting ? "-tint" : ""}" role="group" aria-label="${KIT[on]}">${row}</div>`;
}
const moved = ({ crop }) => crop.zoom !== 1 || !!crop.x || !!crop.y;
function library() {
  const items = S.projects
    .map(
      (p) =>
        `<article data-key="l${p.id}">${btn("open:" + p.id, p.thumbnail ? `<img src="${S.url(p.thumbnail)}" alt="" style="aspect-ratio:${r(p)}" draggable="false">` : `<span class="blank" style="aspect-ratio:${r(p)}"></span>`, "open", `aria-label="${esc(p.title)} 열기"`)}<div class="info"><div><h2>${esc(p.title)}</h2><p>${p.sample ? "예시 · " : ""}${p.items.length}장 · ${when(p.updatedAt)}</p></div>${ib("menu:" + p.id, "more", `${esc(p.title)} 메뉴`)}</div></article>`,
    )
    .join("");
  return `<section class="page library">${top("보관함")}${
    S.projects.length
      ? `<div class="works"><div>${items}</div></div>`
      : '<div class="empty"><p>아직 만든 작업이 없어요</p>${btn("go:home", "템플릿 고르기", "line")}</div>'
  }${tabs("library")}</section>`;
}
function settings() {
  const row = (a, i, t, v = "", attrs = "") =>
    btn(
      a,
      `${icon(i, 22)}<span>${t}</span><small>${v}</small>${icon("next", 16)}`,
      "",
      attrs,
    );
  const access =
    {
      granted: "전체 허용",
      limited: "선택한 사진만",
      denied: "꺼짐",
      prompt: "아직 묻지 않음",
    }[S.access] || "";
  return `<section class="page settings">${top("설정")}<div class="groups">${isNative() ? `<div class="glass">${row("open-settings", "picture", "사진 접근", access)}</div>` : ""}<div class="glass">${row("help", "help", "사용법 보기")}</div><div class="glass">${row("backup", "library", "백업하기", S.projects.length ? "" : "작업 없음", off(!S.projects.length))}${row("restore", "undo", "복원하기")}</div><div class="glass">${isNative() || globalThis.STACK_PORTABLE ? "" : row("install", "share", "홈 화면에 추가")}${row("mail", "mail", "문의하기")}${row("go:privacy", "words", "개인정보 처리방침")}</div><p class="about">사진은 이 기기 밖으로 나가지 않아요<br>Stack 1.4.0</p></div>${tabs("settings")}</section>`;
}
/** The guide: what to do, played above and told below. */
function help() {
  const [title, lines] = guide.LESSONS[S.lesson],
    last = S.lesson === guide.LESSONS.length - 1;
  return `<section class="page help">${head(ib("help-close", "close", "닫기"), "사용법")}<div class="lesson"><canvas data-t="lesson" class="fill" role="img" aria-label="${title}"></canvas></div><div class="lesson-text" data-key="lesson${S.lesson}"><p class="step" aria-label="${guide.LESSONS.length}단계 중 ${S.lesson + 1}단계">${guide.LESSONS.map((_, i) => `<i class="${i === S.lesson ? "on" : ""}"></i>`).join("")}</p>${S.lessonDone ? btn("lesson-again", icon("play", 16) + "다시 재생", "txt again") : ""}<h2 tabindex="-1">${title}</h2><ul>${lines.map((t) => `<li>${t}</li>`).join("")}</ul></div><div class="lesson-nav">${S.lesson ? btn("lesson:-1", "이전", "line") : ""}${last ? btn("help-start", "시작하기", "pri") : btn("lesson:1", "다음", "pri")}</div></section>`;
}
/** Who runs the app; the same as on the support page. */
export const MAIL = "yongju5138@gmail.com";
const OWNER = "Yongju Hong";
const privacy = () =>
  `<section class="page privacy">${head(ib("go:settings", "back", "뒤로"), "개인정보 처리방침")}<div class="copy" tabindex="0" role="region" aria-label="개인정보 처리방침 본문"><h2>사진과 작업</h2><p>직접 고른 사진과 편집 내용은 이 기기의 앱 저장소에 저장돼요. 사진 원본과 촬영일은 바꾸지 않고, 사진을 서버로 보내지 않아요.</p>${isNative() ? "<h2>사진 접근 권한</h2><p>‘날짜별로 보기’를 고를 때만 사진 접근을 요청해요. 화면에 보이는 날짜의 작은 이미지를 기기 안에서 읽고, 고른 사진의 원본만 앱에 복사해요. 완성한 사진이나 영상을 사진 앱에 저장할 때는 사진 추가 권한이 필요해요. 권한은 iPhone 설정에서 언제든 바꿀 수 있어요.</p>" : ""}<h2>외부 전송</h2><p>앱을 설치하거나 업데이트할 때 앱 파일만 내려받아요. 광고, 분석, 추적 도구와 계정이 없어요. 공유를 고르면 기기의 공유 기능이 선택한 앱으로 파일을 전달해요.</p><h2>저장과 삭제</h2><p>보관함에서 작업을 삭제할 수 있어요. 다른 작업에서 쓰지 않는 사진 사본도 함께 지워져요. 앱이나 브라우저 데이터를 지우면 작업도 사라질 수 있으니 백업 파일을 따로 보관해 주세요. 운영자는 기기에 있는 사진과 작업을 보거나 복구할 수 없어요.</p><h2>문의</h2><p>${OWNER} · <a href="mailto:${MAIL}">${MAIL}</a></p><h2>예시 사진과 글꼴</h2><p>예시 사진은 앱에 함께 들어 있는 이미지예요. 글꼴은 대부분 SIL Open Font License로 공개된 것이에요. Pretendard, 나눔손글씨 펜, Gaegu, Jua, Gamja Flower, Do Hyeon, Playfair Display, Cormorant, Great Vibes, Dancing Script, Pacifico, Caveat, Lilita One, Monoton을 써요. Yellowtail은 Apache License 2.0이에요.</p></div></section>`;

/* ---- sheets ---- */
/** How the page is laid out, side by side in one sheet. */
export const STYLE_TABS = { layout: "모양", ratio: "비율", frame: "프레임" };
/** Photos shown in the outline of a layout. */
const WIRES = {
  stack: 3,
  cover: 3,
  booth: 4,
  full: 4,
  tall: 4,
  step: 4,
  cuts: 4,
  grid: 4,
  cascade: 5,
};
const styleBar = () =>
  `<div class="grip" data-g="sheet"><i class="grab"></i><div class="sheet-head"><h2 tabindex="-1" class="sr">모양과 비율</h2><div class="tabbed" role="group" aria-label="모양과 비율">${Object.entries(
    STYLE_TABS,
  )
    // Only pieces in the first look have a frame apart from their paper.
    .filter(([id]) => id !== "frame" || !isLook2(S.p))
    .map(([id, name]) => btn("tab:" + id, name, "", pressed(S.sheet === id)))
    .join("")}</div>${ib("shut", "close", "닫기")}</div></div>`;
const bar = (title, right = "", tag = "") =>
  `<div class="grip" data-g="sheet"><i class="grab"></i><div class="sheet-head"><h2 tabindex="-1">${title}</h2>${tag ? `<span class="tag">${tag}</span>` : ""}<i></i>${right}${ib("shut", "close", "닫기")}</div></div>`;
const thumbs = (list) =>
  `<div class="thumbs">${list
    .map(({ a, t, w, h, name, on }) =>
      btn(a, `<span>${cv(t, w, h)}</span>${name}`, "", pressed(on)),
    )
    .join("")}</div>`;
const iconRow = (list) =>
  `<div class="icons">${list.map(([a, i, label]) => ib(a, i, label)).join("")}</div>`;
const fontRow = (action, on) =>
  `<div class="fonts" role="group" aria-label="글꼴">${Object.entries(FONTS)
    .map(([id, f]) =>
      btn(
        action + ":" + id,
        f.name,
        "",
        `${pressed(on === id)} style="font-family:${f.family},${f.ko || "StackUI"};font-weight:${f.weight || 400}"`,
      ),
    )
    .join("")}</div>`;
const inkRow = (on) =>
  `<div class="swatches slim">${Object.entries(INKS)
    .map(([c, name]) => swatch("color:" + c, c, name, on === c))
    .join("")}${custom("ink", on, !INKS[on])}</div>`;
/** Colours for the paper; the first one is the paper's own. */
const tints = (now, idle) => {
  const { cards, card } = STYLES[S.p.theme],
    own = cards?.[0] || card;
  return `<div class="swatches slim ${idle ? "idle" : ""}" ${idle ? "inert" : ""}>${swatch("tint:", own, "기본", !now)}${Object.entries(
    TINTS,
  )
    .map(([c, name]) => swatch("tint:" + c, c, name, now === c))
    .join("")}${custom("tint", now || own, now && !TINTS[now])}</div>`;
};
function low() {
  const p = S.p,
    foc = S.focus >= 0,
    N = p.items.length,
    look2 = isLook2(p),
    scope = foc ? [p.items[S.focus]] : p.items,
    same = (fn) =>
      scope.every((i) => fn(i) === fn(scope[0])) ? fn(scope[0]) : null,
    tag = foc ? "이 사진만" : "사진 전체",
    all = foc && N > 1 ? btn("apply-all", "전체에 적용", "txt acc") : "",
    item = scope[0],
    strip = isCut(p),
    sel = selected();
  switch (S.sheet) {
    case "photos": {
      const at = Math.min(S.photo, N - 1),
        max = p.max || 24;
      return [
        `사진 ${N}장`,
        `<div class="reel">${
          N < max
            ? btn("add-photos", icon("plus") + "<span>추가</span>", "add")
            : ""
        }${p.items
          .map(
            (q, i) =>
              `<div class="cut ${i === at ? "on" : ""}" data-key="i${q.id}">${btn("photo:" + i, `<canvas data-t="item|${q.id}" aria-hidden="true"></canvas>`, "", `aria-label="${i + 1}번째 사진" ${i === at ? 'aria-current="true"' : ""}`)}${N > 1 ? btn("remove-photo:" + i, icon("close", 14), "x", `aria-label="${i + 1}번째 사진 삭제"`) : ""}</div>`,
          )
          .join(
            "",
          )}</div><div class="order"><span>${at + 1}번째 사진</span>${ib("move:-1", "back", "앞 순서로", off(!at))}${ib("move:1", "next", "뒤 순서로", off(at === N - 1))}${ib("card:" + at, "expand", "크게 열기")}</div>`,
        max < 24 ? btn("more-room", "24장까지 늘리기", "txt acc") : "",
      ];
    }
    case "layout": {
      const lean = p.tilt ?? 1;
      return [
        "모양",
        thumbs(
          (look2
            ? MODES_SHOWN.includes(p.motion) || FOURS[p.motion]
              ? MODES_SHOWN
              : [p.motion, ...MODES_SHOWN]
            : OLD_MODES
          ).map((m) => ({
            a: "motion:" + m,
            t: look2
              ? `wire|${m === "full" && FOURS[p.motion] ? p.motion : m}|${WIRES[m] || 6}`
              : "layout|" + m,
            w: 50,
            h: 72,
            name: MODES[m],
            on: p.motion === m || (m === "full" && !!FOURS[p.motion]),
          })),
        ) +
          `<div class="both">${
            FOURS[p.motion] && look2
              ? seg(
                  Object.entries(FOURS)
                    // The small prints only for pieces that are one already.
                    .filter(
                      ([m]) => ["tall", "full"].includes(m) || p.motion === m,
                    )
                    .map(([m, name]) => ["motion:" + m, name, p.motion === m]),
                  "네 컷 모양",
                ) +
                (isFull(p)
                  ? ""
                  : ib(
                      "tilt:" + (lean < 0.5 ? 1 : 0),
                      "align",
                      "반듯하게",
                      pressed(lean < 0.5),
                      "glass",
                    ))
              : look2 && p.motion !== "strip"
                ? seg(
                    [
                      ["tilt:0", "반듯하게", lean < 0.5],
                      ["tilt:1", "자연스럽게", lean >= 0.5 && lean < 1.6],
                      ["tilt:2", "자유롭게", lean >= 1.6],
                    ],
                    "기울기",
                  )
                : ""
          }${
            N > 1 && !["grid", "strip"].includes(p.motion) && !FOURS[p.motion]
              ? ib("shuffle", "shuffle", "사진 배치 섞기", "", "glass")
              : ""
          }</div>`,
      ];
    }
    case "ratio":
      if (isTrim(p))
        return [
          "비율",
          `<p class="note gap">배경이 없어서 사진 크기에 맞춰 저장돼요</p>${btn("ground:color", "배경 켜고 비율 고르기", "txt acc")}`,
        ];
      return [
        "비율",
        thumbs(
          Object.entries({
            "9:16": ["스토리", 54],
            "2:3": ["인화지", 64],
            "4:5": ["피드", 77],
            "1:1": ["정사각", 96],
          }).map(([id, [name, w]]) => ({
            a: "ratio:" + id,
            t: "ratio|" + id,
            w,
            h: 96,
            name: `${name} ${id}`,
            on: p.ratio === id,
          })),
        ).replace('class="thumbs"', 'class="thumbs ratios"'),
      ];
    case "bg": {
      if (look2 && isFull(p))
        return [
          "배경",
          `<p class="note">이 네 컷은 화면 전체가 종이예요. 종이 색을 골라 보세요</p>${tints(p.tint || "")}`,
        ];
      const c = groundOf(p),
        now = p.pattern || (look2 && STYLES[p.theme].pattern) || "";
      const kind = now === "none" || now === "photo" ? now : "color",
        kinds = look2
          ? seg(
              [
                ["ground:none", "없음", kind === "none"],
                ["ground:color", "색과 무늬", kind === "color"],
                ["ground:photo", "내 사진", kind === "photo"],
              ],
              "배경 종류",
            )
          : "";
      if (kind === "none")
        return [
          "배경",
          `${kinds}<p class="note gap">배경 없이 반듯한 사진만 저장돼요</p>`,
        ];
      if (kind === "photo") {
        const back = backOf(p),
          ids = [...new Set([p.back, ...p.items.map((i) => i.assetId)])].filter(
            Boolean,
          );
        return [
          "배경",
          `${kinds}<div class="papers backs">${btn("back-file", `<span class="from">${icon("picture")}</span>사진첩`, "", 'aria-label="사진첩에서 배경 사진 고르기"')}${ids
            .map((id, n) =>
              btn(
                "behind:" + id,
                `<span>${cv("back|" + id, 52, 64)}</span>`,
                "",
                `aria-label="${n + 1}번째 사진을 배경으로" ${pressed(back === id)}`,
              ),
            )
            .join("")}</div>${seg(
            [
              ["clear:0", "흐리게", !p.clear],
              ["clear:1", "선명하게", !!p.clear],
            ],
            "배경 사진 보기",
          )}`,
        ];
      }
      return [
        "배경",
        `${kinds}<div class="swatches">${Object.entries(BACKGROUNDS)
          .map(([v, name]) =>
            swatch(
              "background:" + v,
              v || (look2 ? STYLES[p.theme].bg : THEMES[p.theme].paper),
              name,
              (p.background || "") === v,
            ),
          )
          .join(
            "",
          )}${custom("ground", c, p.background && !(p.background in BACKGROUNDS))}</div>${
          look2
            ? `<div class="papers">${Object.entries(PATTERNS)
                .filter(([id]) => id !== "none" && id !== "photo")
                .map(([id, name]) =>
                  btn(
                    "pattern:" + id,
                    `<span>${cv("paper|" + id, 64, 40)}</span>${name}`,
                    "",
                    pressed(now === id),
                  ),
                )
                .join("")}</div>`
            : ""
        }`,
      ];
    }
    case "frame": {
      const on = same((i) => i.frame),
        tint = foc && !strip ? item.tint || p.tint || "" : p.tint || "";
      return [
        look2 ? "종이" : "프레임",
        (strip
          ? '<p class="note">사진이 종이 한 장에 함께 담겨요. 종이 색을 골라 보세요</p>'
          : seg(
              [
                ["frame:1", "필름 카드", on === true],
                ["frame:0", "사진만", on === false],
              ],
              "프레임",
            )) +
          (look2
            ? tints(tint, on === false && !strip)
            : `<div class="note-row"><p class="note">프레임 색은 새 디자인에서 바꿀 수 있어요</p>${btn("new-look", "새 디자인으로 바꾸기", "txt acc")}</div>`),
        all,
        tag,
      ];
    }
    case "look": {
      const on = same((i) => i.filter || (look2 ? defaultLook(p) : ""));
      return [
        "필터",
        thumbs(
          Object.entries(LOOKS).map(([id, l]) => ({
            a: "look:" + id,
            t: "look|" + id,
            w: 62,
            h: 74,
            name: l.name,
            on: on === id,
          })),
        ).replace('class="thumbs"', 'class="thumbs even"'),
        all,
        tag,
      ];
    }
    case "text": {
      if (hasLine(p))
        return [
          "종이 문구",
          `<input type="text" data-i="caption" data-key="line" aria-label="종이에 적을 문구" maxlength="40" value="${esc(p.line || "")}" placeholder="종이에 적을 문구 (선택)" autocomplete="off" enterkeyhint="done">${fontRow("font", p.font)}`,
          "",
          "사진 전체",
        ];
      const hidden = !item.frame && !strip;
      return [
        "문구",
        `<input type="text" data-i="caption" data-key="caption-${item.id}" aria-label="사진 아래 문구" maxlength="40" value="${esc(captionFor(p, item))}" placeholder="문구 입력" autocomplete="off" enterkeyhint="done">${fontRow("font", fontFor(p, item))}`,
        hidden
          ? btn("frame:1", "종이를 켜면 보여요", "txt acc")
          : N > 1
            ? btn("caption-all", "전체에 적용", "txt acc")
            : "",
        "",
      ];
    }
    case "words": {
      if (sel?.kind !== "text") return null;
      return [
        "텍스트",
        `<input type="text" data-i="words" data-key="words-${sel.id}" aria-label="넣을 글자" maxlength="60" value="${esc(sel.text)}" placeholder="텍스트 입력" autocomplete="off" enterkeyhint="done">${fontRow("words-font", sel.font)}<div class="chips" role="group" aria-label="모양">${Object.entries(
          TEXT_STYLES,
        )
          .map(([id, name]) =>
            btn("words-style:" + id, name, "", pressed(sel.style === id)),
          )
          .join("")}</div>${inkRow(sel.color)}`,
        "",
      ];
    }
    case "sticker":
      return [
        "스티커",
        `${seg(
          [
            ...Object.entries(SHELVES).map(([id, s]) => [
              "shelf:" + id,
              s.name,
              S.shelf === id,
            ]),
            ["shelf:mine", "내 이미지", S.shelf === "mine"],
          ],
          "스티커 종류",
        )}${
          S.shelf === "mine"
            ? `<div class="mine">${btn("sticker-file", icon("picture") + "<span>사진에서 가져오기</span>", "line")}${btn("sticker-paste", icon("paste") + "<span>복사한 이미지 붙여넣기</span>", "line")}</div>`
            : `<div class="shelf" data-key="shelf-${S.shelf}">${SHELVES[S.shelf].ids.map((id) => btn("sticker-add:" + id, cv("art|" + id, 56, 56), "", `aria-label="${stickerName(id)} 붙이기"`)).join("")}</div>`
        }`,
        !foc && p.decoration && p.decoration !== "none"
          ? btn("no-decoration", "이전 장식 삭제", "txt acc")
          : "",
        foc ? "이 사진만" : "사진 전체",
      ];
    case "adjust":
      // Moving is done with the finger, on the piece itself.
      return sel
        ? [
            "크기와 기울기",
            iconRow([
              ["scale:0.9", "minus", "작게"],
              ["scale:1.1", "plus", "크게"],
              ["turn:-0.2", "left", "왼쪽으로 돌리기"],
              ["turn:0.2", "right", "오른쪽으로 돌리기"],
            ]),
            btn("sticker-remove", "삭제", "txt red"),
          ]
        : null;
  }
  return null;
}
const OLD_MODES = ["scatter", "stack", "grid", "strip"];
function output() {
  const o = S.out,
    video = o.kind === "video",
    ready = !S.busy && !o.error && o.files.length,
    n = sceneCount(),
    many = o.files.length > 1,
    shown = o.all ? o.files : [o.files[o.scene]].filter(Boolean),
    label = "저장될 결과",
    odd = video && ready && !o.files[0].name.endsWith(".mp4");
  const title = o.error
    ? "만들지 못했어요"
    : ready
      ? "완성됐어요"
      : "만드는 중";
  // The preview stays under the video, which shows once it really plays.
  const loop = `<canvas data-t="loop" data-key="loop" ${ready ? 'aria-hidden="true"' : 'role="img" aria-label="미리보기"'}></canvas>`;
  const view = ready
    ? video
      ? `${loop}<video data-key="v${o.files[0].url}" class="${o.playing ? "on" : ""}" src="${o.files[0].url}" autoplay muted loop playsinline preload="auto" aria-label="${label}"></video>`
      : `<div class="shots ${shown.length > 1 ? "many" : ""}">${shown.map((f, i) => `<img src="${f.url}" alt="${label} ${i + 1}">`).join("")}</div>`
    : loop;
  let foot;
  if (o.error)
    foot = `<p class="note center">${esc(o.error)}</p>${btn("make:" + o.kind, "다시 만들기", "pri")}${video ? btn("make:image", "사진으로 저장", "txt wide") : ""}`;
  else {
    const row = video
      ? seg(
          [
            ["speed:0.5", "느리게", S.p.speed < 1],
            ["speed:1", "보통", S.p.speed === 1],
            ["speed:1.5", "빠르게", S.p.speed > 1],
          ],
          "빠르기",
        )
      : n > 1
        ? seg(
            [
              ["scope:all", `${n}장 모두`, o.all],
              ["scope:one", "이 장면만", !o.all],
            ],
            "저장할 장면",
          )
        : "";
    const note =
      S.busy?.note ||
      (odd
        ? "이 브라우저에서 만든 영상은 일부 앱에서 열리지 않을 수 있어요"
        : "");
    foot = `<div class="out-row">${row}</div>${note ? `<p class="note center">${note}</p>` : ""}${
      S.busy
        ? progress()
        : o.canShare
          ? btn("share", icon("share", 22) + "공유하기", "pri with") +
            (isNative() ? "" : btn("download", "파일로 저장", "txt wide"))
          : btn(
              "download",
              many && o.all ? `${shown.length}장 저장` : "저장",
              "pri",
            )
    }`;
  }
  return `${bar(title)}${seg(
    [
      ["kind:video", icon("film", 20) + "영상", video],
      ["kind:image", icon("picture", 20) + "사진", !video],
    ],
    "저장 형식",
  )}<div class="out-view" style="--r:${r(S.p)}">${view}</div>${foot}`;
}
function modal() {
  if (S.sheet === "out") return output();
  if (S.sheet === "albums") {
    const k = S.pick,
      row = (id, name, note, cover) => {
        const on = (k.album?.id || "") === id;
        return btn(
          "album:" + id,
          `<span class="cover">${cover ? img(cover) : icon("photos")}</span><span><b>${esc(name)}</b><small>${note}</small></span>${on ? icon("check") : ""}`,
          "album",
          `data-key="al${esc(id)}" ${pressed(on)}`,
        );
      };
    return `${bar("앨범")}<div class="albums">${row("", "모든 사진", k.source === "native" ? "사진 보관함 전체" : `가져온 사진 ${pick.webPhotos().length}장`, k.days.length && !k.album ? k.days.at(-1).ids[0] : "")}${k.albums.map((a) => row(a.id, a.title, a.count + "장", a.cover)).join("")}</div>`;
  }
  if (S.sheet === "wait")
    return `<div class="wait" role="status"><h2 tabindex="-1">${esc(S.busy?.note || "")}</h2><span class="spin" aria-hidden="true"></span></div>`;
  if (S.sheet === "menu")
    return `${bar(esc(S.projects.find((p) => p.id === S.menu)?.title))}${btn("rename:" + S.menu, icon("text") + "이름 바꾸기", "item")}${btn("delete:" + S.menu, icon("trash") + "삭제", "item red")}`;
  return "";
}
const pages = { intro, home, browse, edit, library, settings, help, privacy };
export function screen() {
  const small = size(),
    dim = MODAL.includes(S.sheet);
  let html = `<div class="view ${small}" data-key="v-${S.route}" ${dim || S.peek || S.tour ? "inert" : ""}>${pages[S.route]()}</div>`;
  if (dim)
    html += `<button type="button" class="dim" data-key="dim" data-a="shut" tabindex="-1" aria-hidden="true"></button><div class="sheet modal ${S.sheet} ${small}" data-key="s-${S.sheet}" role="dialog" aria-modal="true">${modal()}</div>`;
  else if (S.sheet && S.route === "edit") {
    const q = low();
    if (q)
      html += `<div class="sheet low t-${S.sheet} ${small} ${S.size.land ? "land" : ""}" data-key="low" role="dialog" aria-label="${q[0]}">${S.focus < 0 && STYLE_TABS[S.sheet] ? styleBar() : bar(q[0], q[2], q[3])}<div class="body" data-key="b-${S.sheet}">${q[1]}${S.focus < 0 && STYLE_TABS[S.sheet] && q[2] ? `<div class="extra">${q[2]}</div>` : ""}</div></div>`;
  }
  if (S.peek)
    html += `<div class="peek" data-key="peek" role="dialog" aria-modal="true" aria-label="사진 크게 보기" data-a="unpeek"><img src="${S.peek.src}" alt="크게 본 사진"><div>${S.peek.id ? btn("peek-pick", S.pick?.picked.includes(S.peek.id) ? "빼기" : "담기", "pri") : ""}${btn("unpeek", "닫기", "line")}</div></div>`;
  return html + guide.view();
}
