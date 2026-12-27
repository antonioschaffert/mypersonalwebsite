// Loose letters, by Tony Schaffert. https://tonyschaffert.com/effects/loose-letters/
// A text effect in one file. Nothing to install.
//
//   import looseLetters from './loose-letters.js'
//   const fx = looseLetters(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { gravity: 1, breeze: 1, push: 1, damping: 0.5 };

export default function looseLetters(el, options) {
  let o = { ...defaults, ...options };
  const { show, chars, restore } = letters(el);
  const hang = chars.map((s, i) => { s.style.transformOrigin = '50% -0.12em'; s.style.willChange = 'transform'; return { a: 0, v: 0, pull: 34 + (i * 37 % 11) * 1.6, seed: i * 1.7 }; });
  const run = loop(el, (t, dt) => {
    // Small steps keep the swing steady even when the page drops a frame.
    for (let step = 0; step < 3; step++) hang.forEach((q, i) => {
      const gust = Math.sin(t * 0.9 - i * 0.34) * Math.sin(t * 0.37 + 1) * 3.2 * o.breeze;
      q.v += (-Math.sin(q.a) * q.pull * o.gravity - q.v * (0.5 + o.damping * 3.4) + gust) * dt / 3;
      q.v = Math.max(-6, Math.min(6, q.v));               // a hard swipe swings wide, but never over the top
      q.a += q.v * dt / 3;
    });
    hang.forEach((q, i) => { const a = dt ? q.a : Math.sin(i * 1.9) * 0.1; chars[i].style.transform = `rotate(${a.toFixed(4)}rad)`; });
  });
  let last = null;
  const move = e => {
    const now = performance.now(), b = show.getBoundingClientRect();
    if (last && now - last.t < 120) {
      const dx = e.clientX - last.x, reach = b.height * 0.55;
      if (dx && e.clientY > b.top - reach && e.clientY < b.bottom + reach) chars.forEach((s, i) => {
        const x = b.left + s.offsetLeft + s.offsetWidth / 2, d = Math.abs(x - e.clientX), top = b.top + s.offsetTop;
        if (d < reach && e.clientY > top - reach * 0.5 && e.clientY < top + s.offsetHeight + reach * 0.5) hang[i].v -= Math.max(-9, Math.min(9, dx * 0.34)) * (1 - d / reach) * o.push;
      });
    }
    last = { x: e.clientX, t: now };
  };
  addEventListener('pointermove', move, { passive: true });
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    replay() { hang.forEach((q, i) => { q.v += Math.sin(i * 0.5 + 1) * 9; }); },
    destroy() { run.stop(); removeEventListener('pointermove', move); restore(); },
  };
}

// Calls draw(seconds, delta) while el is on screen, and stops when it is not.
// Visitors who prefer reduced motion get one still frame.
function loop(el, draw, stillAt = 3) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let raf = 0, last = 0, t = 0, seen = false;
  const frame = now => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now; t += dt;
    raf = requestAnimationFrame(frame);
    draw(t, dt);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (!seen) return;
    if (calm.matches) return draw(stillAt, 0);
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  const watch = new IntersectionObserver(list => { seen = list.at(-1).isIntersecting; run(); });
  watch.observe(el);
  calm.addEventListener('change', run);
  return {
    refresh() { if (calm.matches && seen) draw(stillAt, 0); },
    restart() { t = 0; run(); },
    stop() { cancelAnimationFrame(raf); watch.disconnect(); calm.removeEventListener('change', run); },
  };
}

// Wraps every letter in its own span and keeps words whole. Screen readers still get the plain text.
function letters(el, text = el.textContent.trim()) {
  const kept = [...el.childNodes];
  const plain = document.createElement('span'), show = document.createElement('span'), chars = [];
  plain.textContent = text;
  plain.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  show.setAttribute('aria-hidden', 'true');
  show.style.cssText = 'position:relative;display:inline-block';
  text.split(/\s+/).forEach((word, i) => {
    if (i) show.append(' ');
    const w = document.createElement('span');
    w.style.cssText = 'display:inline-block;white-space:nowrap';
    for (const ch of word) {
      const s = document.createElement('span');
      s.style.display = 'inline-block'; s.textContent = ch; s.word = i;
      w.append(s); chars.push(s);
    }
    show.append(w);
  });
  el.replaceChildren(plain, show);
  return { show, chars, restore() { el.replaceChildren(...kept); } };
}
