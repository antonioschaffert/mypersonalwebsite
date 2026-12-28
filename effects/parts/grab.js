// Lets people take hold of something inside el. find(x, y) returns what is under the pointer, or nothing.
// Scrolling only stops while something is actually held.
function grab(el, { find, hold, drop, pass }) {
  let id = null, last = null;
  const down = e => {
    if (e.button || id !== null || !find(e.clientX, e.clientY, true)) return;
    id = e.pointerId; el.style.cursor = 'grabbing'; hold(e.clientX, e.clientY);
  };
  const move = e => {
    if (e.pointerId === id) return hold(e.clientX, e.clientY);
    if (id !== null || e.pointerType !== 'mouse') return;
    if (last && performance.now() - last.t < 120) pass?.(e.clientX, e.clientY, e.clientX - last.x, e.clientY - last.y);
    last = { x: e.clientX, y: e.clientY, t: performance.now() };
    el.style.cursor = find(e.clientX, e.clientY) ? 'grab' : '';
  };
  const up = e => { if (e.pointerId !== id) return; id = null; el.style.cursor = ''; drop(); };
  const quiet = e => { const p = e.touches ? e.touches[0] : e; if (id !== null || find(p.clientX, p.clientY)) e.preventDefault(); };
  const select = el.style.webkitUserSelect;
  el.style.webkitUserSelect = el.style.userSelect = 'none';
  const list = [[el, 'pointerdown', down], [window, 'pointermove', move], [window, 'pointerup', up], [window, 'pointercancel', up], [el, 'mousedown', quiet], [el, 'touchstart', quiet]];
  for (const [on, name, fn] of list) on.addEventListener(name, fn, { passive: fn !== quiet });
  return { remove() { for (const [on, name, fn] of list) on.removeEventListener(name, fn); el.style.cursor = ''; el.style.webkitUserSelect = el.style.userSelect = select; } };
}
