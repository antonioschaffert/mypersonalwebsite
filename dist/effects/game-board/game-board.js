// Game board, by Tony Schaffert. https://tonyschaffert.com/effects/game-board/
// A background in one file. Nothing to install.
//
//   import gameBoard from './game-board.js'
//   const fx = gameBoard(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { background: '#ad80f4', path: '#16101a', stripe: '#f4e6ff', tile: 84, thickness: 0.34, turns: 1 };

export default function gameBoard(el, options) {
  let o = { ...defaults, ...options }, W = 0, H = 0, cols = 0, rows = 0, tiles = [], over = -1, due = 0;
  const box = fill(el, (w, h, dpr) => { W = w; H = h; c.setTransform(dpr, 0, 0, dpr, 0, 0); deal(); run?.refresh(); });
  const c = box.canvas.getContext('2d');
  function deal() {
    cols = Math.ceil(W / o.tile) + 1; rows = Math.ceil(H / o.tile) + 1;
    tiles = Array.from({ length: cols * rows }, () => ({ from: Math.random() * 2 | 0, turn: 0, k: 1 }));
  }
  const spin = (i, dir = Math.random() < 0.5 ? -1 : 1) => { const s = tiles[i]; if (s && s.k >= 1) { s.from += s.turn; s.turn = dir; s.k = 0; } };
  const ease = k => k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  const run = loop(el, (t, dt) => {
    due += dt * o.turns * tiles.length * 0.06;
    while (due > 1) { due--; spin(Math.random() * tiles.length | 0); }
    const s = o.tile, h = s / 2, ox = (W - cols * s) / 2, oy = (H - rows * s) / 2;
    c.fillStyle = o.background; c.fillRect(0, 0, W, H);
    // Two passes, so a turning tile slides under its neighbors' stripes and not over them.
    for (const [color, width] of [[o.path, s * o.thickness], [o.stripe, s * o.thickness * 0.16]]) {
      c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'butt';
      tiles.forEach((q, i) => {
        if (color === o.path) q.k = Math.min(1, q.k + dt / 0.62);
        const a = (q.from + q.turn * ease(q.k)) * Math.PI / 2, x = ox + (i % cols) * s + h, y = oy + (i / cols | 0) * s + h, C = Math.cos(a), S = Math.sin(a);
        for (const [px, py, start] of [[-h, -h, 0], [h, h, Math.PI]]) {
          c.beginPath(); c.arc(x + px * C - py * S, y + px * S + py * C, h, start + a - 0.012, start + a + Math.PI / 2 + 0.012); c.stroke();
        }
      });
    }
  });
  const move = e => {
    const b = el.getBoundingClientRect(), s = o.tile;
    const x = Math.floor((e.clientX - b.left - (W - cols * s) / 2) / s), y = Math.floor((e.clientY - b.top - (H - rows * s) / 2) / s), i = y * cols + x;
    if (i !== over) { over = i; spin(i, e.movementX < 0 ? -1 : 1); }
  };
  el.addEventListener('pointermove', move);
  box.size();
  return {
    set(more) { const tile = o.tile; o = { ...o, ...more }; if (o.tile !== tile) deal(); run.refresh(); },
    destroy() { run.stop(); el.removeEventListener('pointermove', move); box.remove(); },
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
