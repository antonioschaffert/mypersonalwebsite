// While one page turns into the next, the browser draws the transition over everything and clicks land on nothing.
// So a click finishes the transition at once, then goes to whatever was under the pointer.
document.addEventListener('click', e => {
  const root = document.documentElement;
  if (!e.isTrusted || e.target !== root || root.matches('.viewer-opening, .viewer-closing')) return;
  const playing = document.getAnimations().filter(a => a.effect?.pseudoElement?.startsWith('::view-transition'));
  if (!playing.length) return;
  playing.forEach(a => a.finish());
  let tries = 10;
  requestAnimationFrame(function again() {
    const under = document.elementFromPoint(e.clientX, e.clientY);
    if (under && under !== root) under.dispatchEvent(new MouseEvent('click', e));
    else if (tries--) requestAnimationFrame(again);
  });
});
