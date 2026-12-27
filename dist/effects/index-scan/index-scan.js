// Index scan, by Tony Schaffert. https://tonyschaffert.com/effects/index-scan/
// A background in one file. Nothing to install.
//
//   import indexScan from './index-scan.js'
//   const fx = indexScan(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { background: '#05070b', row: '#1a2430', match: '#45dcff', scan: '#ffc63b', rowHeight: 26, matches: 0.16, speed: 1 };

export default function indexScan(el, options) {
  let o = { ...defaults, ...options }, W = 0, H = 0, head = 0, pass = 1, hover = -1, heat = [];
  const box = fill(el, (w, h, dpr) => { W = w; H = h; heat = []; c.setTransform(dpr, 0, 0, dpr, 0, 0); run?.refresh(); });
  const c = box.canvas.getContext('2d');
  const rand = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const run = loop(el, (t, dt) => {
    const rh = o.rowHeight, rows = Math.ceil(H / rh), cols = Math.max(3, Math.round(W / 170)), cw = W / cols, bar = rh * 0.38;
    const from = Math.floor(head);
    head += dt * 13 * o.speed;
    if (!dt) { head = rows * 0.62; for (let r = 0; r < head; r++) heat[r] = rand(r, 0, pass) < o.matches ? 1 : 0; }
    for (let r = Math.max(0, from); r < Math.min(rows, Math.floor(head)); r++) if (rand(r, 0, pass) < o.matches) heat[r] = 1.6;
    if (head > rows + 14) { head = -2; pass++; }          // a short rest, then the next query
    c.fillStyle = o.background; c.fillRect(0, 0, W, H);
    for (let r = 0; r < rows; r++) {
      const y = r * rh, hot = r === hover ? Math.max(0.75, heat[r] || 0) : heat[r] || 0;
      if (heat[r]) heat[r] = Math.max(0, heat[r] - dt * 0.42);
      if (hot > 0) { c.globalAlpha = Math.min(1, hot) * 0.16; c.fillStyle = o.match; c.fillRect(0, y, W, rh - 1); }
      const near = Math.max(0, 1 - Math.abs(r - head) / 2.5);
      for (let k = 0; k < cols; k++) {
        const w = cw * (0.22 + rand(r, k + 1, 3) * 0.55), x = k * cw + cw * 0.12;
        c.globalAlpha = 0.55 + rand(k, r, 9) * 0.45; c.fillStyle = o.row;
        c.beginPath(); c.roundRect(x, y + (rh - bar) / 2, w, bar, bar / 2); c.fill();
        // Matching cells fill up left to right, like results arriving.
        if (hot > 0) { const fillTo = Math.min(1, Math.max(0, (1.6 - (heat[r] || 0.8)) * 5 - k * 0.22)); if (fillTo > 0) { c.globalAlpha = Math.min(1, hot); c.fillStyle = o.match; c.beginPath(); c.roundRect(x, y + (rh - bar) / 2, Math.max(bar, w * fillTo), bar, bar / 2); c.fill(); } }
        else if (near) { c.globalAlpha = near * 0.35; c.fillStyle = o.scan; c.beginPath(); c.roundRect(x, y + (rh - bar) / 2, w, bar, bar / 2); c.fill(); }
      }
    }
    const y = head * rh;
    if (y > -rh && y < H + rh) {
      const g = c.createLinearGradient(0, y - rh * 3, 0, y);
      g.addColorStop(0, o.scan + '00'); g.addColorStop(1, o.scan + '38');
      c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, y - rh * 3, W, rh * 3);
      c.fillStyle = o.scan; c.fillRect(0, y - 1, W, 2);
    }
    c.globalAlpha = 1;
  });
  const move = e => { hover = Math.floor((e.clientY - el.getBoundingClientRect().top) / o.rowHeight); }, leave = () => { hover = -1; };
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
  box.size();
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    destroy() { run.stop(); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); box.remove(); },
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
