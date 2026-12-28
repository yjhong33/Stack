import { S, app } from "./state.js";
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
  pick: [
    [
      ".flip",
      "side",
      "옆으로 밀어 날짜를 바꿔요",
      "아래 그래프를 밀면 더 빨리 넘어가요",
    ],
    [
      ".flip",
      "up",
      "사진을 위로 밀면 추가돼요",
      "날짜를 누르면 그날 사진이 펼쳐져요. 길게 누르면 크게 볼 수 있어요",
    ],
    [
      ".dock",
      "tap",
      "추가한 사진을 누르면 빠져요",
      "언제든 다른 사진으로 바꿀 수 있어요",
    ],
  ],
  edit: [
    [
      ".stage",
      "tap",
      "사진을 눌러 하나씩 편집해요",
      "옆으로 밀면 다음 사진, 아래로 밀면 닫혀요",
    ],
    [
      ".stage",
      "tap edge",
      "배경을 누르면 색이 바뀌어요",
      "누를 때마다 다른 색을 보여드려요",
    ],
    [
      ".stage",
      "hold",
      "길게 눌러 사진을 옮겨요",
      "다른 사진 위에 놓으면 순서가 바뀌고, 아래로 끌면 삭제돼요",
    ],
    [
      ".tools",
      "tap",
      "한 줄로 모두 꾸며요",
      "모양, 종이, 비율, 필터는 ‘스타일’에 모여 있어요",
    ],
  ],
};
/* The guide: one page per scene of the opening story. */
export const LESSONS = [
  [
    "템플릿을 골라요",
    [
      "한 장, 네 컷, 여러 장 중에 모양을 골라요",
      "아래에 나온 템플릿을 누르면 시작돼요",
      "편집할 때 언제든 바꿀 수 있어요",
    ],
  ],
  [
    "사진을 담아요",
    [
      "옆으로 밀어 날짜를 바꾸고, 위로 밀어 담아요",
      "아래 그래프를 문지르면 날짜가 빨리 넘어가요",
      "맨 위 제목을 누르면 앨범을 바꿀 수 있어요",
    ],
  ],
  [
    "취향대로 꾸며요",
    [
      "사진을 누르면 그 사진만 크게 편집해요",
      "배경을 누르면 색이 바뀌어요",
      "사진을 길게 누르면 옮기거나 지울 수 있어요",
    ],
  ],
  [
    "완성해서 공유해요",
    [
      "오른쪽 위 ‘다음’을 누르면 완성돼요",
      "사진이나 영상으로 공유해요",
      "만든 작업은 보관함에 저장돼요",
    ],
  ],
];
export async function begin(id) {
  if (S.tour || (await store.getSetting("tour-" + id))) return;
  if (S.sheet || S.busy) return;
  S.tour = { id, step: 0 };
  app.render();
  document.querySelector("#app .tour h2")?.focus({ preventScroll: true });
}
const seen = (id) => store.setSetting("tour-" + id, true).catch(() => {});
export function next() {
  const { id, step } = S.tour;
  if (step + 1 < TOURS[id].length) S.tour = { id, step: step + 1 };
  else {
    seen(id);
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
  const { id, step } = S.tour,
    list = TOURS[id],
    [, move, title, text] = list[step];
  return `<div class="tour" data-key="tour" role="dialog" aria-modal="true" aria-label="사용법"><div class="spot" data-live="1"><i class="hand ${move}" data-key="${id}${step}"></i></div><div class="tip glass" data-live="1">${list.length > 1 ? `<p class="count">${step + 1} / ${list.length}</p>` : ""}<h2 tabindex="-1">${title}</h2><p>${text}</p><div><button type="button" class="txt" data-a="tour-skip">건너뛰기</button><button type="button" class="pri" data-a="tour-next">${step + 1 < list.length ? "다음" : "시작하기"}</button></div></div></div>`;
}
/** Puts the light on its target and the words where there is room. */
export function place() {
  if (!S.tour) return;
  const root = document.querySelector("#app"),
    spot = root.querySelector(".spot"),
    tip = root.querySelector(".tip"),
    to = root.querySelector(TOURS[S.tour.id][S.tour.step][0]);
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
