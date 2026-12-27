// Neon sign, by Tony Schaffert. https://tonyschaffert.com/effects/neon-sign/
// A text effect in one file. Nothing to install.
//
//   import neonSign from './neon-sign.js'
//   const fx = neonSign(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { color: '#37dcf5', second: '#ffc63b', off: '#2a2f3a', glow: 1, flicker: 1, every: 0 };

export default function neonSign(el, options) {
  let o = { ...defaults, ...options };
  const { chars, restore } = letters(el);
  const last = Math.max(...chars.map(s => s.word));
  // Each tube catches at its own moment. One of them never quite settles.
  const deal = () => chars.map((s, i) => ({ at: 0.25 + Math.random() * 1.1, seed: Math.random() * 99, loose: chars.length > 3 && i === (chars.length * 0.62 | 0) }));
  let tubes = deal(), shown = [];
  const paint = (s, i, on) => {
    on = Math.round(on * 8) / 8;
    const color = s.word === last && last > 0 ? o.second : o.color, key = on + color + o.off + o.glow;
    if (shown[i] === key) return;
    shown[i] = key;
    const a = Math.round(on * 100), g = o.glow;
    s.style.color = `color-mix(in srgb, color-mix(in srgb, #fff 72%, ${color}) ${a}%, ${o.off})`;
    s.style.textShadow = on ? [[0.02, 95], [0.09, 80], [0.24, 55], [0.6, 34]].map(([r, k]) => `0 0 ${r * g}em color-mix(in srgb, ${color} ${k * on}%, transparent)`).join(',') : 'none';
  };
  const run = loop(el, (t, dt) => {
    if (o.every && dt && t > o.every) { tubes = deal(); return run.restart(); }
    chars.forEach((s, i) => {
      const q = tubes[i], age = t - q.at, n = Math.sin(Math.floor(t * 24) * 12.9898 + q.seed * 78.2) * 43758.5, dice = n - Math.floor(n);
      let on = 1;
      if (!dt) on = q.loose ? 0.4 : 1;
      else if (age < 0) on = 0;
      else if (age < 0.5) on = dice < 0.35 + age * 0.9 ? 1 : 0.12;                    // catching
      else if (q.loose && Math.sin(t * 1.3 + q.seed) > 0.55) on = dice < 0.5 * o.flicker ? 0.18 : 0.8;
      else if (dice < 0.0012 * o.flicker) on = 0.5;
      paint(s, i, on);
    });
  });
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    replay() { tubes = deal(); run.restart(); },
    destroy() { run.stop(); restore(); },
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
