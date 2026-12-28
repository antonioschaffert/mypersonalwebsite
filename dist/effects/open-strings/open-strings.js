// Open strings, by Tony Schaffert. https://tonyschaffert.com/effects/open-strings/
// A background in one file. Nothing to install.
//
//   import openStrings from './open-strings.js'
//   const fx = openStrings(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { background: '#2b0f12', string: '#d9a566', ring: '#fff1cc', strings: 12, thickness: 1, pull: 1, sustain: 1, every: 3 };

export default function openStrings(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, gap = 1, wires = [], clock = 0, next = 0.5, seen = -9;
  const N = 72;                                                              // points along each string
  const box = fill(el, (w, h, dpr) => { W = w; H = h; c.setTransform(dpr, 0, 0, dpr, 0, 0); string(); run?.refresh(); });
  const c = box.canvas.getContext('2d');
  // Thin and quick at the top, thick and slow at the bottom.
  function string() {
    const n = Math.round(o.strings), was = wires;
    gap = H / n;
    wires = Array.from({ length: n }, (_, i) => { const low = n > 1 ? i / (n - 1) : 0; return { y: gap * (i + 0.5), u: was[i]?.u ?? new Float32Array(N), v: was[i]?.v ?? new Float32Array(N), old: new Float32Array(N), wide: 1.1 + low * 3.3, fast: 5.4 - low * 2.7, give: 0.85 + (i * 0.618 % 1) * 0.7, hot: 0, hand: null }; });
  }
  const mouse = { x: 0, y: 0, on: false }, ghost = { x: 0, y: 0, on: false };
  const limit = w => Math.min(gap * 1.5, 150) * w.give * o.pull;
  // A pick moves from one height to another. Every string on the way catches on it, and slips off once it is pulled too far.
  function sweep(hand, x, y) {
    const from = hand.on ? hand.y : y;
    for (const w of wires) {
      if (w.hand || (from - w.y) * (y - w.y) > 0 || from === y) continue;
      const far = y - w.y, most = limit(w);
      if (Math.abs(far) < most) { w.hand = hand; continue; }
      const k = Math.min(0.96, Math.max(0.04, x / W)) * (N - 1);             // too quick to see it caught: straight to the pluck
      for (let i = 1; i < N - 1; i++) w.u[i] += Math.sign(far) * most * 0.8 * (i < k ? i / k : (N - 1 - i) / (N - 1 - k));
    }
    Object.assign(hand, { x, y, on: true });
  }
  const free = hand => { hand.on = false; for (const w of wires) if (w.hand === hand) w.hand = null; };
  function move(w, dt) {
    const { u, v, hand } = w;
    if (hand && Math.abs(hand.y - w.y) > limit(w)) w.hand = null;
    const C = (2 * w.fast * (N - 1)) ** 2, slow = Math.exp(-dt * (w.hand ? 26 : 1.05 / Math.max(0.05, o.sustain)));
    for (let i = 1; i < N - 1; i++) v[i] = (v[i] + (C * (u[i - 1] + u[i + 1] - 2 * u[i]) + 70 * (v[i - 1] + v[i + 1] - 2 * v[i])) * dt) * slow;
    for (let i = 1; i < N - 1; i++) u[i] += v[i] * dt;
    if (w.hand) { const k = Math.round(Math.min(0.97, Math.max(0.03, w.hand.x / W)) * (N - 1)); u[k] += (w.hand.y - w.y - u[k]) * 0.2; v[k] = 0; }
  }
  const mix = (a, b, t) => `rgb(${[1, 3, 5].map(i => { const p = parseInt(a.slice(i, i + 2), 16), q = parseInt(b.slice(i, i + 2), 16); return Math.round(p + (q - p) * t); })})`;
  const line = (u, y) => { c.moveTo(0, y); for (let i = 1; i < N - 1; i++) { const x = i / (N - 1) * W; c.quadraticCurveTo(x, y + u[i], x + W / (N - 1) / 2, y + (u[i] + u[i + 1]) / 2); } c.lineTo(W, y); };

  const run = loop(el, (t, dt) => {
    clock = t;
    const still = !dt;
    if (still) { wires.forEach((w, i) => { w.hand = null; w.v.fill(0); const k = N * (0.3 + 0.4 * (i * 0.618 % 1)); for (let j = 0; j < N; j++) w.u[j] = i % 4 === 1 ? gap * 0.5 * (j < k ? j / k : (N - 1 - j) / (N - 1 - k)) : 0; }); }
    else {
      // Left alone, it strums itself: down, then up.
      if (!ghost.on && o.every && t > next && t - seen > 2.5) Object.assign(ghost, { on: true, start: t, down: !ghost.down, y: ghost.down ? H + 5 : -5, x: W * (0.2 + Math.random() * 0.6) });
      if (ghost.on) { const k = (t - ghost.start) / 1.1, e = k * k * (3 - 2 * k), y = -5 + (H + gap * 2.5) * e; sweep(ghost, ghost.x + Math.sin(t * 3) * dt * 60, ghost.down ? y : H - y); if (k >= 1) { free(ghost); next = t + o.every; } }
      const count = Math.max(1, Math.ceil(dt * 900));
      for (const w of wires) { w.old.set(w.u); for (let k = 0; k < count; k++) move(w, dt / count); }
    }
    c.fillStyle = o.background; c.fillRect(0, 0, W, H);
    c.lineJoin = 'round'; c.fillStyle = mix(o.background, o.string, 0.16);
    for (let f = 1; f < 13; f++) c.fillRect(W * 1.42 * (1 - 2 ** (-f / 12)) + W * 0.02, 0, 2.5, H);      // frets, spaced like real ones
    for (const w of wires) { c.beginPath(); c.strokeStyle = 'rgba(0,0,0,.34)'; c.lineWidth = w.wide * o.thickness + 1; line(w.u, w.y + 7 + w.wide * 2); c.stroke(); }
    for (const w of wires) {
      let most = 0; for (const u of w.u) most = Math.max(most, Math.abs(u));
      w.hot += (Math.min(1, most / (gap * 0.55)) - w.hot) * (still ? 1 : Math.min(1, dt * 14));
      const color = mix(o.string, o.ring, w.hot);
      if (!still && w.hot > 0.03) {                                          // the blur between one frame and the next
        c.beginPath(); c.moveTo(0, w.y);
        for (let i = 1; i < N; i++) c.lineTo(i / (N - 1) * W, w.y + w.u[i]);
        for (let i = N - 2; i > 0; i--) c.lineTo(i / (N - 1) * W, w.y + w.old[i]);
        c.closePath(); c.globalAlpha = 0.26; c.fillStyle = color; c.fill(); c.globalAlpha = 1;
      }
      c.beginPath(); c.strokeStyle = color; c.lineWidth = w.wide * o.thickness; line(w.u, w.y); c.stroke();
    }
  });
  const go = e => { const b = el.getBoundingClientRect(); seen = clock; if (ghost.on) free(ghost); if (clock) sweep(mouse, e.clientX - b.left, e.clientY - b.top); };
  const out = () => { free(mouse); next = clock + 1.5; };
  const events = [['pointermove', go], ['pointerdown', go], ['pointerleave', out], ['pointercancel', out]];
  for (const [name, fn] of events) el.addEventListener(name, fn);
  box.size();
  return {
    set(more) { const n = o.strings; o = { ...o, ...more }; if (o.strings !== n) string(); run.refresh(); },
    destroy() { run.stop(); for (const [name, fn] of events) el.removeEventListener(name, fn); box.remove(); },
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
