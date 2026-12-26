import { S } from "./state.js";
import {
  STYLES,
  LOOKS,
  MODES,
  BACKGROUNDS,
  PATTERNS,
  TINTS,
  THEMES,
  RATIOS,
  timeline,
  isLook2,
  defaultLook,
  captionFor,
  fontFor,
} from "./core.js";
import { icon, inkDrop, pageShape, themeCard } from "./icons.js";
import { FONTS } from "./fonts.js";
import { ART, SHELVES, TEXT_STYLES, stickerName } from "./stickers.js";
import { TEMPLATES } from "./templates.js";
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
const r = (p) => RATIOS[p.ratio][0] / RATIOS[p.ratio][1];

function progress() {
  const n = Math.round((S.busy.progress || 0) * 100),
    label = `${S.busy.kind === "import" ? "사진을 가져오는 중" : "만드는 중"} ${n}%`;
  return `<div class="making"><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}" aria-label="${label}"><i style="transform:scaleX(${n / 100})"></i><b>${label}</b></div>${btn("cancel", "취소", "line")}</div>`;
}
/* ---- pages ---- */
function intro() {
  return `<section class="page intro"><canvas data-t="reel" class="fill" role="img" aria-label="템플릿을 고르고, 날짜별로 사진을 담고, 꾸며서 완성하는 소개 영상"></canvas>${
    S.introDone
      ? `<div class="intro-end">${btn("start", "시작하기", "pri")}</div>`
      : `<div class="story" aria-hidden="true">${SCENES.map((_, i) => `<span class="${i < S.introScene ? "past" : i === S.introScene ? "on" : ""}"><i data-live="1"></i></span>`).join("")}</div><p class="sr" aria-live="polite">${LINES[S.introScene]}</p>${btn("story:-1", "", "side left", 'aria-label="앞 장면"')}${btn("story:1", "", "side right", 'aria-label="다음 장면"')}${btn("skip", "건너뛰기", "txt skip-intro glass")}`
  }</section>`;
}
function home() {
  const t = TEMPLATES[S.tpl],
    last = S.projects[0];
  const cards = TEMPLATES.map((q, n) =>
    Math.abs(n - S.tpl) > 2
      ? ""
      : btn(
          n === S.tpl ? "use" : "tpl:" + n,
          `<canvas data-t="tpl|${q.id}" aria-hidden="true"></canvas>`,
          "tpl",
          `data-live="1" data-n="${n}" data-key="t${q.id}" aria-label="${q.name}, 사진 ${q.max}장까지${n === S.tpl ? ". 이 템플릿으로 시작" : ""}"`,
        ),
  ).join("");
  return `<section class="page home ${S.size.land ? "land" : ""}">${head(ib("go:library", "library", "보관함"), '<span class="word">Stack</span>', ib("go:settings", "settings", "설정"))}<div class="tpls" data-g="tpl">${cards}</div><div class="about-tpl" aria-live="polite"><h2 class="name">${t.name}</h2><p>${t.line}<span>사진 ${t.max}장</span></p></div><div class="pips" aria-hidden="true">${TEMPLATES.map((_, n) => `<i class="${n === S.tpl ? "on" : ""}"></i>`).join("")}</div><div class="cta">${
    last
      ? btn(
          "open:" + last.id,
          `${last.thumbnail ? `<img src="${S.url(last.thumbnail)}" alt="">` : icon("photos")}<span>이어서</span>`,
          "resume glass",
          `aria-label="최근 작업 ${esc(last.title)} 이어서 만들기"`,
        )
      : ""
  }${btn("use", "이걸로 만들기", "pri")}</div></section>`;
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
  return `${dayName(a?.date)} ${a?.time ? pick.clock(a.time) : ""} 사진${n >= 0 ? `, ${n + 1}번째로 담음` : ""}`;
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
  return `<div class="ways">${any ? "" : "<h2>어떤 사진을 담을까요?</h2>"}${
    native && S.access === "denied"
      ? `<p class="note">사진 접근이 꺼져 있어요. 날짜별로 보려면 설정에서 켜 주세요. 켜지 않아도 보관함에서 직접 고를 수 있어요.</p>${btn("open-settings", "설정 열기", "line")}`
      : native && S.access === "prompt"
        ? way(
            "by-date",
            "calendar",
            "날짜별로 넘겨 보기",
            "사진 접근을 한 번 물어봐요",
          )
        : ""
  }${way("system", "picture", "사진 보관함에서 가져오기", "고른 사진만 받아서 날짜별로 정리해요")}${S.adding ? "" : way("sample", "sample", "예시 사진으로 해 보기", "내 사진과 섞이지 않아요")}</div>`;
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
                  `data-key="s${esc(k.picked[at])}" aria-label="${at + 1}번째 사진 빼기" style="left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;transform:translate(-50%,-50%) rotate(${q.angle}rad)"`,
                );
          })
          .join("")
      : "";
  return `<div class="dock"><div class="draft"><canvas data-t="draft" class="fill" role="img" aria-label="${esc(name)}에 사진 ${n}장을 담았어요"></canvas>${spots}</div></div>`;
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
  return `${k.sample ? "" : btn("fold", icon("back", 20) + "날짜", "fold glass", 'aria-label="날짜 고르기로 돌아가기"')}${slider(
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
        ? btn("day-all:" + k.day, all ? "모두 빼기" : "모두 담기", "hint")
        : `<span class="hint">${k.open ? "위로 밀어 담기" : "눌러서 펼치기"}</span>`;
    main = `<div class="day"><h2>${d.key ? `${Number(d.key.slice(8, 10))}일 <small>${pick.weekday(d.key)}</small>` : dayName("")}</h2>${hint}${k.sample ? "" : step(-1, "back", "이전 날") + step(1, "next", "다음 날")}</div>`;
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
                ? esc(k.entries.get(id)?.name)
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
    name = S.adding ? S.p.title : TEMPLATES[S.tpl].name,
    held = (S.adding ? S.p.items.length : 0) + n,
    month = `<span class="count" aria-live="polite">${esc(name)} <b>${held}</b> / ${pick.limit()}장</span>${
      plain
        ? "사진 고르기"
        : `<label class="month">${pick.monthLabel(k.month)}${icon("down", 18)}<input type="month" data-i="month" value="${k.month}" aria-label="달 고르기"></label>`
    }`;
  return `<section class="page browse v-${k.view} ${d ? "" : "bare"} ${land ? "land" : ""}">${head(
    ib("pick-back", "back", "뒤로"),
    month,
    k.days.length && !k.sample
      ? ib("system", "plus", "사진 보관함에서 더 가져오기")
      : undefined,
  )}${dock()}${
    k.days.length
      ? `<div class="mode">${seg(
          [
            ["view:flip", icon("flip", 20) + "넘겨 보기", k.view === "flip"],
            ["view:grid", icon("grid", 20) + "모아 보기", k.view === "grid"],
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
            n
              ? S.adding
                ? `${n}장 더 넣기`
                : "꾸미러 가기"
              : "마음에 드는 사진을 골라 주세요",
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
  p.background || (isLook2(p) ? STYLES[p.theme].bg : THEMES[p.theme].paper);
const swatch = (a, color, name, on) =>
  btn(
    a,
    `<i style="background:${color}"></i><span>${name}</span>`,
    "sw",
    pressed(on),
  );
const custom = (i, value, on) =>
  `<label class="sw custom ${on ? "on" : ""}"><i></i><span>직접</span><input type="color" data-i="${i}" value="${value}" aria-label="색 직접 고르기"></label>`;
const INKS = {
  "#fffdf8": "하양",
  "#231d1a": "먹",
  "#ff4f93": "네온 핑크",
  "#ff9a3d": "노을",
  "#f6c945": "가로등",
  "#22c9c0": "민트 네온",
  "#9a7bff": "라일락",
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
      tool("frame", "카드") +
      tool("look", "필터") +
      tool("sticker", "스티커") +
      tool("adjust", "맞추기", "tune") +
      tool("trash", "빼기", "trash", "remove-photo", off(p.items.length < 2))
    : tool("photos", "사진") +
      tool("layout", "배치") +
      tool("frame", "카드") +
      tool("look", "필터") +
      tool("sticker", "스티커") +
      tool("words", "글자", "words", "words");
  let row;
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
    }${sel.kind === "text" ? ib("sheet:words", "text", "글자 고치기") : ""}${ib("sheet:adjust", "tune", "크기와 위치 조절")}${ib("sticker-remove", "trash", "떼기")}</div>`;
  } else if (foc)
    row = `<div class="strip" role="group" aria-label="사진 바로 가기">${p.items.map((_, i) => th(i, i === S.focus, `${i + 1}번째 사진`, "card:" + i)).join("")}</div>`;
  else {
    const c = isLook2(p) ? STYLES[p.theme] : THEMES[p.theme],
      item = (a, svg, name, label, on) =>
        btn(
          a,
          svg + `<span>${name}</span>`,
          on ? "on" : "",
          `aria-label="${label}"`,
        );
    row = `<div class="cluster glass" role="group" aria-label="전체 분위기">${item("play", icon(S.playing ? "pause" : "play"), S.playing ? "멈춤" : "재생", S.playing ? "멈추기" : "재생하기")}${item("sheet:bg", inkDrop(groundOf(p)), "배경", "배경", S.sheet === "bg")}${item("ratio", pageShape(...RATIOS[p.ratio]), "비율", `비율 바꾸기, 지금 ${p.ratio}`)}${item("sheet:theme", themeCard(c.bg || c.paper, c.card || c.frame, c.ink), "테마", "테마", S.sheet === "theme")}</div>`;
  }
  const over = S.lifting
    ? `<div class="bin glass ${S.binning ? "on" : ""}" data-key="bin">${icon("trash", 22)}<span>${S.binning ? "놓으면 빠져요" : "여기로 끌면 빠져요"}</span></div>`
    : foc || S.sheet || S.playing || sel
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
  return `<section class="page edit ${S.size.land ? "land" : ""} ${S.sheet && !["out"].includes(S.sheet) ? "sheeted t-" + S.sheet : ""}"><header class="head"><h1 tabindex="-1" class="sr">${esc(p.title)}</h1>${ib("back", foc ? "close" : "back", foc ? "사진 닫기" : "홈으로")}${ib("undo", "undo", "실행 취소", off(!S.undo.length))}${ib("redo", "redo", "다시 실행", off(!S.redo.length))}<i></i>${
    S.saveFailed
      ? btn("retry-save", "저장 안 됨 · 다시", "txt red")
      : foc
        ? `<span class="sub">${S.focus + 1} / ${p.items.length}</span>`
        : ""
  }${foc ? btn("whole", "완성본 보기", "done glass") : btn("make:video", "완성" + icon("next", 18), "done", 'aria-label="완성해서 저장하기"')}</header><div class="stage"><canvas data-t="stage" data-g="stage" data-project="${p.id}" class="fill" tabindex="0" role="application" aria-roledescription="편집 화면" aria-label="${label}"></canvas>${over}</div><div class="foot" ${S.sheet ? "inert" : ""}>${row}<div class="tools" role="group" aria-label="${foc ? "이 사진 꾸미기" : "꾸미기"}">${S.busy && S.sheet !== "out" ? progress() : tools}</div></div></section>`;
}
function library() {
  const items = S.projects
    .map(
      (p) =>
        `<article data-key="l${p.id}">${btn("open:" + p.id, p.thumbnail ? `<img src="${S.url(p.thumbnail)}" alt="" style="aspect-ratio:${r(p)}" draggable="false">` : `<span class="blank" style="aspect-ratio:${r(p)}"></span>`, "open", `aria-label="${esc(p.title)} 열기"`)}<div class="info"><div><h2>${esc(p.title)}</h2><p>${p.sample ? "예시 · " : ""}${p.items.length}장 · ${when(p.updatedAt)}</p></div>${ib("menu:" + p.id, "more", `${esc(p.title)} 메뉴`)}</div></article>`,
    )
    .join("");
  return `<section class="page library">${head(ib("go:home", "back", "뒤로"), "보관함")}${
    S.projects.length
      ? `<div class="works">${items}</div>`
      : '<div class="empty"><p>아직 만든 스택이 없어요</p></div>'
  }<div class="cta">${btn("go:home", "새로 만들기", "pri")}</div></section>`;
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
  return `<section class="page settings">${head(ib("go:home", "back", "뒤로"), "설정")}<div class="groups">${isNative() ? `<div class="glass">${row("open-settings", "picture", "사진 접근", access)}</div>` : ""}<div class="glass">${row("tour-replay", "sample", "사용법 다시 보기")}${row("replay", "film", "인트로 다시 보기")}</div><div class="glass">${row("backup", "library", "전체 작업 백업", S.projects.length ? "" : "작업 없음", off(!S.projects.length))}${row("restore", "undo", "백업에서 복원")}</div><div class="glass">${isNative() || globalThis.STACK_PORTABLE ? "" : row("install", "share", "홈 화면에 추가")}${row("go:privacy", "words", "개인정보 처리방침")}</div></div><p class="about">사진은 이 기기 안에만 있어요<br>Stack 1.2.0</p></section>`;
}
const privacy = () =>
  `<section class="page privacy">${head(ib("go:settings", "back", "뒤로"), "개인정보 처리방침")}<div class="copy" tabindex="0" role="region" aria-label="개인정보 처리방침 본문"><h2>사진과 작업</h2><p>직접 고른 사진과 편집 내용은 이 기기의 앱 저장소에 저장돼요. 사진 원본과 촬영일은 바꾸지 않고, 사진을 서버로 보내지 않아요.</p>${isNative() ? "<h2>사진 접근 권한</h2><p>‘날짜별로 넘겨 보기’를 고를 때만 사진 접근을 요청해요. 화면에 보이는 날짜의 작은 이미지를 기기 안에서 읽고, 고른 사진의 원본만 앱에 복사해요. 권한은 iPhone 설정에서 언제든 바꿀 수 있어요.</p>" : ""}<h2>외부 전송</h2><p>앱을 설치하거나 업데이트할 때 앱 파일만 내려받아요. 광고, 분석, 추적 도구와 계정이 없어요. 공유를 고르면 기기의 공유 기능이 선택한 앱으로 파일을 전달해요.</p><h2>저장과 삭제</h2><p>보관함에서 작업을 삭제할 수 있어요. 다른 작업에서 쓰지 않는 사진 사본도 함께 지워져요. 앱이나 브라우저 데이터를 지우면 작업도 사라질 수 있으니 백업 파일을 따로 보관해 주세요. 운영자는 기기에 있는 사진과 작업을 보거나 복구할 수 없어요.</p><h2>예시 사진과 글꼴</h2><p>예시 사진은 제작 과정에서 생성한 이미지예요. 글꼴은 모두 SIL Open Font License로 공개된 것이에요. Pretendard, 나눔손글씨 펜, Gaegu, Jua, Gamja Flower, Do Hyeon, Playfair Display, Cormorant, Great Vibes, Dancing Script, Pacifico, Caveat, Lilita One을 써요.</p></div></section>`;

/* ---- sheets ---- */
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
    strip = p.motion === "strip" && look2,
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
              `<div class="cut ${i === at ? "on" : ""}" data-key="i${q.id}">${btn("photo:" + i, `<canvas data-t="item|${q.id}" aria-hidden="true"></canvas>`, "", `aria-label="${i + 1}번째 사진" ${i === at ? 'aria-current="true"' : ""}`)}${N > 1 ? btn("remove-photo:" + i, icon("close", 14), "x", `aria-label="${i + 1}번째 사진 빼기"`) : ""}</div>`,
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
        "배치",
        thumbs(
          Object.keys(MODES)
            .filter((m) => look2 || OLD_MODES.includes(m))
            .map((m) => ({
              a: "motion:" + m,
              t: "layout|" + m,
              w: 50,
              h: 72,
              name: MODES[m],
              on: p.motion === m,
            })),
        ) +
          (look2 && p.motion !== "strip"
            ? seg(
                [
                  ["tilt:0", "반듯하게", lean < 0.5],
                  ["tilt:1", "살짝 삐뚤", lean >= 0.5 && lean < 1.6],
                  ["tilt:2", "많이 삐뚤", lean >= 1.6],
                ],
                "기울기",
              )
            : ""),
        N > 1 && !["grid", "strip"].includes(p.motion)
          ? btn("shuffle", icon("shuffle", 20) + "섞기", "txt acc with")
          : "",
      ];
    }
    case "theme":
      return [
        "테마",
        thumbs(
          themesFor(p).map((t) => ({
            a: "theme:" + t,
            t: "theme|" + t,
            w: 62,
            h: 96,
            name: look2 ? STYLES[t].name : THEMES[t].name,
            on: p.theme === t,
          })),
        ),
        look2 ? "" : btn("new-look", "새 카드로 바꾸기", "txt acc"),
      ];
    case "bg": {
      const c = groundOf(p),
        now = p.pattern || (look2 && STYLES[p.theme].pattern) || "";
      return [
        "배경",
        `<div class="swatches">${Object.entries(BACKGROUNDS)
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
        tint = foc ? item.tint || p.tint || "" : p.tint || "",
        own = look2 ? STYLES[p.theme].cards?.[0] || STYLES[p.theme].card : "";
      return [
        "카드",
        (strip
          ? '<p class="note">포토부스는 사진을 띠 하나에 이어 붙여요</p>'
          : seg(
              [
                ["frame:1", "카드에 담기", on === true],
                ["frame:0", "사진만", on === false],
              ],
              "카드",
            )) +
          (look2
            ? `<div class="swatches ${on === false && !strip ? "idle" : ""}">${swatch("tint:", own, "테마색", !tint)}${Object.entries(
                TINTS,
              )
                .map(([c, name]) => swatch("tint:" + c, c, name, tint === c))
                .join(
                  "",
                )}${custom("tint", tint || own, tint && !TINTS[tint])}</div>`
            : `<div class="note-row"><p class="note">카드 색은 새 카드에서 바꿀 수 있어요</p>${btn("new-look", "새 카드로 바꾸기", "txt acc")}</div>`),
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
            w: 76,
            h: 88,
            name: l.name,
            on: on === id,
          })),
        ).replace('class="thumbs"', 'class="thumbs even"'),
        all,
        tag,
      ];
    }
    case "text": {
      const hidden = !item.frame && !strip;
      return [
        "문구",
        `<input type="text" data-i="caption" data-key="caption-${item.id}" aria-label="사진 아래 문구" maxlength="40" value="${esc(captionFor(p, item))}" placeholder="사진 아래에 남길 말" autocomplete="off" enterkeyhint="done">${fontRow("font", fontFor(p, item))}`,
        hidden
          ? btn("frame:1", "카드를 켜야 보여요", "txt acc")
          : N > 1
            ? btn("caption-all", "모두 같은 문구로", "txt acc")
            : "",
        "",
      ];
    }
    case "words": {
      if (sel?.kind !== "text") return null;
      return [
        "글자",
        `<input type="text" data-i="words" data-key="words-${sel.id}" aria-label="넣을 글자" maxlength="60" value="${esc(sel.text)}" placeholder="넣고 싶은 말" autocomplete="off" enterkeyhint="done">${fontRow("words-font", sel.font)}<div class="chips" role="group" aria-label="모양">${Object.entries(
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
            ? `<div class="mine">${btn("sticker-file", icon("picture") + "<span>이미지에서 가져오기</span>", "line")}${btn("sticker-paste", icon("paste") + "<span>복사한 이미지 붙이기</span>", "line")}</div>`
            : `<div class="shelf" data-key="shelf-${S.shelf}">${SHELVES[S.shelf].ids.map((id) => btn("sticker-add:" + id, cv("art|" + id, 56, 56), "", `aria-label="${stickerName(id)} 붙이기"`)).join("")}</div>`
        }`,
        !foc && p.decoration && p.decoration !== "none"
          ? btn("no-decoration", "예전 장식 빼기", "txt acc")
          : "",
        foc ? "이 사진에" : "전체 위에",
      ];
    case "adjust": {
      const arrows = iconRow([
        ["nudge:-1,0", "back", "왼쪽으로"],
        ["nudge:0,-1", "up", "위로"],
        ["nudge:0,1", "down", "아래로"],
        ["nudge:1,0", "next", "오른쪽으로"],
      ]);
      return sel
        ? [
            "크기와 위치",
            iconRow([
              ["scale:0.9", "minus", "작게"],
              ["scale:1.1", "plus", "크게"],
              ["turn:-0.2", "left", "왼쪽으로 돌리기"],
              ["turn:0.2", "right", "오른쪽으로 돌리기"],
            ]) + arrows,
            btn("sticker-remove", "떼기", "txt red"),
          ]
        : [
            "사진 맞추기",
            iconRow([
              ["scale:0.9", "minus", "축소"],
              ["scale:1.1", "plus", "확대"],
            ]) + arrows,
            btn("crop-reset", "처음대로", "txt acc"),
          ];
    }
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
      ? "완성했어요"
      : "완성하는 중";
  const view = ready
    ? video
      ? `<video data-key="v${o.files[0].url}" src="${o.files[0].url}" autoplay muted loop playsinline aria-label="${label}"></video>`
      : `<div class="shots ${shown.length > 1 ? "many" : ""}">${shown.map((f, i) => `<img src="${f.url}" alt="${label} ${i + 1}">`).join("")}</div>`
    : `<canvas data-t="loop" style="aspect-ratio:${r(S.p)}" role="img" aria-label="미리보기"></canvas>`;
  let foot;
  if (o.error)
    foot = `<p class="note center">${esc(o.error)}</p>${btn("make:" + o.kind, "다시 만들기", "pri")}${video ? btn("make:image", "사진으로 저장", "txt wide") : ""}`;
  else {
    const row = video
      ? seg(
          [
            ["speed:0.5", "느긋하게", S.p.speed < 1],
            ["speed:1", "보통", S.p.speed === 1],
            ["speed:1.5", "경쾌하게", S.p.speed > 1],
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
          ? btn("share", icon("share", 22) + "저장 · 공유", "pri with") +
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
    "저장할 모양",
  )}<div class="out-view">${view}</div>${foot}`;
}
function modal() {
  if (S.sheet === "out") return output();
  if (S.sheet === "wait")
    return `<div class="wait" role="status"><h2 tabindex="-1">${esc(S.busy?.note || "")}</h2><span class="spin" aria-hidden="true"></span></div>`;
  if (S.sheet === "menu")
    return `${bar(esc(S.projects.find((p) => p.id === S.menu)?.title))}${btn("rename:" + S.menu, icon("text") + "이름 바꾸기", "item")}${btn("delete:" + S.menu, icon("trash") + "삭제", "item red")}`;
  return "";
}
const pages = { intro, home, browse, edit, library, settings, privacy };
export function screen() {
  const small = size(),
    dim = ["menu", "out", "wait"].includes(S.sheet);
  let html = `<canvas data-t="night" class="night ${["home", "intro"].includes(S.route) ? "" : "calm"}" data-key="night" aria-hidden="true"></canvas><canvas data-t="ambient" class="ambient" data-key="ambient" aria-hidden="true"></canvas><div class="view ${small}" data-key="v-${S.route}" ${dim || S.peek || S.tour ? "inert" : ""}>${pages[S.route]()}</div>`;
  if (dim)
    html += `<button type="button" class="dim" data-key="dim" data-a="shut" tabindex="-1" aria-hidden="true"></button><div class="sheet modal ${S.sheet} ${small}" data-key="s-${S.sheet}" role="dialog" aria-modal="true">${modal()}</div>`;
  else if (S.sheet && S.route === "edit") {
    const q = low();
    if (q)
      html += `<div class="sheet low t-${S.sheet} ${small} ${S.size.land ? "land" : ""}" data-key="low" role="dialog" aria-label="${q[0]}">${bar(q[0], q[2], q[3])}<div class="body" data-key="b-${S.sheet}">${q[1]}</div></div>`;
  }
  if (S.peek)
    html += `<div class="peek" data-key="peek" role="dialog" aria-modal="true" aria-label="사진 크게 보기" data-a="unpeek"><img src="${S.peek.src}" alt="크게 본 사진"><div>${S.peek.id ? btn("peek-pick", S.pick?.picked.includes(S.peek.id) ? "빼기" : "담기", "pri") : ""}${btn("unpeek", "닫기", "line")}</div></div>`;
  return html + guide.view();
}
