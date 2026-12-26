import { S, app } from "./state.js";
import * as store from "./storage.js";

/* Short tips, shown once per screen beside the thing they talk about. They can
   be skipped at any point and replayed from settings. `move` is the gesture
   the little finger plays. */
export const TOURS = {
  home: [
    [
      ".tpls",
      "side",
      "마음에 드는 분위기를 골라요",
      "옆으로 밀면 다른 템플릿이 나와요",
    ],
  ],
  pick: [
    [
      ".flip",
      "side",
      "날짜를 넘겨요",
      "옆으로 밀거나 아래 막대를 문질러요. 누르면 그날 사진이 펼쳐져요",
    ],
    [
      ".flip",
      "up",
      "위로 밀면 템플릿에 쏙",
      "사진을 눌러도 들어가요. 길게 누르면 크게 보여요",
    ],
    [
      ".dock",
      "tap",
      "담은 사진을 누르면 빠져요",
      "자리가 비면 다른 사진을 넣을 수 있어요",
    ],
  ],
  edit: [
    [
      ".stage",
      "tap",
      "사진을 누르면 커져요",
      "크게 연 채로 옆으로 밀면 다음 사진, 아래로 밀면 닫혀요",
    ],
    [
      ".stage",
      "tap",
      "배경을 누르면 색이 바뀌어요",
      "톡톡 누를 때마다 다른 색이 번져요",
    ],
    [
      ".stage",
      "hold",
      "길게 누르면 사진이 들려요",
      "다른 사진 위에 놓으면 자리를 바꾸고, 아래로 가져가면 빠져요",
    ],
    [
      ".cluster",
      "tap",
      "재생 · 배경 · 비율 · 테마",
      "전체 분위기는 여기서 한 번에 바꿔요",
    ],
  ],
};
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
export const replay = () =>
  Promise.all(
    Object.keys(TOURS).map((id) => store.setSetting("tour-" + id, false)),
  );
export function view() {
  if (!S.tour) return "";
  const { id, step } = S.tour,
    list = TOURS[id],
    [, move, title, text] = list[step];
  return `<div class="tour" data-key="tour" role="dialog" aria-modal="true" aria-label="사용법"><div class="spot" data-live="1"><i class="hand ${move}" data-key="${id}${step}"></i></div><div class="tip glass" data-live="1">${list.length > 1 ? `<p class="count">${step + 1} / ${list.length}</p>` : ""}<h2 tabindex="-1">${title}</h2><p>${text}</p><div><button type="button" class="txt" data-a="tour-skip">건너뛰기</button><button type="button" class="pri" data-a="tour-next">${step + 1 < list.length ? "다음" : "알겠어요"}</button></div></div></div>`;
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
