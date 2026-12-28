// Trampoline, by Tony Schaffert. https://tonyschaffert.com/effects/trampoline/
// A background in one file. Nothing to install.
//
//   import trampoline from './trampoline.js'
//   const fx = trampoline(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { background: '#8fd6ff', net: '#12315c', tight: '#ff4b2e', ball: '#ffe14a', balls: 3, height: 1, give: 1, press: 1 };

export default function trampoline(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, cell = 64, nx = 0, ny = 0, z, v, balls = [], cam, clock = 0;
  const box = fill(el, (w, h, dpr) => { W = w; H = h; c.setTransform(dpr, 0, 0, dpr, 0, 0); build(); run?.refresh(); });
  const c = box.canvas.getContext('2d'), hand = { x: 0, d: 0, on: false, deep: 0 };
  // The net lies flat and we look down at it from one end. s is how big things are at a distance d.
  function build() {
    const up = -1.4 * H, high = H - up;
    cam = { up, high, f: high / 0.66 };
    cell = Math.max(34, Math.min(66, W / 13)); cam.near = cam.f / 1.14; nx = Math.ceil(W / 0.54 / cell) + 3; ny = Math.ceil((cam.f / 0.54 - cam.near) / cell) + 2;
    z = new Float32Array(nx * ny); v = new Float32Array(nx * ny);
    balls = balls.filter(b => b.own).slice(-6);
    for (let i = 0; i < Math.round(o.balls); i++) balls.push(ball(i));
  }
  const see = (x, d, y = 0) => { const s = cam.f / d; return [W / 2 + x * s, cam.up + (cam.high - y) * s, s]; };
  const G = () => 5.4 * H, rise = () => 0.5 * H * o.height;
  const spot = () => { const s = 0.7 + Math.random() * 0.3; return { x: (Math.random() - 0.5) * W * 0.78 / s, d: cam.f / s }; };
  function ball(i) { const at = spot(), r = cell * (0.62 + (i * 0.618 % 1) * 0.34); return { ...at, r, y: r + rise() * (0.35 + (i * 0.38 % 1) * 0.65), vy: 0, vx: 0, vd: 0, big: 0.8 + (i * 0.618 % 1) * 0.35, down: 0 }; }
  const col = x => x / cell + (nx - 1) / 2, row = d => (d - cam.near) / cell;
  // Pushes a dent into the net. It can only go down here; the net brings itself back up.
  function dent(x, d, deep, wide) {
    const ci = col(x), rj = row(d), R = Math.ceil(wide * 2.2);
    for (let j = Math.max(1, Math.round(rj) - R); j <= Math.min(ny - 2, Math.round(rj) + R); j++) for (let i = Math.max(1, Math.round(ci) - R); i <= Math.min(nx - 2, Math.round(ci) + R); i++) {
      const to = -deep * Math.exp(-((i - ci) ** 2 + (j - rj) ** 2) / (wide * wide)), q = j * nx + i;
      if (z[q] > to) { v[q] += (to - z[q]) * 60; z[q] = to; }
    }
  }
  const level = (x, d) => { const a = col(x), b = row(d), i = Math.max(0, Math.min(nx - 2, a | 0)), j = Math.max(0, Math.min(ny - 2, b | 0)), u = a - i, w = b - j, q = j * nx + i; return (z[q] * (1 - u) + z[q + 1] * u) * (1 - w) + (z[q + nx] * (1 - u) + z[q + nx + 1] * u) * w; };
  function step(dt) {
    const C = 1050, slow = Math.exp(-dt * 1.7);
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = j * nx + i; v[q] = (v[q] + (C * (z[q - 1] + z[q + 1] + z[q - nx] + z[q + nx] - 4 * z[q]) - 46 * z[q]) * dt) * slow; }
    for (let q = 0; q < z.length; q++) z[q] += v[q] * dt;
    for (const b of balls) {
      const deep = b.r - b.y, soft = 64 / Math.max(0.3, o.give);
      b.vy += (deep > 0 ? soft * deep - G() * 0.2 : -G()) * dt;
      b.y += b.vy * dt; b.x += b.vx * dt; b.d += b.vd * dt;
      if (deep > 0) { b.down = deep; dent(b.x, b.d, deep, 1.35); b.vx *= 1 - dt * 5; b.vd *= 1 - dt * 5; }
      else if (b.down && b.vy > 0) {                                         // off again: same height, somewhere new
        b.down = 0; b.vy = Math.sqrt(2 * G() * rise() * b.big);
        const to = spot(), air = 2 * b.vy / G(), far = Math.hypot(to.x - b.x, to.d - b.d), most = Math.min(1, W * 0.34 / far);
        b.vx = (to.x - b.x) * most / air; b.vd = (to.d - b.d) * most / air;
      }
    }
    hand.deep += ((hand.on ? cell * 1.25 * o.press : 0) - hand.deep) * Math.min(1, dt * 12);
    if (hand.deep > 1) dent(hand.x, hand.d, hand.deep, 1.5);
  }

  function draw() {
    c.fillStyle = o.background; c.fillRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round';
    const X = new Float32Array(z.length), Y = new Float32Array(z.length), S = new Float32Array(ny);
    for (let j = 0; j < ny; j++) { const s = S[j] = cam.f / (cam.near + j * cell); for (let i = 0; i < nx; i++) { const q = j * nx + i; X[q] = W / 2 + (i - (nx - 1) / 2) * cell * s; Y[q] = cam.up + (cam.high - z[q]) * s; } }
    const tight = [new Path2D(), new Path2D(), new Path2D()], pull = (a, b) => { const e = Math.abs(z[a] - z[b]) / cell; if (e > 0.13) { const p = tight[e > 0.5 ? 2 : e > 0.28 ? 1 : 0]; p.moveTo(X[a], Y[a]); p.lineTo(X[b], Y[b]); } };
    c.strokeStyle = o.net;
    for (let j = ny - 1; j >= 0; j--) {
      c.lineWidth = 3.4 * S[j]; c.beginPath();
      for (let i = 0; i < nx; i++) { const q = j * nx + i; i ? c.lineTo(X[q], Y[q]) : c.moveTo(X[q], Y[q]); if (i) pull(q - 1, q); }
      if (j) for (let i = 0; i < nx; i++) { const q = j * nx + i; c.moveTo(X[q], Y[q]); c.lineTo(X[q - nx], Y[q - nx]); pull(q - nx, q); }
      c.stroke();
    }
    c.strokeStyle = o.tight; tight.forEach((p, i) => { c.globalAlpha = [0.4, 0.75, 1][i]; c.lineWidth = 2.6 + i * 0.7; c.stroke(p); }); c.globalAlpha = 1;
    c.fillStyle = o.net;
    for (const b of balls) {
      const floor = level(b.x, b.d), [x, y, s] = see(b.x, b.d, floor), up = b.y - b.r - floor, soft = 1 / (1 + Math.max(0, up) / (H * 0.35)), r = b.r * s * (1.25 - soft * 0.35);
      c.globalAlpha = 0.5 * soft * Math.min(1, Math.max(0, 1 - (b.r - b.y) / (cell * 0.5))); c.beginPath(); c.ellipse(x, y, r, r * 0.6, 0, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
    for (const b of [...balls].sort((a, e) => e.d - a.d)) {
      const [bx, by, s] = see(b.x, b.d, b.y), r = b.r * s, squash = b.y < b.r ? -0.2 * Math.min(1, (b.r - b.y) / (cell * 2)) : Math.min(0.1, Math.abs(b.vy) / (H * 26));
      c.save(); c.translate(bx, by + r * Math.max(0, -squash)); c.scale(1 - squash * 0.8, 1 + squash);
      c.fillStyle = o.ball; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.fill();
      c.clip(); c.fillStyle = o.net; c.globalAlpha = 0.2; c.beginPath(); c.arc(0, 0, r * 1.02, 0, 6.2832); c.arc(-r * 0.24, -r * 0.3, r * 1.02, 0, 6.2832, true); c.fill('evenodd');
      c.fillStyle = '#fff'; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(-r * 0.38, -r * 0.46, r * 0.2, r * 0.13, -0.7, 0, 6.2832); c.fill(); c.restore();
    }
  }
  const run = loop(el, (t, dt) => {
    clock = t;
    const count = dt ? Math.max(1, Math.round(dt * 240)) : 0;
    if (!dt && !balls.posed) { balls.posed = true; for (let k = 0; k < 300; k++) step(1 / 240); }    // no motion wanted: one frame, mid bounce
    for (let k = 0; k < count; k++) step(dt / count);
    draw();
  });
  const point = e => { const b = el.getBoundingClientRect(), y = Math.max(0, e.clientY - b.top), s = (y - cam.up) / cam.high; hand.x = (e.clientX - b.left - W / 2) / s; hand.d = cam.f / s; };
  const go = e => { point(e); hand.on = true; }, out = () => { hand.on = false; };
  const drop = e => { point(e); const n = balls.length, b = { ...ball(n * 3 + 1), x: hand.x, d: hand.d, own: true }; b.y = b.r + rise() * 1.1; balls.push(b); if (balls.length > 9) balls.shift(); if (e.pointerType !== 'mouse') hand.on = false; };
  const events = [['pointermove', go], ['pointerdown', drop], ['pointerleave', out], ['pointercancel', out], ['pointerup', e => e.pointerType !== 'mouse' && out()]];
  for (const [name, fn] of events) el.addEventListener(name, fn);
  box.size();
  return {
    set(more) { const n = o.balls; o = { ...o, ...more }; if (o.balls !== n) { balls = balls.filter(b => b.own); for (let i = 0; i < Math.round(o.balls); i++) balls.push(ball(i)); } run.refresh(); },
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
