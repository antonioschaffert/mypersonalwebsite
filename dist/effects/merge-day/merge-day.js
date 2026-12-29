// Merge day, by Tony Schaffert. https://tonyschaffert.com/effects/merge-day/
// A background in one file. Nothing to install.
//
//   import mergeDay from './merge-day.js'
//   const fx = mergeDay(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = {
  background: '#f4f5fb', main: '#16101a', first: '#ff4b2e', second: '#2f62ff', third: '#0fae78', speed: 1, branches: 1, thickness: 1, messages: true,
  say: ['first commit', 'fix typo', 'fix the fix', 'wip', 'wip again', 'add tests', 'works on my machine', 'undo that', 'final', 'final final', 'rename things', 'small change', 'not so small change', 'please work', 'oh, that is why', 'clean up', 'remove console.log', 'add dad joke', 'ship it', 'bump version'],
};

export default function mergeDay(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, row = 50, most = 3, now = 0, made = 0, busy, lines, dots, spoken, asked = [], said = 0, flash = -9, hover = null;
  const box = fill(el, (w, h, dpr) => { W = w; H = h; c.setTransform(dpr, 0, 0, dpr, 0, 0); row = Math.max(38, Math.min(66, h / 9)); const n = Math.max(1, Math.min(4, Math.floor((h / 2 - 26) / row))); if (n !== most || !busy) { most = n; begin(); } run?.refresh(); });
  const c = box.canvas.getContext('2d'), STEP = 84, tau = 6.2832;
  function begin() { busy = new Map(); lines = []; dots = []; spoken = {}; made = -1; now = Math.max(now, 0); const start = now; made = Math.floor(start) - Math.ceil(W / STEP) - 2; while (made < Math.ceil(now) + 1) next(++made); }
  const ink = k => [o.first, o.second, o.third][k % 3], X = k => W * 0.8 - (now - k) * STEP, Y = r => H / 2 + r * row;
  const dot = (k, r, tone, join) => {
    let msg = null;
    if (k - (spoken[r] ?? -9) >= 3 && (join || Math.random() < 0.6)) { msg = join ? 'merge' : o.say[said++ * 7 % o.say.length]; spoken[r] = k; }
    dots.push({ k, r, tone, join, msg, big: 0, side: r > 0 ? 1 : -1 });
  };
  // Decides what happens at step k: who commits, who branches off, who comes home.
  function next(k) {
    const homes = [], taken = new Set([0, ...busy.keys()]);
    lines.push({ a: 0, b: 0, k, tone: -1 });
    for (const [r, b] of [...busy]) {
      const age = k - b.from, wants = asked.includes(r);
      if (age >= 2 && !homes.length && (wants || (age > 3 && Math.random() < 0.3))) { lines.push({ a: r, b: 0, k, tone: b.tone }); homes.push(b.tone); busy.delete(r); continue; }
      lines.push({ a: r, b: r, k, tone: b.tone });
      if (Math.random() < 0.55) dot(k, r, b.tone);
    }
    if (homes.length) dot(k, 0, homes[0], true); else if (Math.random() < 0.4) dot(k, 0, -1);
    const free = []; for (let r = 1; r <= most; r++) for (const q of [r, -r]) if (!taken.has(q)) free.push(q);
    const want = asked.find(r => free.includes(r)), open = want ?? (Math.random() < 0.42 * o.branches ? free[Math.random() * Math.min(free.length, 3) | 0] : undefined);
    asked = [];
    if (open !== undefined) {
      const near = open - Math.sign(open), from = near && busy.has(near) && Math.random() < 0.5 ? near : 0, used = [...busy.values()].map(b => b.tone), tone = [0, 1, 2].sort(() => Math.random() - 0.5).sort((a, b) => used.filter(u => u === a).length - used.filter(u => u === b).length)[0];
      lines.push({ a: from, b: open, k, tone }); busy.set(open, { from: k, tone });
      if (!dots.some(d => d.k === k - 1 && d.r === from)) dots.push({ k: k - 1, r: from, tone: from ? busy.get(from).tone : -1, big: 0, side: from > 0 ? 1 : -1 });
    }
    // A message moves to the other side of its dot if a line is about to cross it, or stays quiet.
    const hit = (d, side) => lines.some(l => l.a !== l.b && (l.k === d.k || l.k === d.k + 1) && d.r + side * 0.45 > Math.min(l.a, l.b) && d.r + side * 0.45 < Math.max(l.a, l.b));
    for (const d of dots) if (d.msg && d.k >= k - 1 && hit(d, d.side)) { if (hit(d, -d.side)) d.msg = null; else d.side = -d.side; }
    const old = k - Math.ceil(W / STEP) - 5; lines = lines.filter(l => l.k > old); dots = dots.filter(d => d.k > old);
  }
  const bend = u => u * u * u * (u * (u * 6 - 15) + 10), tone = t => t < 0 ? o.main : ink(t);

  function draw(still) {
    const w = 6 * o.thickness, edge = X(now);
    c.fillStyle = o.background; c.fillRect(0, 0, W, H);
    c.save(); c.beginPath(); c.rect(0, 0, edge, H); c.clip(); c.lineJoin = 'round'; c.lineCap = 'butt';
    const trace = l => { const x = X(l.k - 1), a = Y(l.a), b = Y(l.b); c.beginPath(); c.moveTo(x - 2, a); if (l.a === l.b) c.lineTo(x + STEP + 2, b); else { for (let i = 1; i <= 26; i++) c.lineTo(x + STEP * i / 26, a + (b - a) * bend(i / 26)); c.lineTo(x + STEP + 2, b); } };
    for (const l of lines) if (l.a === l.b && l.a) { trace(l); c.strokeStyle = tone(l.tone); c.lineWidth = w; c.stroke(); }
    // A line that crosses others gets a gap around it, the way a subway map does it.
    for (const l of lines) if (l.a !== l.b) { trace(l); c.strokeStyle = o.background; c.lineWidth = w * 2.3; c.stroke(); c.strokeStyle = tone(l.tone); c.lineWidth = w; c.stroke(); }
    for (const l of lines) if (l.a === l.b && !l.a) { trace(l); c.strokeStyle = o.main; c.lineWidth = w * 1.25; c.stroke(); }
    c.restore();

    c.font = '500 13px "JetBrains Mono", ui-monospace, Menlo, monospace'; c.textAlign = 'center'; c.lineJoin = 'round';
    for (const d of dots) {
      const age = (now - d.k) / 0.8, x = X(d.k), y = Y(d.r); if (age < 0 || x < -120) continue;
      const pop = still ? 1 : 1 - Math.exp(-age * 7) * Math.cos(age * 16), r = (d.join ? 10.5 : 7.5) * (0.75 + 0.25 * o.thickness) * pop * (1 + d.big * 0.5);
      if (d.join && age < 1.1 && !still) { c.strokeStyle = tone(d.tone); c.globalAlpha = (1 - age / 1.1) ** 2; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 12 + age * 44, 0, tau); c.stroke(); c.globalAlpha = 1; }
      c.fillStyle = d.join ? tone(d.tone) : o.background; c.strokeStyle = d.join ? o.main : tone(d.tone); c.lineWidth = 4 * (0.6 + 0.4 * o.thickness); c.beginPath(); c.arc(x, y, Math.max(0, r), 0, tau); c.fill(); c.stroke();
      if (d.join) { c.fillStyle = o.background; c.beginPath(); c.arc(x, y, Math.max(0, r * 0.3), 0, tau); c.fill(); }
      const text = d.msg || (d.big > 0.02 ? 'commit' : null), k = Math.max(o.messages && d.msg ? Math.min(1, Math.max(0, age * 3 - 0.3)) : 0, d.big);
      if (text && k > 0.01) { const ty = y + (d.side > 0 ? 28 : -20) + d.side * 6 * (1 - k); c.globalAlpha = k; c.strokeStyle = o.background; c.lineWidth = 5; c.strokeText(text, x, ty); c.fillStyle = o.main; c.fillText(text, x, ty); c.globalAlpha = 1; }
    }
    // The growing ends
    for (const l of lines) if (l.k - 1 <= now && l.k > now) {
      const y = Y(l.a) + (Y(l.b) - Y(l.a)) * bend(now - l.k + 1), beat = still ? 0.5 : 0.5 + 0.5 * Math.sin(now * 9);
      c.fillStyle = tone(l.tone); c.globalAlpha = 0.18; c.beginPath(); c.arc(edge, y, w * (1.7 + beat * 0.9), 0, tau); c.fill(); c.globalAlpha = 1; c.beginPath(); c.arc(edge, y, w * 0.95, 0, tau); c.fill();
    }
  }

  const run = loop(el, (t, dt) => {
    if (!busy) return;
    now += dt * 0.8 * o.speed;
    while (made < Math.ceil(now) + 1) next(++made);
    let best = null, far = 34;
    if (hover) for (const d of dots) { const z = Math.hypot(X(d.k) - hover[0], Y(d.r) - hover[1]); if (z < far && d.k <= now) { far = z; best = d; } }
    for (const d of dots) d.big += ((d === best ? 1 : 0) - d.big) * Math.min(1, dt * 14);
    draw(!dt);
  });
  const at = e => { const b = el.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
  const move = e => { hover = at(e); }, out = () => { hover = null; };
  // A click on an empty row starts a branch there. A click on a branch brings it home.
  const tap = e => { const [, y] = at(e), r = Math.max(-most, Math.min(most, Math.round((y - H / 2) / row) || (y > H / 2 ? 1 : -1))); asked.push(r); };
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', out); el.addEventListener('pointerdown', tap);
  box.size();
  document.fonts?.ready.then(() => run.refresh());
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    destroy() { run.stop(); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', out); el.removeEventListener('pointerdown', tap); box.remove(); },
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
