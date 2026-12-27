// Punchline, by Tony Schaffert. https://tonyschaffert.com/effects/punchline/
// A text effect in one file. Nothing to install.
//
//   import punchline from './punchline.js'
//   const fx = punchline(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { color: '#ff4f9a', beat: 0.9, force: 1, every: 0 };

export default function punchline(el, options) {
  let o = { ...defaults, ...options };
  const kept = [...el.childNodes], [setup, punch = ''] = el.textContent.split('|').map(s => s.trim());
  const row = (text, css) => { const s = document.createElement('span'); s.style.cssText = `display:block;${css}`; s.textContent = text; return s; };
  const first = row(setup, ''), second = row('', 'margin-top:.35em');
  const words = punch.split(/\s+/).map((w, i) => { const s = document.createElement('span'); s.style.cssText = 'display:inline-block;will-change:transform'; s.textContent = w; second.append(i ? ' ' : '', s); return s; });
  el.replaceChildren(first, second);
  // Ba dum lands the words. The last one is the tss.
  const at = i => o.beat + (i === words.length - 1 ? i * 0.17 + 0.32 : i * 0.17);
  const land = age => age < 0 ? 0 : Math.min(1, age / 0.13);
  const run = loop(el, (t, dt) => {
    if (o.every && dt && t > o.every) return run.restart();
    if (!dt) t = 99;
    let jolt = 0;
    words.forEach((s, i) => {
      const age = t - at(i), k = land(age), big = i === words.length - 1 ? 1.5 : 1;
      if (age > 0.13) jolt += Math.exp(-(age - 0.13) * 13) * Math.sin((age - 0.13) * 60) * big;
      const squash = age > 0.13 ? Math.exp(-(age - 0.13) * 9) * Math.cos((age - 0.13) * 30) * 0.24 * o.force * big : 0;
      const size = 1 + (1 - k * k) * 1.9 * o.force, tilt = (i % 2 ? 1 : -1) * (1 - k) * 0.24 * o.force;
      s.style.opacity = k ? Math.min(1, k * 1.6) : 0; s.style.color = o.color;
      s.style.transform = `scale(${(size + squash).toFixed(3)},${(size - squash).toFixed(3)}) rotate(${tilt.toFixed(3)}rad)`;
    });
    // Everything on the table jumps when a word lands.
    first.style.transform = `translateY(${(jolt * 0.05 * o.force).toFixed(3)}em) rotate(${(jolt * 0.006 * o.force).toFixed(4)}rad)`;
  });
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    replay() { run.restart(); },
    destroy() { run.stop(); el.replaceChildren(...kept); },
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
