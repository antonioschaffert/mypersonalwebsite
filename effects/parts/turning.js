// Carries a change from 0 to 1 and back. It happens by itself every few seconds, or when someone clicks.
// Or you decide: set `at` to a number from 0 to 1, for example how far the page is scrolled.
function turning(el, read, { seconds = 5, still = 1, changed } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let p = 0, goal = 0, rest = 0, first = true, shown = still;
  const flip = () => { goal = 1 - goal; rest = 0; first = false; };
  const click = () => {
    if (calm.matches) shown = shown ? 0 : still; else flip();
    changed?.();
  };
  el.addEventListener('click', click);
  return {
    step(dt) {
      const { at, every } = read();
      if (typeof at === 'number') return p = Math.min(1, Math.max(0, at));
      if (!dt) return shown;                                  // visitors who prefer less motion get a picture, and a click changes it
      if (p !== goal) { const way = dt / (typeof seconds === 'function' ? seconds() : seconds); p = goal > p ? Math.min(goal, p + way) : Math.max(goal, p - way); }
      else if (every > 0 && (rest += dt) > (first ? Math.min(2.5, every) : every)) flip();
      return p;
    },
    remove() { el.removeEventListener('click', click); },
  };
}
