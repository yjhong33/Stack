/* Updates existing elements to match an HTML string, so focus, text input,
   canvases and running animations survive a redraw. */
const key = (n) => (n.nodeType === 1 ? n.getAttribute("data-key") : null);
function attributes(a, b) {
  const canvas = a.nodeName === "CANVAS",
    thumb = a.nodeName === "IMG" && a.hasAttribute("data-thumb");
  // Springs own the position of live elements once they are on screen.
  const live = a.hasAttribute("data-live");
  const moved = thumb && a.dataset.thumb !== b.getAttribute("data-thumb");
  for (const { name } of [...a.attributes]) {
    if (b.hasAttribute(name) || (live && name === "style")) continue;
    if (
      canvas &&
      (["width", "height"].includes(name) || name.startsWith("data-ready"))
    )
      continue;
    if (thumb && name === "src" && !moved) continue;
    a.removeAttribute(name);
  }
  for (const { name, value } of [...b.attributes])
    if (a.getAttribute(name) !== value && !(live && name === "style"))
      a.setAttribute(name, value);
  if (
    ["INPUT", "TEXTAREA"].includes(a.nodeName) &&
    a !== document.activeElement
  ) {
    const v =
      a.nodeName === "INPUT" ? (b.getAttribute("value") ?? "") : b.textContent;
    if (a.value !== v) a.value = v;
  }
}
function children(a, b) {
  const keyed = new Map();
  for (const n of a.childNodes) if (key(n) !== null) keyed.set(key(n), n);
  let at = a.firstChild;
  for (const next of [...b.childNodes]) {
    const k = key(next);
    let node = null;
    if (k !== null) node = keyed.get(k) || null;
    else if (at && key(at) === null) node = at;
    if (node && node.nodeName === next.nodeName) {
      if (node === at) at = at.nextSibling;
      else a.insertBefore(node, at);
      if (node.nodeType === 1) {
        attributes(node, next);
        children(node, next);
      } else if (node.nodeValue !== next.nodeValue)
        node.nodeValue = next.nodeValue;
    } else a.insertBefore(next, at);
  }
  while (at) {
    const gone = at;
    at = at.nextSibling;
    gone.remove();
  }
}
export function patch(el, html) {
  const t = document.createElement("template");
  t.innerHTML = html;
  children(el, t.content);
}
