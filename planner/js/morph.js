/* Update the page in place: compare the new HTML with what is on screen and touch only what differs.
   Scenery, sprites, focus and half-typed text all stay put, so nothing blinks. */
const keyOf = n => n.nodeType !== 1 ? null : n.classList.contains('art') ? 'art' : n.id || (n.dataset.pin && 'pin' + n.dataset.pin) || null;
const alike = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && keyOf(a) === keyOf(b);
function morph(old, now) {
  if (old.isEqualNode(now) && !old.querySelector?.('input,textarea,select,.art')) return;
  let cur = old.firstChild;
  for (const want of [...now.childNodes]) {
    /* If an item was removed above this one, find its match further down rather than rewriting every row. */
    let hit = cur;
    if (cur && !alike(cur, want)) { hit = keyOf(want) ? cur.nextSibling : null; while (hit && !alike(hit, want)) hit = hit.nextSibling; }
    if (!hit) { old.insertBefore(want, cur); continue; }
    while (cur !== hit) { const gone = cur; cur = cur.nextSibling; gone.remove(); }
    cur = hit.nextSibling; patch(hit, want);
  }
  while (cur) { const gone = cur; cur = cur.nextSibling; gone.remove(); }
}
function patch(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  const field = /^(INPUT|TEXTAREA)$/.test(a.tagName), was = field ? a.defaultValue : '', pick = a.tagName === 'SELECT' ? [...a.options].find(o => o.defaultSelected)?.value : null;
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !(a.tagName === 'CANVAS' && /^(width|height)$/.test(name)) && !(a.tagName === 'DETAILS' && name === 'open')) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.tagName === 'TEXTAREA') { if (a.defaultValue !== b.defaultValue) a.defaultValue = b.defaultValue; }
  else morph(a, b);
  /* A field keeps what is typed in it unless the saved value behind it changed. */
  if (field && b.defaultValue !== was) a.value = b.defaultValue;
  if (pick !== null) { const next = [...b.options].find(o => o.defaultSelected)?.value; if (next !== undefined && next !== pick) a.value = next; }
}
function setHTML(el, html) { const t = document.createElement(el.tagName); t.innerHTML = html; morph(el, t); }
