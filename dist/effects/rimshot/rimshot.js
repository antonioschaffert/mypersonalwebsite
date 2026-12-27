// Rimshot, by Tony Schaffert. https://tonyschaffert.com/effects/rimshot/
// A background in one file. Nothing to install.
//
//   import rimshot from './rimshot.js'
//   const fx = rimshot(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { background: '#e8fb70', dot: '#16101a', gap: 26, dotSize: 0.34, power: 1, every: 3.4 };

export default function rimshot(el, options) {
  let o = { ...defaults, ...options }, W = 0, H = 0, now = 0, next = 0.4;
  const hits = [];
  const box = fill(el, (w, h, dpr) => { W = w; H = h; c.setTransform(dpr, 0, 0, dpr, 0, 0); run?.refresh(); });
  const c = box.canvas.getContext('2d');
  // Ba (low, left), dum (low, right), tss (wide and shivering, from the middle).
  const hit = (x, y, at, kind) => { hits.push({ x, y, at, kind }); if (hits.length > 12) hits.shift(); };
  const joke = at => { hit(W * 0.26, H * 0.62, at, 'drum'); hit(W * 0.74, H * 0.62, at + 0.2, 'drum'); hit(W * 0.5, H * 0.4, at + 0.52, 'crash'); };
  const run = loop(el, (t, dt) => {
    now = t;
    if (!dt) { hits.length = 0; joke(t - 0.95); }
    else if (t > next) { joke(t); next = t + o.every; }
    c.fillStyle = o.background; c.fillRect(0, 0, W, H);
    c.fillStyle = o.dot; c.beginPath();
    const g = o.gap, base = g * o.dotSize * 0.42, reach = Math.hypot(W, H), live = hits.filter(h => t >= h.at && t - h.at < 2.4);
    const cols = Math.ceil(W / g) + 1, rows = Math.ceil(H / g) + 1, ox = (W - (cols - 1) * g) / 2, oy = (H - (rows - 1) * g) / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      let x = ox + i * g, y = oy + j * g, r = base;
      for (const h of live) {
        const age = t - h.at, dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy) || 1, crash = h.kind === 'crash';
        const front = age * reach * (crash ? 0.62 : 0.4), wide = crash ? g * 4.2 : g * 2.2, k = (d - front) / wide;
        if (k > 2.4 || k < -5) continue;
        const swell = Math.exp(-k * k) * Math.exp(-age * (crash ? 1.5 : 2.4)) * o.power;
        const shiver = crash ? 1 + 0.35 * Math.sin(age * 60 + i * 2.1 + j * 1.7) : 1;
        r += swell * g * (crash ? 0.42 : 0.5) * shiver;
        x += dx / d * swell * g * 0.45; y += dy / d * swell * g * 0.45;
      }
      r = Math.min(r, g * 0.72);
      c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832);
    }
    c.fill();
  });
  const tap = e => { const b = el.getBoundingClientRect(); hit(e.clientX - b.left, e.clientY - b.top, now, 'crash'); next = now + o.every; };
  el.addEventListener('pointerdown', tap);
  box.size();
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    destroy() { run.stop(); el.removeEventListener('pointerdown', tap); box.remove(); },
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
