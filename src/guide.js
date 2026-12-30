import { S, app } from "./state.js";
import { isFull } from "./core.js";
import * as store from "./storage.js";

/* Short tips, shown once per screen beside the thing they talk about. They can
   be skipped at any point. The guide below tells the whole way in one go. `move` is the gesture
   the little finger plays. */
export const TOURS = {
  home: [
    [
      ".shapes",
      "tap",
      "만들고 싶은 모양부터 골라요",
      "어울리는 템플릿만 아래에 보여드려요",
    ],
  ],
  album: [
    [
      ".album-btn",
      "tap",
      "먼저 앨범을 골라 보세요",
      "원하는 앨범의 사진만 날짜별로 모아 보여드려요",
    ],
  ],
  pick: [
    [
      ".roll",
      "tap",
      "사진을 누르면 담겨요",
      "옆으로 밀거나 화살표를 누르면 날짜가 바뀌어요",
    ],
    [
      ".dock",
      "tap",
      "담은 사진을 누르면 빠져요",
      "언제든 다른 사진으로 바꿀 수 있어요",
    ],
  ],
  ground: [
    [
      ".stage",
      "tap edge",
      "배경을 누르면 색이 바뀌어요",
      "누를 때마다 다른 색을 보여드려요. ‘배경’에서 없애거나 내 사진을 깔 수도 있어요",
    ],
  ],
  edit: [
    [
      ".stage",
      "tap",
      "사진을 눌러 크게 편집해요",
      "사진을 움직여 위치를 맞추고, 두 손가락을 벌리거나 오므려 크기를 바꿔 보세요",
    ],
    [
      ".stage",
      "hold",
      "길게 눌러 사진을 옮겨요",
      "다른 사진 위에 놓으면 순서가 바뀌고, 아래로 끌면 삭제돼요",
    ],
    [
      ".kit-tabs",
      "tap",
      "누르면 바로 바뀌어요",
      "프레임, 배경, 스티커, 필터를 골라 보세요. 모양과 비율은 오른쪽 위에 있어요",
    ],
  ],
};
/* The guide: one page per scene of the opening story. */
export const LESSONS = [
  [
    "템플릿을 골라요",
    [
      "여러 컷과 네 컷 중에 골라요",
      "아래에 나온 템플릿을 누르면 시작돼요",
      "편집할 때 언제든 바꿀 수 있어요",
    ],
  ],
  [
    "사진을 담아요",
    [
      "맨 위 제목을 눌러 앨범을 골라요",
      "사진을 누르면 담겨요",
      "넘겨보기에서는 한 장씩 밀면서 볼 수 있어요",
    ],
  ],
  [
    "취향대로 꾸며요",
    [
      "사진을 누르면 위치와 크기를 바꿀 수 있어요",
      "배경을 누르면 색이 바뀌어요",
      "사진을 길게 누르면 옮기거나 지울 수 있어요",
    ],
  ],
  [
    "완성해서 공유해요",
    [
      "‘사진 저장’이나 ‘영상’을 누르면 완성돼요",
      "사진이나 영상으로 공유해요",
      "만든 작업은 보관함에 저장돼요",
    ],
  ],
];
// A new key when the tips change, so that they are shown once more.
const KEY = "tour2-";
/** Only tips whose subject is on the screen. */
const tips = (id) =>
  TOURS[id].filter(
    ([to, move]) =>
      document.querySelector("#app " + to) &&
      !(move === "tap edge" && S.p && isFull(S.p)),
  );
export async function begin(id) {
  // Example photos have no albums, and four large photos no background: those
  // tips wait for a piece that has them.
  const ids = [],
    list = [];
  for (const one of { pick: ["album", "pick"], edit: ["ground", "edit"] }[
    id
  ] || [id]) {
    if (await store.getSetting(KEY + one)) continue;
    const found = tips(one);
    if (found.length) ids.push(one);
    list.push(...found);
  }
  if (!list.length || S.tour || S.sheet || S.busy) return;
  S.tour = { id, ids, step: 0, list };
  document.querySelector("#toast")?.classList.remove("show");
  app.render();
  document.querySelector("#app .tour h2")?.focus({ preventScroll: true });
}
const seen = (id) => store.setSetting(KEY + id, true).catch(() => {});
export function next() {
  const { ids, step, list } = S.tour;
  if (step + 1 < list.length) S.tour = { ...S.tour, step: step + 1 };
  else {
    ids.forEach(seen);
    S.tour = null;
  }
  app.render();
  document.querySelector("#app .tour h2")?.focus({ preventScroll: true });
}
export function skip() {
  for (const id of Object.keys(TOURS)) seen(id);
  S.tour = null;
  app.render();
}
export function view() {
  if (!S.tour) return "";
  const { id, step, list } = S.tour,
    [, move, title, text] = list[step];
  return `<div class="tour" data-key="tour" role="dialog" aria-modal="true" aria-label="사용법"><div class="spot" data-live="1"><i class="hand ${move}" data-key="${id}${step}"></i></div><div class="tip glass" data-live="1">${list.length > 1 ? `<p class="count">${step + 1} / ${list.length}</p>` : ""}<h2 tabindex="-1">${title}</h2><p>${text}</p><div><button type="button" class="txt" data-a="tour-skip">건너뛰기</button><button type="button" class="pri" data-a="tour-next">${step + 1 < list.length ? "다음" : "시작하기"}</button></div></div></div>`;
}
/** Puts the light on its target and the words where there is room. */
export function place() {
  if (!S.tour) return;
  const root = document.querySelector("#app"),
    spot = root.querySelector(".spot"),
    tip = root.querySelector(".tip"),
    to = root.querySelector(S.tour.list[S.tour.step][0]);
  if (!spot || !to) return;
  const r = to.getBoundingClientRect(),
    H = root.clientHeight,
    W = root.clientWidth,
    pad = S.tour.id === "edit" && r.height > 200 ? -8 : 6,
    left = Math.max(6, r.left - pad),
    top = Math.max(6, r.top - pad),
    right = Math.min(W - 6, r.right + pad),
    bottom = Math.min(H - 6, r.bottom + pad);
  Object.assign(spot.style, {
    left: left + "px",
    top: top + "px",
    width: right - left + "px",
    height: bottom - top + "px",
  });
  const h = tip.offsetHeight,
    below = H - bottom - 12;
  tip.style.top =
    (below > h
      ? bottom + 12
      : top - 12 > h
        ? top - 12 - h
        : Math.max(12, H - h - 20)) + "px";
}
