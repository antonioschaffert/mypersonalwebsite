// Spark landing, by Tony Schaffert. https://tonyschaffert.com/effects/spark-landing/
// A text effect in one file. Nothing to install.
//
//   import sparkLanding from './spark-landing.js'
//   const fx = sparkLanding(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { cold: '#5d5a68', from: '#ffa679', to: '#bb8df7', sparks: 120, distance: 420, stay: true, every: 0 };

export default function sparkLanding(el, options) {
  let o = { ...defaults, ...options }, seeds = [];
  const kept = el.style.display;
  if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
  const { show, chars, restore } = letters(el), REACH = 460;
  const box = fill(el, (w, h, dpr) => c.setTransform(dpr, 0, 0, dpr, 0, 0), { css: `left:${-REACH / 2}px;top:${-REACH}px;width:calc(100% + ${REACH * 1.5}px);height:calc(100% + ${REACH * 1.5}px);z-index:1` });
  const c = box.canvas.getContext('2d');
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const deal = () => { seeds = Array.from({ length: 400 }, () => ({ u: Math.random(), v: Math.random(), a: Math.random(), d: Math.random() * 0.55, s: 0.85 + Math.random() * 0.35, r: 0.6 + Math.random() * 1.4 })); };
  const run = loop(el, (t, dt) => {
    if (o.every && dt && t > o.every) { deal(); return run.restart(); }
    if (!dt) t = 9;
    const W = show.offsetWidth, H = show.offsetHeight, a = rgb(o.from), b = rgb(o.to), cold = rgb(o.cold);
    // Letters warm up in the order the sparks reach them, right to left.
    for (const s of chars) {
      const x = (s.offsetLeft + s.offsetWidth / 2) / W, lit = Math.min(1, Math.max(0, (t - 0.5 - (1 - x) * 0.5) * 3.2)), cool = o.stay ? 0 : Math.min(1, Math.max(0, (t - 1.9) / 1.4));
      s.style.color = `rgb(${mix(cold, mix(a, b, x), lit * (1 - cool)).map(Math.round)})`;
    }
    c.clearRect(0, 0, box.canvas.width, box.canvas.height);
    if (t > 2.2) return;
    c.save(); c.translate(REACH / 2, REACH); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const p of seeds.slice(0, o.sparks)) {
      const k = (t - p.d) / p.s; if (k <= 0 || k >= 1) continue;
      const ex = p.u * W, ey = H * (0.25 + p.v * 0.5), sx = ex + o.distance * (0.55 + p.a * 0.6), sy = ey - o.distance * (0.75 + p.v * 0.3), mx = ex + (sx - ex) * 0.6 + 40, my = ey - (ey - sy) * 0.14;
      const at = q => { const i = 1 - q; return [i * i * sx + 2 * i * q * mx + q * q * ex, i * i * sy + 2 * i * q * my + q * q * ey]; };
      const e = 1 - (1 - k) ** 2.2, [x, y] = at(e), [x0, y0] = at(Math.max(0, e - 0.05));
      c.strokeStyle = `rgba(${mix(a, b, p.u).map(Math.round)},${Math.min(1, k * 5, (1 - k) * 5) * 0.85})`; c.lineWidth = p.r;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke();
    }
    c.restore();
  });
  deal(); box.size();
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    replay() { deal(); run.restart(); },
    destroy() { run.stop(); box.remove(); restore(); el.style.display = kept; },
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

// Puts a canvas behind el's content and keeps it sharp when the size changes.
// el has to be positioned for that. :where() carries no weight, so your own CSS always wins, even if it loads later.
let hosts;
function fill(el, onSize, { maxDpr = 2, css = 'inset:0;width:100%;height:100%;z-index:-1' } = {}) {
  const canvas = document.createElement('canvas');
  if (!hosts) {
    hosts = new CSSStyleSheet();
    hosts.replaceSync(':where([data-fx-host]){position:relative;isolation:isolate}');
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, hosts];
  }
  el.dataset.fxHost = '';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = `position:absolute;display:block;pointer-events:none;${css}`;
  el.prepend(canvas);
  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, maxDpr), w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    onSize(w, h, dpr);
  };
  const watch = new ResizeObserver(size);
  watch.observe(canvas);
  return { canvas, size, remove() { watch.disconnect(); canvas.remove(); if (!el.querySelector(':scope > canvas')) delete el.dataset.fxHost; } };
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
