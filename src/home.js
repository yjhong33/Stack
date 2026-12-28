import { S } from "./state.js";
import { TEMPLATES } from "./templates.js";
import { calm } from "./motion.js";
import * as stage from "./stage.js";

/* The first screen: the shape of the result, and its two templates, which
   play one after another. */
let timer = 0,
  turn = 0;
export function opened() {
  clearTimeout(timer);
  if (calm()) return;
  turn = 0;
  timer = setTimeout(next, 500);
}
function next() {
  if (S.route !== "home") return;
  const seen = [...document.querySelectorAll("#app .tpl")].filter((el) => {
    const r = el.getBoundingClientRect(),
      mid = (r.top + r.bottom) / 2;
    return mid > 60 && mid < innerHeight - 90;
  });
  if (seen.length && !S.sheet && !document.hidden)
    stage.present(TEMPLATES[seen[turn++ % seen.length].dataset.n].id);
  timer = setTimeout(next, 4200);
}
