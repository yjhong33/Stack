import { S } from "./state.js";
import {
  STYLES,
  LOOKS,
  MODES,
  BACKGROUNDS,
  THEMES,
  RATIOS,
  timeline,
  isLook2,
  defaultLook,
  captionFor,
  fontFor,
  clamp,
} from "./core.js";
import { icon } from "./icons.js";
import { ART, artSVG } from "./stickers.js";
import { selected, THEME_IDS } from "./stage.js";
import { isNative } from "./platform.js";
import * as pick from "./picker.js";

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
const cv = (t, w, h, label = "") =>
  `<canvas data-t="${t}" style="width:${w}px;height:${h}px" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}></canvas>`;
const seg = (items, cls = "") =>
  `<div role="group" class="seg ${cls}">${items
    .map(([a, text, on, label]) =>
      btn(
        a,
        `<span>${text}</span>`,
        "",
        `aria-pressed="${!!on}" ${label ? `aria-label="${label}"` : ""}`,
      ),
    )
    .join("")}</div>`;
const head = (left, title, right = '<span class="gap48"></span>') =>
  `<header class="head">${left}<h1 tabindex="-1">${title}</h1>${right}</header>`;
const off = (v) => (v ? "disabled" : "");
const word = '<span class="word">Stack</span>';

export const size = () => (S.size.h < 700 && !S.size.land ? "small" : "");
export const lengthLabel = (p) => `${timeline(p).duration.toFixed(1)}초`;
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
const meta = (p) =>
  `${p.sample ? "예시 · " : ""}${p.items.length}장 · ${when(p.updatedAt)}`;
const r = (p) => RATIOS[p.ratio][0] / RATIOS[p.ratio][1];

function progress(cancel = true) {
  const n = Math.round((S.busy.progress || 0) * 100),
    label = `${S.busy.kind === "import" ? "가져오는 중" : "만드는 중"} ${n}%`;
  return `<div class="making"><div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}" aria-label="${label}"><i style="width:${n}%"></i><b>${label}</b></div>${cancel ? btn("cancel", "취소", "line") : ""}</div>`;
}
/* ---- pages ---- */
function intro() {
  return `<section class="page intro">${'<canvas data-t="reel" class="fill" role="img" aria-label="예시 사진이 지나가고 완성한 스택 세 개로 펼쳐져요"></canvas>'}${
    S.introDone
      ? `<div class="intro-end"><p class="word">Stack</p><p class="sub">사진을 고르면, 한 편으로 쌓여요</p>${btn("start", "시작하기", "pri")}</div>`
      : btn("skip", "건너뛰기", "txt skip-intro")
  }</section>`;
}
function home() {
  const { w, h, land } = S.size,
    list = S.projects,
    fresh = !list.length,
    at = clamp(S.work, 0, Math.max(0, list.length - 1)),
    boxH = land ? h - 48 - 40 : h - 48 - 64 - 32 - 52 - 44,
    boxW = Math.min((land ? w - 340 : w) * 0.68, 460);
  const card = (p, k) => {
    const cw = Math.floor(Math.min(boxW, boxH * r(p))),
      ch = Math.floor(cw / r(p)),
      move = k * ((land ? Math.min(boxW, boxH * 0.6) : boxW) * 0.96 + 12);
    return btn(
      fresh ? "new" : k ? "work:" + (at + k) : "open:" + p.id,
      fresh
        ? cv("demo", cw, ch) + '<span class="badge-sample">예시</span>'
        : p.thumbnail
          ? `<img src="${S.url(p.thumbnail)}" alt="" style="width:${cw}px;height:${ch}px" draggable="false">`
          : `<span class="blank" style="width:${cw}px;height:${ch}px"></span>`,
      "deck-card",
      `data-key="d${p.id}" style="width:${cw}px;height:${ch}px;margin:${-ch / 2}px 0 0 ${-cw / 2}px;transform:translateX(${move}px) scale(${k ? 0.92 : 1});opacity:${k ? 0.5 : 1};z-index:${k ? 1 : 2}" aria-label="${fresh ? "예시 스택. 사진 고르기" : esc(p.title) + (k ? "" : " 이어서 만들기")}"`,
    );
  };
  const deck = fresh
    ? card(S.sample, 0)
    : [-1, 0, 1]
        .filter((k) => list[at + k])
        .map((k) => card(list[at + k], k))
        .join("");
  const dots =
    list.length > 1 && list.length <= 12
      ? list.map((_, i) => `<i class="${i === at ? "on" : ""}"></i>`).join("")
      : "";
  return `<section class="page home ${land ? "land" : ""}">${head(ib("go:settings", "settings", "설정"), word, ib("go:library", "library", "보관함"))}<div class="deck" data-g="deck">${deck}</div><div class="home-text"><h2>${fresh ? "사진을 고르면, 한 편으로 쌓여요" : esc(list[at].title)}</h2><p>${fresh ? "카드를 눌러 사진을 골라 보세요" : meta(list[at])}</p><div class="dots" aria-hidden="true">${dots}</div></div><div class="cta">${btn("new", "새 스택 만들기", "pri")}</div></section>`;
}
const badge = (n) => `<span class="n">${n}</span>`;
function browse() {
  const k = S.pick,
    { land } = S.size,
    g = pick.grid(),
    d = k.days[k.day],
    limited = S.access === "limited",
    native = k.source === "native";
  const cell = (id) => {
    const n = k.picked.indexOf(id),
      src = pick.thumb(id),
      a = k.entries.get(id);
    return btn(
      "pick:" + id,
      `<img data-thumb="${esc(id)}" ${src ? `src="${src}"` : ""} alt="" draggable="false">${n >= 0 ? badge(n + 1) : ""}`,
      "cell" + (n >= 0 ? " on" : ""),
      `data-p="${esc(id)}" data-key="c${esc(id)}" aria-pressed="${n >= 0}" aria-label="${pick.dayLabel(a.date)} ${a.time ? pick.clock(a.time) : ""} 사진${n >= 0 ? `, ${n + 1}번째로 고름` : ""}"`,
    );
  };
  let main = "";
  if (k.loading && !d) main = '<p class="empty">사진을 찾고 있어요</p>';
  else if (!d) {
    const near = k.older || k.newer;
    main = `<div class="empty"><p>${Number(k.month.slice(5))}월에 찍은 사진이 없어요</p>${near ? btn("month:" + near, `${Number(near.slice(5))}월 사진 보기`, "line") : btn("system", "사진 보관함에서 고르기", "line")}</div>`;
  } else if (k.view === "grid") {
    const all = d.ids.every((id) => k.picked.includes(id)),
      pages = Math.ceil(d.ids.length / g.per);
    main = `<div class="day"><h2>${pick.dayLabel(d.key)} <small>${d.key ? pick.weekday(d.key) + " · " : ""}${d.ids.length}장${d.key ? "" : " · 촬영일 정보가 없어요"}</small></h2>${btn("day-all", all ? "모두 빼기" : "모두 고르기", "txt acc")}</div><div class="cells" data-g="pick" style="grid-template-columns:repeat(${g.cols},${g.cw}px);grid-auto-rows:${g.cell}px;height:${g.height}px">${d.ids
      .slice(k.page * g.per, (k.page + 1) * g.per)
      .map(cell)
      .join(
        "",
      )}</div>${pages > 1 ? `<div class="pages">${ib("page:-1", "back", "앞 사진", off(!k.page))}<span>${k.page + 1} / ${pages}</span>${ib("page:1", "next", "다음 사진", off(k.page >= pages - 1))}</div>` : ""}`;
  } else {
    const n = k.open ? d.ids.length : k.days.length,
      at = k.open ? k.at : k.day,
      side = Math.floor(Math.min(g.width * 0.66, (g.height + 48) * 0.6));
    const arc = [-2, -1, 0, 1, 2]
      .filter((v) => at + v >= 0 && at + v < n)
      .map((v) => {
        const i = at + v,
          a = Math.abs(v),
          q = k.open ? d : k.days[i],
          id = k.open
            ? d.ids[i]
            : q.ids.find((x) => k.picked.includes(x)) || q.ids[0],
          m = k.open ? k.picked.indexOf(id) : -1,
          src = pick.thumb(id);
        const label = k.open
          ? `${pick.clock(k.entries.get(id).time)} 사진 ${m >= 0 ? "빼기" : "고르기"}`
          : `${pick.dayLabel(q.key)} ${q.ids.length}장${v ? "" : " 펼치기"}`;
        return btn(
          v ? "flip:" + i : k.open ? "pick:" + id : "unfold",
          `<span class="${m >= 0 ? "on" : ""}" style="height:${side}px"><img data-thumb="${esc(id)}" ${src ? `src="${src}"` : ""} alt="" draggable="false">${m >= 0 ? badge(m + 1) : ""}</span><em>${k.open ? "" : `${q.key ? `${Number(q.key.slice(5, 7))}.${Number(q.key.slice(8))}` : "날짜 없음"} · ${q.ids.length}장`}</em>`,
          "arc",
          `${v ? "" : `data-p="${esc(id)}"`} data-key="a${k.open ? "p" : "d"}${i}" ${k.open && !v ? `aria-pressed="${m >= 0}"` : ""} aria-label="${label}" style="width:${side}px;margin-left:${-side / 2}px;margin-top:${-side / 2}px;transform:translate(${v * side * 0.72}px,${a * a * 11}px) rotate(${v * 6}deg) scale(${[1, 0.86, 0.74][a]});opacity:${[1, 0.78, 0.52][a]};z-index:${5 - a}"`,
        );
      })
      .join("");
    main = `<div class="flip" data-g="pick"><div class="day"><h2>${pick.dayLabel(d.key)}</h2><span class="chip">${k.open ? "누르면 골라요" : "눌러서 펼쳐 보기"}</span><i></i>${k.open ? btn("fold", "날짜로", "txt acc") : ""}</div>${arc}</div>`;
  }
  const trayOn = k.tray >= 0 && k.tray < k.picked.length;
  let row = "";
  if (trayOn)
    row = `<div class="order"><span>${k.tray + 1}번째 사진</span>${ib("tray:-1", "back", "앞 순서로", off(!k.tray))}${ib("tray:1", "next", "뒤 순서로", off(k.tray === k.picked.length - 1))}${btn("tray-remove", "빼기", "txt red")}</div>`;
  else if (d && k.view === "flip" && k.open)
    row = `<div class="axis"><span>${pick.clock(k.entries.get(d.ids[k.at]).time)} · ${k.at + 1} / ${d.ids.length}</span><input type="range" data-i="axis" min="0" max="${Math.max(1, d.ids.length - 1)}" step="1" value="${k.at}" ${off(d.ids.length < 2)} aria-label="찍은 시각으로 이동"></div>`;
  else if (k.days.length)
    row = `<div class="bars" role="group" aria-label="날짜 바로 가기">${k.days
      .map((q, i) =>
        btn(
          "day:" + i,
          `<i style="height:${Math.min(28, Math.round(6 + Math.sqrt(q.ids.length) * 4.6))}px" class="${q.ids.some((id) => k.picked.includes(id)) ? "has" : ""}"></i>${q.key ? Number(q.key.slice(8)) : "없음"}`,
          "",
          `aria-pressed="${i === k.day}" aria-label="${pick.dayLabel(q.key)} ${q.ids.length}장"`,
        ),
      )
      .join("")}</div>`;
  const n = k.picked.length;
  return `<section class="page browse ${land ? "land" : ""}">${head(
    ib("pick-back", "back", "뒤로"),
    `<span class="month">${ib("month-step:-1", "back", "이전 달")}<label>${pick.monthLabel(k.month)}<input type="month" data-i="month" value="${k.month}" aria-label="달 고르기"></label>${ib("month-step:1", "next", "다음 달")}</span>`,
  )}<div class="browse-main">${main}</div><div class="browse-side"><div class="mode">${
    seg([
      ["view:grid", "모아 보기", k.view === "grid"],
      ["view:flip", "넘겨 보기", k.view === "flip"],
    ]) +
    (native && limited
      ? btn(
          "manage",
          "사진 더 허용",
          "txt acc",
          'aria-label="허용한 사진만 보여요. 더 허용하기"',
        )
      : "")
  }</div><div class="row56">${row}</div><div class="tray">${
    n
      ? k.picked
          .map((id, i) =>
            btn(
              "tray-pick:" + i,
              `<img data-thumb="${esc(id)}" ${pick.thumb(id) ? `src="${pick.thumb(id)}"` : ""} alt=""><b>${i + 1}</b>`,
              "th" + (i === k.tray ? " on" : ""),
              `data-key="t${esc(id)}" aria-label="${i + 1}번째 사진, 순서 바꾸기"`,
            ),
          )
          .join("")
      : '<span class="sub">고른 순서대로 쌓여요</span>'
  }</div>${S.busy ? progress() : btn("finish", n ? `스택에 넣기 ${n}장` : "사진을 골라 주세요", "pri" + (n ? "" : " idle"), off(!n))}</div></section>`;
}
const denied = () =>
  `<section class="page">${head(ib("pick-back", "back", "뒤로"), "사진 고르기")}<div class="message"><h2>사진 접근이 꺼져 있어요</h2><p>날짜별로 찾으려면 설정에서 켜 주세요. 켜지 않아도 보관함에서 직접 고를 수 있어요.</p></div>${btn("system", "사진 보관함에서 고르기", "pri")}${btn("open-settings", "설정 열기", "txt wide")}</section>`;

const th = (n, on, label, action) =>
  btn(
    action,
    `<canvas data-t="item|${n}" aria-hidden="true"></canvas><b>${n + 1}</b>`,
    "th" + (on ? " on" : ""),
    `data-key="i${S.p.items[n].id}" aria-label="${label}" ${on ? 'aria-current="true"' : ""}`,
  );
function edit() {
  const p = S.p,
    foc = S.focus >= 0,
    n = sceneCount(),
    sel = selected();
  const tool = (id, name, action = "sheet:" + id, attrs = "") =>
    btn(action, icon(id, 23) + name, S.sheet === id ? "on" : "", attrs);
  const tools = foc
    ? tool("text", "문구") +
      tool("frame", "프레임") +
      tool("look", "필터") +
      tool("sticker", "스티커") +
      tool("trash", "빼기", "remove-photo", off(p.items.length < 2))
    : tool("photos", "사진") +
      tool("layout", "배치") +
      tool("frame", "프레임") +
      tool("look", "필터") +
      tool("sticker", "스티커");
  let row;
  if (sel)
    row = `<div class="colors">${
      sel.assetId
        ? '<span class="sub">끌어서 옮기고, 모서리로 크기를 바꿔요</span>'
        : [
            ["#ff4d6d", "빨강"],
            ["#ffd23f", "노랑"],
            ["#7aa8ff", "하늘"],
            ["#2ec98a", "초록"],
            ["#ff8fb7", "분홍"],
          ]
            .map(([c, name]) =>
              btn(
                "color:" + c,
                `<i style="background:${c}"></i>`,
                "",
                `aria-label="${name}" aria-pressed="${sel.color === c}"`,
              ),
            )
            .join("")
    }${btn("sheet:adjust", "조절", "txt acc")}</div>`;
  else if (foc)
    row = `<div class="strip" role="group" aria-label="사진 바로 가기">${p.items.map((_, i) => th(i, i === S.focus, `${i + 1}번째 사진`, "card:" + i)).join("")}</div>`;
  else
    row = `<div class="plain">${btn("play", icon(S.playing ? "pause" : "play", 20) + `<span>${lengthLabel(p)}</span>`, "", `aria-label="${S.playing ? "멈추기" : "재생"}, ${lengthLabel(p)}"`)}${n > 1 ? btn("next-scene", `장면 ${S.scene + 1}/${n}`, "acc", 'aria-label="다음 장면 보기"') : ""}<i></i>${btn("ratio", `<span class="ratio r${Object.keys(RATIOS).indexOf(p.ratio)}"></span>${p.ratio}`, "", `aria-label="비율 바꾸기, 지금 ${p.ratio}"`)}${ib("sheet:bg", "bg", "배경")}${ib("sheet:theme", "theme", "테마")}</div>`;
  const making = S.busy && S.sheet !== "out";
  const title = S.saveFailed
    ? btn("retry-save", "저장 안 됨 · 다시 시도", "txt red")
    : foc
      ? `${S.focus + 1} / ${p.items.length}`
      : esc(p.title);
  return `<section class="page edit ${S.size.land ? "land" : ""}">${`<header class="head">${ib("back", "back", foc ? "완성본으로 돌아가기" : "홈으로")}<span class="gap40"></span><h1 tabindex="-1">${title}</h1>${ib("undo", "undo", "실행 취소", off(!S.undo.length), "tight")}${ib("redo", "redo", "다시 실행", off(!S.redo.length), "tight")}</header>`}<div class="stage"><canvas data-t="stage" data-g="stage" data-project="${p.id}" class="fill" tabindex="0" role="application" aria-roledescription="편집 화면" aria-label="${foc ? `${S.focus + 1}번째 사진 편집. 화살표로 옮기고 더하기, 빼기로 확대해요` : `완성본 미리보기, 사진 ${p.items.length}장. 엔터를 누르면 사진이 크게 열려요`}"></canvas>${S.coach && !foc && !S.sheet && !S.playing ? '<div class="coach"><span>사진을 누르면 크게 열려요</span></div>' : ""}</div><div class="foot">${row}<div class="tools">${tools}</div><div class="save">${
    making
      ? progress()
      : foc
        ? btn("whole", "완성본 보기", "line grow")
        : btn("make:video", "영상 만들기", "pri") +
          btn("make:image", "사진 저장", "line")
  }</div></div></section>`;
}
export function libraryGrid() {
  const { w, h, land } = S.size,
    cols = land || w >= 640 ? Math.max(3, Math.floor((w - 16) / 176)) : 2,
    cw = Math.floor((w - 32 - 16 * (cols - 1)) / cols),
    room = h - 48 - 16 - 60 - 48 - (land ? 0 : 8),
    rows = Math.max(1, Math.min(2, Math.floor(room / (land ? 170 : 236)))),
    ch = Math.floor(Math.min(cw * 1.32, room / rows - 56));
  return { cols, rows, cw, ch, per: cols * rows };
}
function library() {
  const g = libraryGrid(),
    pages = Math.max(1, Math.ceil(S.projects.length / g.per)),
    at = clamp(S.libPage, 0, pages - 1);
  const items = S.projects
    .slice(at * g.per, (at + 1) * g.per)
    .map(
      (p) =>
        `<article data-key="l${p.id}">${btn("open:" + p.id, p.thumbnail ? `<img src="${S.url(p.thumbnail)}" alt="" style="width:${g.cw}px;height:${g.ch}px" draggable="false">` : `<span class="blank" style="width:${g.cw}px;height:${g.ch}px"></span>`, "open", `aria-label="${esc(p.title)} 열기"`)}<div class="info"><div><h2>${esc(p.title)}</h2><p>${meta(p)}</p></div>${ib("menu:" + p.id, "more", `${esc(p.title)} 메뉴`)}</div></article>`,
    )
    .join("");
  return `<section class="page library">${head(ib("go:home", "back", "뒤로"), "보관함")}${
    S.projects.length
      ? `<div class="works" data-g="library" style="grid-template-columns:repeat(${g.cols},${g.cw}px)">${items}</div>`
      : '<div class="empty"><p>아직 만든 스택이 없어요</p></div>'
  }<div class="pages lib">${pages > 1 ? ib("lib:-1", "back", "앞 쪽", off(!at)) + `<span>${at + 1} / ${pages}</span>` + ib("lib:1", "next", "다음 쪽", off(at === pages - 1)) : ""}</div>${btn("new", "새 스택 만들기", "pri")}</section>`;
}
function settings() {
  const row = (a, t, v = "", attrs = "") =>
    btn(
      a,
      `<span>${t}</span><small>${v}</small>${icon("next", 16)}`,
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
  return `<section class="page settings">${head(ib("go:home", "back", "뒤로"), "설정")}<div class="groups">${isNative() ? `<div>${row("open-settings", "사진 접근", access)}</div>` : ""}<div>${row("backup", "전체 작업 백업", S.projects.length ? "" : "작업 없음", off(!S.projects.length))}${row("restore", "백업에서 복원")}</div><div>${row("replay", "인트로 다시 보기")}${isNative() || globalThis.STACK_PORTABLE ? "" : row("install", "홈 화면에 추가")}${row("go:privacy", "개인정보 처리방침")}</div></div><p class="about">사진은 이 기기 안에만 있어요<br>Stack 1.1.0</p></section>`;
}
const privacy = () =>
  `<section class="page privacy">${head(ib("go:settings", "back", "뒤로"), "개인정보 처리방침")}<div class="copy" tabindex="0" role="region" aria-label="개인정보 처리방침 본문"><h2>사진과 작업</h2><p>직접 고른 사진과 편집 내용은 이 기기의 앱 저장소에 저장돼요. 사진 원본과 촬영일은 바꾸지 않고, 사진을 서버로 보내지 않아요.</p>${isNative() ? "<h2>사진 접근 권한</h2><p>‘날짜별로 찾기’를 고를 때만 사진 접근을 요청해요. 화면에 보이는 날짜의 작은 이미지를 기기 안에서 읽고, 고른 사진의 원본만 앱에 복사해요. 권한은 iPhone 설정에서 언제든 바꿀 수 있어요.</p>" : ""}<h2>외부 전송</h2><p>앱을 설치하거나 업데이트할 때 앱 파일만 내려받아요. 광고, 분석, 추적 도구와 계정이 없어요. 공유를 고르면 기기의 공유 기능이 선택한 앱으로 파일을 전달해요.</p><h2>저장과 삭제</h2><p>보관함에서 작업을 삭제할 수 있어요. 다른 작업에서 쓰지 않는 사진 사본도 함께 지워져요. 앱이나 브라우저 데이터를 지우면 작업도 사라질 수 있으니 백업 파일을 따로 보관해 주세요. 운영자는 기기에 있는 사진과 작업을 보거나 복구할 수 없어요.</p><h2>예시 사진과 글꼴</h2><p>예시 사진은 제작 과정에서 생성한 이미지예요. 손글씨에는 SIL Open Font License의 나눔손글씨 펜 글꼴을 써요.</p></div></section>`;

/* ---- sheets ---- */
const bar = (title, right = "", tag = "") =>
  `<div class="grab" data-g="sheet"><i></i></div><div class="sheet-head"><h2 tabindex="-1">${title}</h2>${tag ? `<span class="tag">${tag}</span>` : ""}<i></i>${right}${ib("shut", "close", "닫기")}</div>`;
const thumbs = (list) =>
  `<div class="thumbs">${list
    .map(({ a, t, w, h, name, on, attrs = "" }) =>
      btn(
        a,
        `<span>${cv(t, w, h)}</span>${name}`,
        "",
        `aria-pressed="${on}" ${attrs}`,
      ),
    )
    .join("")}</div>`;
const iconRow = (list) =>
  `<div class="icons">${list.map(([a, i, label]) => ib(a, i, label)).join("")}</div>`;
function low() {
  const p = S.p,
    foc = S.focus >= 0,
    N = p.items.length,
    scope = foc ? [p.items[S.focus]] : p.items,
    same = (fn) =>
      scope.every((i) => fn(i) === fn(scope[0])) ? fn(scope[0]) : null,
    tag = foc ? "이 사진만" : `전체 ${N}장`,
    all = foc && N > 1 ? btn("apply-all", "전체에 적용", "txt acc") : "",
    item = scope[0],
    strip = p.motion === "strip" && isLook2(p);
  switch (S.sheet) {
    case "photos": {
      const at = Math.min(S.photo, N - 1);
      return [
        `사진 ${N}장`,
        `<div class="strip">${ib("add-photos", "plus", "사진 추가", off(N >= 24), "add")}${p.items.map((_, i) => th(i, i === at, `${i + 1}번째 사진`, "photo:" + i)).join("")}</div><div class="order"><span>${at + 1}번째</span>${ib("move:-1", "back", "앞 순서로", off(!at))}${ib("move:1", "next", "뒤 순서로", off(at === N - 1))}${ib("card:" + at, "expand", "크게 열기")}${btn("remove-photo:" + at, "빼기", "txt red", off(N < 2))}</div>`,
      ];
    }
    case "layout":
      return [
        "배치",
        thumbs(
          Object.keys(MODES).map((m) => ({
            a: "motion:" + m,
            t: "layout|" + m,
            w: 44,
            h: 76,
            name: LAYOUT_NAMES[m],
            on: p.motion === m,
          })),
        ),
        ["scatter", "stack"].includes(p.motion) && N > 1
          ? btn("shuffle", "다시 놓기", "txt acc")
          : "",
      ];
    case "theme":
      return [
        "테마",
        thumbs(
          THEME_IDS.map((t) => ({
            a: "theme:" + t,
            t: "theme|" + t,
            w: 44,
            h: 76,
            name: isLook2(p) ? STYLES[t].name : THEMES[t].name,
            on: p.theme === t,
          })),
        ),
        isLook2(p) ? "" : btn("new-look", "새 카드로 바꾸기", "txt acc"),
        isLook2(p) && S.size.w > 350 ? STYLES[p.theme].note : "",
      ];
    case "bg":
      return [
        "배경",
        `<div class="swatches">${Object.entries(BACKGROUNDS)
          .map(([c, name]) =>
            btn(
              "background:" + c,
              `<i style="background:${c || (isLook2(p) ? STYLES[p.theme].bg : THEMES[p.theme].paper)}"></i>${name.replace("테마 기본", "기본")}`,
              "",
              `aria-pressed="${(p.background || "") === c}"`,
            ),
          )
          .join("")}</div>`,
      ];
    case "frame": {
      if (strip)
        return [
          "프레임",
          '<p class="note">포토부스는 띠 하나에 사진을 이어 붙여요. 프레임을 바꾸려면 다른 배치를 골라 주세요.</p>',
        ];
      const on = same((i) => i.frame);
      return [
        "프레임",
        thumbs([
          {
            a: "frame:1",
            t: "frame|1",
            w: 72,
            h: 76,
            name: "즉석사진",
            on: on === true,
          },
          {
            a: "frame:0",
            t: "frame|0",
            w: 72,
            h: 76,
            name: "사진만",
            on: on === false,
          },
        ]).replace('class="thumbs"', 'class="thumbs center"'),
        all,
        tag,
      ];
    }
    case "look": {
      const on = same((i) => i.filter || (isLook2(p) ? defaultLook(p) : ""));
      return [
        "필터",
        thumbs(
          Object.entries(LOOKS).map(([id, l]) => ({
            a: "look:" + id,
            t: "look|" + id,
            w: 72,
            h: 72,
            name: l.name,
            on: on === id,
          })),
        ),
        all,
        tag,
      ];
    }
    case "text": {
      const shown = item.frame || strip;
      return [
        "문구",
        `<input type="text" data-i="caption" data-key="caption-${item.id}" aria-label="사진 아래 문구" maxlength="40" value="${esc(captionFor(p, item))}" placeholder="사진 아래에 남길 말" autocomplete="off" enterkeyhint="done"><div class="fonts">${seg(
          [
            ["font:hand", "손글씨", fontFor(p, item) === "hand"],
            ["font:clean", "고딕", fontFor(p, item) === "clean"],
          ],
          "dark",
        )}${shown ? (N > 1 ? btn("caption-all", "모두 같은 문구로", "txt acc") : "") : btn("frame:1", "프레임을 켜야 보여요", "txt acc")}</div>`,
        "",
        "이 사진만",
      ];
    }
    case "sticker": {
      const per = (S.size.w < 350 ? 6 : 7) * 2,
        list = [
          isNative()
            ? btn(
                "sticker-paste",
                `<span>${icon("paste")}</span>`,
                "",
                'aria-label="복사한 피사체 붙여넣기"',
              )
            : btn(
                "sticker-paste",
                `<span>${icon("paste")}</span>`,
                "",
                'aria-label="복사한 이미지 붙여넣기"',
              ),
          btn(
            "sticker-file",
            `<span>${icon("picture")}</span>`,
            "",
            'aria-label="이미지에서 가져오기"',
          ),
          ...Object.entries(ART).map(([id, s]) =>
            btn(
              "sticker-add:" + id,
              artSVG(id),
              "",
              `aria-label="${s.name} 붙이기"`,
            ),
          ),
        ],
        pages = Math.ceil(list.length / per),
        at = S.stickerPage % pages;
      return [
        "스티커",
        `<div class="stickers" style="grid-template-columns:repeat(${per / 2},minmax(0,1fr))">${list.slice(at * per, (at + 1) * per).join("")}</div>`,
        (!foc && p.decoration && p.decoration !== "none"
          ? btn("no-decoration", "예전 장식 빼기", "txt acc")
          : "") +
          (pages > 1 ? ib("sticker-page", "next", "스티커 더 보기") : ""),
        foc ? "이 사진에" : "전체 위에",
      ];
    }
    case "adjust": {
      const arrows = [
        ["nudge:-1,0", "back", "왼쪽으로"],
        ["nudge:0,-1", "up", "위로"],
        ["nudge:0,1", "down", "아래로"],
        ["nudge:1,0", "next", "오른쪽으로"],
      ];
      return selected()
        ? [
            "스티커 조절",
            iconRow([
              ["scale:0.9", "minus", "작게"],
              ["scale:1.1", "plus", "크게"],
              ["turn:-0.2", "left", "왼쪽으로 돌리기"],
              ["turn:0.2", "right", "오른쪽으로 돌리기"],
            ]) + iconRow(arrows),
            btn("sticker-remove", "떼기", "txt red"),
          ]
        : [
            "사진 맞추기",
            iconRow([
              ["scale:0.9", "minus", "축소"],
              ["scale:1.1", "plus", "확대"],
            ]) + iconRow(arrows),
            btn("crop-reset", "처음대로", "txt acc"),
          ];
    }
  }
  return null;
}
export const LAYOUT_NAMES = {
  scatter: "흩어 놓기",
  stack: "겹쳐 쌓기",
  grid: "나란히",
  strip: "포토부스",
};
const way = (a, i, t, s) =>
  btn(a, `${icon(i, 24)}<span><b>${t}</b><small>${s}</small></span>`, "way");
function source() {
  const saved = pick.webPhotos().length;
  return `${bar("사진 고르기")}${
    S.busy
      ? progress()
      : (isNative()
          ? way(
              "by-date",
              "calendar",
              "날짜별로 찾기",
              S.access === "granted" || S.access === "limited"
                ? "찍은 날을 넘기며 골라요"
                : "사진 접근을 물어봐요",
            )
          : "") +
        way(
          "system",
          "picture",
          "사진 보관함에서 고르기",
          "고른 사진만 전달돼요",
        ) +
        (!isNative() && saved
          ? way(
              "by-date",
              "calendar",
              "가져온 사진에서 고르기",
              `${saved}장 · 날짜별로 봐요`,
            )
          : "") +
        (S.adding
          ? ""
          : way(
              "sample",
              "sample",
              "예시 사진으로 해 보기",
              "내 사진과 섞이지 않아요",
            ))
  }`;
}
function output() {
  const o = S.out,
    video = o.kind === "video",
    ready = !S.busy && !o.error && o.files.length,
    many = o.files.length > 1,
    ext = (o.files[0]?.name.split(".").pop() || "")
      .replace("webm", "WebM")
      .replace("mp4", "MP4"),
    n = sceneCount(),
    shown = o.all ? o.files : [o.files[o.scene]].filter(Boolean),
    label = "저장될 결과";
  const title = o.error
    ? video
      ? "영상을 만들지 못했어요"
      : "사진을 만들지 못했어요"
    : video
      ? `영상 · ${lengthLabel(S.p)}${ready ? " · " + ext : ""}`
      : many && o.all
        ? `이미지 ${n}장 · 사진 ${S.p.items.length}장 모두`
        : `이미지 · 사진 ${timeline(S.p).groups[o.scene]?.count || S.p.items.length}장`;
  const view = ready
    ? video
      ? `<video data-key="v${o.files[0].url}" src="${o.files[0].url}" autoplay muted loop playsinline aria-label="${label}"></video>`
      : `<div class="shots ${shown.length > 1 ? "many" : ""}">${shown.map((f, i) => `<img src="${f.url}" alt="${label} ${i + 1}">`).join("")}</div>`
    : `<canvas data-t="loop" style="aspect-ratio:${r(S.p)}" role="img" aria-label="미리보기"></canvas>`;
  const quality = btn(
    "quality",
    S.quality === "1080" ? "1080p" : "720p",
    "txt acc",
    `aria-label="크기 바꾸기, 지금 ${S.quality}"`,
  );
  let foot;
  if (o.error)
    foot = `<p class="note center">${esc(o.error)}</p>${btn("make:" + o.kind, "다시 만들기", "pri")}${video ? btn("make:image", "사진으로 저장", "txt wide") : ""}`;
  else {
    const row = video
      ? seg(
          [
            [0.5, "0.5×", "느리게"],
            [1, "1×", "보통"],
            [1.5, "1.5×", "빠르게"],
            [2, "2×", "더 빠르게"],
          ].map(([v, t, l]) => ["speed:" + v, t, S.p.speed === v, l]),
          "dark",
        ) + quality
      : (n > 1
          ? seg(
              [
                ["scope:all", `모든 장면 ${n}장`, o.all],
                ["scope:one", "이 장면만", !o.all],
              ],
              "dark",
            )
          : `<span class="sub">${S.p.ratio} · PNG</span><i></i>`) + quality;
    foot = `<div class="out-row">${row}</div>${S.busy?.note || (ready && ext === "WebM") ? `<p class="note center">${S.busy?.note || "이 브라우저는 MP4를 만들지 못해 WebM으로 저장해요."}</p>` : ""}${
      S.busy
        ? progress()
        : o.canShare
          ? btn(
              "share",
              shown.length > 1 ? `${shown.length}장 저장·공유` : "저장·공유",
              "pri",
            ) + (isNative() ? "" : btn("download", "파일로 저장", "txt wide"))
          : btn(
              "download",
              shown.length > 1
                ? `${shown.length}장 파일로 저장`
                : "파일로 저장",
              "pri",
            )
    }`;
  }
  return `${bar(title)}<div class="out-view">${view}</div>${foot}`;
}
function modal() {
  if (S.sheet === "src") return source();
  if (S.sheet === "out") return output();
  if (S.sheet === "wait")
    return `<div class="wait" role="status"><h2 tabindex="-1">${esc(S.busy?.note || "")}</h2><span class="spin" aria-hidden="true"></span></div>`;
  if (S.sheet === "menu")
    return `${bar(esc(S.projects.find((p) => p.id === S.menu)?.title))}${btn("rename:" + S.menu, "이름 바꾸기", "item")}${btn("delete:" + S.menu, "삭제", "item red")}`;
  return "";
}
const pages = { intro, home, browse, denied, edit, library, settings, privacy };
export function screen() {
  const small = size(),
    dim = ["src", "menu", "out", "wait"].includes(S.sheet);
  let html = `<div class="view ${small}" data-key="${S.route}" ${dim || S.peek ? "inert" : ""}>${pages[S.route]()}</div>`;
  if (dim)
    html += `<button type="button" class="dim" data-key="dim" data-a="shut" tabindex="-1" aria-hidden="true"></button><div class="sheet modal ${S.sheet}" data-key="s-${S.sheet}" role="dialog" aria-modal="true">${modal()}</div>`;
  else if (S.sheet && S.route === "edit") {
    const q = low();
    if (q)
      html += `<div class="sheet low ${S.size.land ? "land" : ""}" data-key="low" role="dialog" aria-label="${q[0]}">${bar(q[0], q[2], q[3])}${q[1]}</div>`;
  }
  if (S.peek)
    html += `<div class="peek" data-key="peek" role="dialog" aria-label="사진 크게 보기" data-a="unpeek"><img src="${S.peek.src}" alt="크게 본 사진">${btn("unpeek", "닫기", "txt")}</div>`;
  return html;
}
