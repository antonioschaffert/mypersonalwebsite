// Sprinkler, by Tony Schaffert. https://tonyschaffert.com/effects/sprinkler/
// A background in one file. Nothing to install.
//
//   import sprinkler from './sprinkler.js'
//   const fx = sprinkler(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { dry: '#dcc67e', wet: '#3c9a3f', hose: '#ff5f3a', water: '#ffffff', sprinklers: 1, reach: 1, speed: 1, drying: 1, rainbow: true };

export default function sprinkler(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, gap = 14, nx = 0, ny = 0, tufts = [], heads = [], drops = [], marks = [], tones = [], clock = 0, posed = false;
  const box = fill(el, (w, h, dpr) => { W = w; H = h; c.setTransform(dpr, 0, 0, dpr, 0, 0); grow(); run?.refresh(); });
  const c = box.canvas.getContext('2d'), soil = document.createElement('canvas'), s = soil.getContext('2d'), LEVELS = 9;
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), css = v => `rgb(${v.map(Math.round).join(' ')})`;
  function dye() { const a = rgb(o.dry), b = rgb(o.wet); tones = Array.from({ length: LEVELS }, (_, i) => mix(a, b, i / (LEVELS - 1))); }

  function grow() {
    gap = Math.max(11, Math.sqrt(W * H / 4600)); nx = Math.ceil(W / gap) + 1; ny = Math.ceil(H / gap) + 1; soil.width = nx; soil.height = ny; posed = false;
    const rnd = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    // Mowed in stripes: up one row, down the next.
    const wide = Math.max(5, Math.round(W / gap / 9)), stripe = i => Math.floor((i % nx) / wide) % 2;
    tufts = Array.from({ length: nx * ny }, (_, i) => ({ x: (i % nx + rnd(i, 1) * 0.9 - 0.45) * gap, y: ((i / nx | 0) + rnd(i, 2) * 0.9 - 0.45) * gap, a: (stripe(i) ? 1.57 : -1.57) + (rnd(i, 3) - 0.5) * 1.5, l: gap * (0.75 + rnd(i, 4) * 0.55), tone: (rnd(i, 5) - 0.5) * 0.3, cut: stripe(i) ? 1 : 0, wet: 0, bx: 0, by: 0, vx: 0, vy: 0 }));
    heads = []; plant();
  }
  // Where each one stands, and the arc it covers: always the way that has the most lawn.
  function stand(x, y, own) {
    const to = Math.atan2(H * 0.5 - y, W * 0.5 - x), far = Math.hypot(W * 0.5 - x, H * 0.5 - y) / Math.hypot(W, H), half = 2.9 - far * 3.2;
    return { x, y, own, mid: to, half, a: to - half * 0.8, way: 1, tick: 0, kick: 0, left: x < W / 2 };
  }
  const spots = [[0.26, 0.74], [0.78, 0.3], [0.6, 0.86], [0.12, 0.2]];
  function plant() { heads = heads.filter(h => h.own); for (let i = 0; i < Math.round(o.sprinklers); i++) heads.push(stand(spots[i][0] * W, spots[i][1] * H)); }
  const range = () => Math.min(Math.hypot(W, H) * 0.42, 560) * o.reach;

  function spray(h, n) {
    const R = range();
    for (let k = 0; k < n; k++) {
      const far = R * Math.sqrt(0.012 + 0.988 * Math.random()) * (0.94 + Math.random() * 0.1), a = h.a + (Math.random() - 0.5) * 0.11, life = 0.42 + far / R * 0.42;
      drops.push({ x: h.x + Math.cos(a) * 20, y: h.y + Math.sin(a) * 20, vx: Math.cos(a) * far / life, vy: Math.sin(a) * far / life, age: -Math.random() * 0.06, life, high: 0.4 + far / R * 0.6 });
    }
  }
  function land(x, y) {
    const i0 = Math.round(x / gap), j0 = Math.round(y / gap);
    for (let j = Math.max(0, j0 - 2); j <= Math.min(ny - 1, j0 + 2); j++) for (let i = Math.max(0, i0 - 2); i <= Math.min(nx - 1, i0 + 2); i++) {
      const t = tufts[j * nx + i], dx = t.x - x, dy = t.y - y, d = Math.hypot(dx, dy) || 1, k = Math.max(0, 1 - d / (gap * 2.4));
      t.wet = Math.min(1, t.wet + k * 0.3); t.vx += dx / d * k * gap * 7; t.vy += dy / d * k * gap * 7;
    }
    if (x > 0 && y > 0 && x < W && y < H) marks.push({ x, y, age: 0 });
  }
  function step(dt) {
    for (const h of heads) {
      // Tick, tick, tick across the lawn, then one long rattle back.
      h.tick -= dt * o.speed; h.kick *= Math.exp(-dt * 22);
      if (h.way > 0) { while (h.tick <= 0) { h.tick += 0.088; h.a += 0.052; h.kick = 1; spray(h, 18); } if (h.a > h.mid + h.half) h.way = -1; }
      else { h.a -= dt * 3.6 * o.speed; h.kick = Math.random(); while (h.tick <= 0) { h.tick += 0.05; spray(h, 5); } if (h.a < h.mid - h.half) h.way = 1; }
    }
    drops = drops.filter(d => { d.age += dt; if (d.age > 0) { d.x += d.vx * dt; d.y += d.vy * dt; } if (d.age < d.life) return true; land(d.x, d.y); return false; });
    marks = marks.filter(m => (m.age += dt) < 0.3);
    const less = dt * 0.018 * o.drying;
    for (const t of tufts) {
      if (t.wet) t.wet = Math.max(0, t.wet - less);
      if (t.bx || t.by || t.vx || t.vy) { t.vx += (-190 * t.bx - 9 * t.vx) * dt; t.vy += (-190 * t.by - 9 * t.vy) * dt; t.bx += t.vx * dt; t.by += t.vy * dt; if (Math.abs(t.bx) + Math.abs(t.by) + (Math.abs(t.vx) + Math.abs(t.vy)) * 0.05 < 0.02) t.bx = t.by = t.vx = t.vy = 0; }
    }
  }

  function draw() {
    const px = s.createImageData(nx, ny), last = LEVELS - 1;
    tufts.forEach((t, i) => { const v = mix(tones[0], tones[last], t.wet), k = 0.92 - t.cut * 0.08; px.data.set([v[0] * k, v[1] * k, v[2] * k, 255], i * 4); });
    s.putImageData(px, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(soil, -gap / 2, -gap / 2, nx * gap, ny * gap);
    // Grass, one path for each shade of green
    const blades = Array.from({ length: LEVELS + 4 }, () => new Path2D());
    for (const t of tufts) {
      const gust = Math.sin(t.x * 0.012 + clock * 1.1) * Math.sin(t.y * 0.009 - clock * 0.7) * gap * 0.2, up = 0.75 + t.wet * 0.35;
      for (let k = 0; k < 2; k++) {
        const a = t.a + (k ? 0.55 : -0.35), x = t.x + (k - 0.5) * gap * 0.6, y = t.y - Math.sin(a) * t.l * 0.4, p = blades[Math.max(0, Math.min(LEVELS + 3, Math.round((t.wet + (k ? t.tone : -t.tone) + t.cut * 0.16 - 0.08) * last) + 2))];
        p.moveTo(x, y); p.lineTo(x + Math.cos(a) * t.l * up + gust + t.bx, y + Math.sin(a) * t.l * up - gap * 0.18 + t.by);
      }
    }
    c.lineCap = c.lineJoin = 'round'; c.lineWidth = Math.max(2, gap * 0.19);
    blades.forEach((p, i) => { const k = i - 2, v = k < 0 ? mix(tones[0], [255, 255, 255], -k * 0.13) : k > last ? mix(tones[last], [0, 40, 20], (k - last) * 0.13) : tones[k]; c.strokeStyle = css(v); c.stroke(p); });

    for (const h of heads) {
      const side = h.left ? -30 : W + 30, line = new Path2D(), bend = (side - h.x) / 3, drop = Math.min(H - h.y, 90);
      line.moveTo(h.x, h.y); line.bezierCurveTo(h.x + bend, h.y + drop * 1.3, h.x + bend * 1.6, h.y - drop * 0.9, side, h.y + drop * 0.5);
      c.save(); c.translate(4, 6); c.strokeStyle = 'rgba(20,40,10,.24)'; c.lineWidth = 9; c.stroke(line); c.restore();
      c.strokeStyle = o.hose; c.lineWidth = 9; c.stroke(line); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.save(); c.translate(-1.5, -2); c.stroke(line); c.restore();
    }
    // Drops: the higher they are, the bigger they look and the further off their shadow falls.
    const shade = new Path2D(), fine = new Path2D(), near = new Path2D();
    for (const d of drops) {
      if (d.age <= 0) continue;
      const u = d.age / d.life, z = 4 * u * (1 - u) * d.high, tx = d.vx * 0.022, ty = d.vy * 0.022, p = z > 0.55 ? near : fine;
      shade.moveTo(d.x + z * 16, d.y + z * 22); shade.lineTo(d.x - tx + z * 16, d.y - ty + z * 22); p.moveTo(d.x, d.y); p.lineTo(d.x - tx, d.y - ty);
    }
    c.lineWidth = 2.4; c.strokeStyle = 'rgba(20,50,10,.2)'; c.stroke(shade); c.strokeStyle = o.water; c.globalAlpha = 0.85; c.lineWidth = 1.9; c.stroke(fine); c.globalAlpha = 1; c.lineWidth = 3.1; c.stroke(near);
    c.lineWidth = 1.4;
    for (const m of marks) { c.globalAlpha = 0.75 * (1 - m.age / 0.3); c.beginPath(); c.arc(m.x, m.y, 2 + m.age * 26, 0, 6.2832); c.stroke(); }
    c.globalAlpha = 1;
    if (o.rainbow) for (const h of heads) {
      if (h.way < 0) continue;
      const R = range(), wide = Math.max(3, R * 0.02);
      ['#ff4d4d', '#ff9f2e', '#ffe14a', '#5fe07a', '#4ab8ff', '#a06bff'].forEach((hue, i) => {
        const r = R * 0.72 - i * wide;
        for (const [open, alpha] of [[0.34, 0.12], [0.24, 0.13], [0.13, 0.15]]) { c.strokeStyle = hue; c.globalAlpha = alpha; c.lineWidth = wide * 1.12; c.lineCap = 'butt'; c.beginPath(); c.arc(h.x, h.y, r, h.a - open - 0.05, h.a + open - 0.05); c.stroke(); }
      });
      c.globalAlpha = 1; c.lineCap = 'round';
    }
    for (const h of heads) {
      c.save(); c.translate(h.x, h.y); c.fillStyle = 'rgba(20,40,10,.28)'; c.beginPath(); c.arc(5, 7, 14, 0, 6.2832); c.fill();
      c.fillStyle = '#8a5f16'; c.beginPath(); c.arc(0, 0, 14, 0, 6.2832); c.fill(); c.fillStyle = '#d9a63f'; c.beginPath(); c.arc(-1, -1.5, 11, 0, 6.2832); c.fill();
      c.rotate(h.a); c.strokeStyle = '#8a5f16'; c.lineWidth = 9; c.beginPath(); c.moveTo(-9, 0); c.lineTo(22 - h.kick * 4, 0); c.stroke(); c.strokeStyle = '#f3cd72'; c.lineWidth = 5; c.stroke();
      c.rotate(0.5 + h.kick * 0.5); c.strokeStyle = '#8a5f16'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(17, 0); c.stroke(); c.restore();
    }
  }

  const run = loop(el, (t, dt) => {
    clock = t;
    if (!dt && !posed) { posed = true; for (let k = 0; k < 420; k++) step(1 / 60); }           // no motion wanted: one frame, half the lawn done
    if (dt) for (let k = 0; k < 2; k++) step(dt / 2);
    draw();
  });
  let last = null;
  const where = e => { const b = el.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
  const brush = e => {
    const [x, y] = where(e), now = performance.now();
    if (last && now - last.t < 120) { const cap = v => Math.max(-40, Math.min(40, v)) * 9, dx = cap(x - last.x), dy = cap(y - last.y), r = gap * 4; for (const t of tufts) { const d = Math.hypot(t.x - x, t.y - y); if (d < r) { const k = 1 - d / r; t.vx += dx * k; t.vy += dy * k; } } }
    last = { x, y, t: now };
  };
  const put = e => { const [x, y] = where(e); heads.push(stand(x, y, true)); const own = heads.filter(h => h.own); if (own.length > 3) heads.splice(heads.indexOf(own[0]), 1); };
  el.addEventListener('pointermove', brush); el.addEventListener('pointerdown', put);
  dye(); box.size();
  return {
    set(more) { const n = o.sprinklers; o = { ...o, ...more }; dye(); if (o.sprinklers !== n) plant(); run.refresh(); },
    destroy() { run.stop(); el.removeEventListener('pointermove', brush); el.removeEventListener('pointerdown', put); box.remove(); },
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
