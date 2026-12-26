import { S } from "./state.js";
import { RATIOS } from "./core.js";
import { TEMPLATES } from "./templates.js";
import { calm } from "./motion.js";
import * as stage from "./stage.js";

/* The first screen: what was made lately, and a feed of templates. The
   templates in view play one after another, so the feed feels alive. */
export const shapeOf = (t) => RATIOS[t.set.ratio || "9:16"].join("/");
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
