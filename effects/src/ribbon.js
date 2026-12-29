//= loop fill letters alphabet
export const defaults = { front: '#37dcf5', back: '#ffab2e', width: 0.31, angle: 38, twist: 1, shine: 1, every: 0 };

export default function ribbon(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, h = 1, still = false, clock = 0, spare = 0, next = 0, tone = {};
  const CAP = 0.72, GAP = 13, STEP = 1 / 120, KEEP = 128, { show, chars, restore } = letters(el), before = el.style.webkitTextFillColor;
  el.style.webkitTextFillColor = 'transparent';

  // Turns one line of a letter into points, keeping its sharp corners: [x, y, how far along].
  function walk(d, shift = 0) {
    const out = []; let x = 0, y = 0;
    const add = (nx, ny) => { const last = out.at(-1), far = last ? last[2] + Math.hypot(nx / 100 - last[0], ny / 100 - last[1]) : 0; if (!last || far > last[2]) out.push([nx / 100, ny / 100, far]); x = nx; y = ny; };
    for (const [, c, list] of d.matchAll(/([MLHVC])([^MLHVC]*)/g)) {
      const n = list.match(/-?[\d.]+/g).map(Number), x0 = x, y0 = y;
      if (c === 'M') { add(n[0] + shift, n[1]); continue; }
      const p = c === 'C' ? n.map((v, i) => i % 2 ? v : v + shift) : c === 'H' ? [n[0] + shift, y0] : c === 'V' ? [x0, n[0]] : [n[0] + shift, n[1]];
      const parts = c === 'C' ? 16 : Math.max(1, Math.round(Math.hypot(p[0] - x0, p[1] - y0) / 7));
      for (let k = 1; k <= parts; k++) { const t = k / parts, u = 1 - t; c === 'C' ? add(u * u * u * x0 + 3 * u * u * t * p[0] + 3 * u * t * t * p[2] + t * t * t * p[4], u * u * u * y0 + 3 * u * u * t * p[1] + 3 * u * t * t * p[3] + t * t * t * p[5]) : add(x0 + (p[0] - x0) * t, y0 + (p[1] - y0) * t); }
    }
    return out;
  }
  const signs = chars.map((s, i) => {
    const [base, ...marks] = s.textContent.toUpperCase().normalize('NFD'), [w, path] = TUBES[base] || [40, ''];
    const lines = path.split(/(?=M)/).filter(Boolean).map(d => walk(d));
    for (const m of marks) if (MARKS[m]) for (const d of MARKS[m].split(/(?=M)/)) lines.push(walk(d, w / 2));
    return { w, lines, x: 0, y: 0, a: 0, v: 0, past: new Float32Array(KEEP), head: 0, seed: i, at: 0.1 + i * Math.min(0.16, 1.3 / chars.length), open: 0, shine: 9 };
  });

  const box = fill(el, (w, hh, dpr) => { W = w; H = hh; c.setTransform(dpr, 0, 0, dpr, 0, 0); measure(); run?.refresh(); }, { css: 'left:-1em;top:-1em;width:calc(100% + 2em);height:calc(100% + 2em);z-index:0' });
  const c = box.canvas.getContext('2d');
  const across = () => [Math.cos(o.angle * Math.PI / 180) * o.width, Math.sin(o.angle * Math.PI / 180) * o.width];
  function space() {
    const [ax, ay] = across();
    // The side you mostly see at rest is the front, so a twist really does show the back.
    for (const { lines } of signs) for (const l of lines) l.flip = l.reduce((sum, b, k) => { const a = l[k - 1]; return k ? sum - (b[0] - a[0]) * ay - (b[1] - a[1]) * ax : 0; }, 0) > 0;
    signs.forEach((s, i) => { chars[i].style.width = `${((s.w + GAP) / 100 * CAP + ax * CAP).toFixed(3)}em`; });
  }
  function measure() {
    show.style.fontSize = '';                                                // a word too long for its space shrinks until it fits
    const room = Math.min(el.clientWidth, (el.parentElement?.clientWidth ?? 1e9) * 0.94);
    if (show.offsetWidth > room + 1) show.style.fontSize = `${(room / show.offsetWidth).toFixed(3)}em`;
    const a = box.canvas.getBoundingClientRect(), b = show.getBoundingClientRect(), k = a.width / W || 1;
    h = parseFloat(getComputedStyle(show).fontSize) * CAP;
    chars.forEach((s, i) => { signs[i].x = (b.left - a.left) / k + s.offsetLeft + (GAP / 200) * h + across()[0] * h / 2; signs[i].y = (b.top - a.top) / k + s.offsetTop + (s.offsetHeight - h) / 2; });
  }

  // From one color: a lighter one, and a deeper one that leans to blue or red the way a shadow does.
  function shades(hex) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b), l = hi - d / 2;
    const a = d ? (hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 % 360 : 220, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, warm = a < 75 || a > 320, say = (t, k) => `hsl(${((a + t + 360) % 360).toFixed(1)} ${(s * 100).toFixed(1)}% ${(k * 100).toFixed(1)}%)`;
    return { light: say(warm ? 7 : -6, l + (1 - l) * 0.5), plain: hex, deep: say(warm ? -10 : 18, l * 0.78), dark: say(warm ? -18 : 26, l * 0.42) };
  }
  const dye = () => { tone = { front: shades(o.front), back: shades(o.back) }; };

  // A ribbon is a line and a width that leans. Where the line runs along the lean, the ribbon is edge on, and there it turns over.
  function lay(sign, line, open) {
    const long = line.at(-1)[2], tip = long * open, turn = o.angle * Math.PI / 180, points = [];
    const place = (x, y, s) => {
      const late = Math.min(KEEP - 1, s * 15 | 0), curl = open < 1 ? 2.6 * Math.exp(-(tip - s) * 7) * Math.min(1, (1 - open) * 4) : 0;
      const a = turn + (still ? 0 : sign.past[(sign.head - late + KEEP) % KEEP] + Math.sin(clock * 1.5 - s * 2.4 - sign.seed * 0.8) * 0.09 * o.twist) + curl;
      return [sign.x + x * h, sign.y + y * h, Math.cos(a) * o.width * h / 2, -Math.sin(a) * o.width * h / 2, s];
    };
    for (let k = 0; k < line.length; k++) {
      const [x, y, s] = line[k];
      if (s <= tip) { points.push(place(x, y, s)); continue; }
      const p = line[k - 1], u = (tip - p[2]) / (s - p[2]); points.push(place(p[0] + (x - p[0]) * u, p[1] + (y - p[1]) * u, tip)); break;
    }
    const pieces = []; let run = null;
    for (let k = 1; k < points.length; k++) {
      const a = points[k - 1], b = points[k], side = (b[0] - a[0]) * (a[3] + b[3]) - (b[1] - a[1]) * (a[2] + b[2]), up = side < 0;
      if (!run || run.up !== up) pieces.push(run = { up, from: k - 1, to: k }); else run.to = k;
    }
    return { points, pieces, flip: line.flip };
  }
  const strip = (points, from, to, low, high) => {
    const p = new Path2D();
    for (let k = from; k <= to; k++) { const q = points[k]; k === from ? p.moveTo(q[0] + q[2] * low, q[1] + q[3] * low) : p.lineTo(q[0] + q[2] * low, q[1] + q[3] * low); }
    for (let k = to; k >= from; k--) { const q = points[k]; p.lineTo(q[0] + q[2] * high, q[1] + q[3] * high); }
    p.closePath(); return p;
  };
  function paint({ points, pieces, flip }, under, light) {
    const sorted = pieces.map((p, i) => ({ ...p, i, front: p.up !== flip })).sort((a, b) => a.front - b.front);
    for (const { from, to, front, i } of sorted) {
      const a = points[from], b = points[to], mid = points[(from + to) >> 1], t = front ? tone.front : tone.back;
      const far = Math.hypot(b[0] - a[0], b[1] - a[1]) > h * 0.2, end = far ? b : mid, g = c.createLinearGradient(a[0], a[1], end[0] + 0.01, end[1]);
      // Right after a fold the ribbon is in its own shadow.
      const stops = under ? [t.dark, t.deep, t.plain, t.light] : front ? (i ? [t.plain, t.plain, t.deep] : [t.light, t.plain, t.deep]) : i ? (i === pieces.length - 1 ? [t.plain, t.plain, t.light] : [t.dark, t.deep, t.plain]) : [t.light, t.plain, t.deep];
      stops.forEach((s, k) => g.addColorStop(k / (stops.length - 1), s));
      c.fillStyle = g; c.fill(strip(points, from, to, -1, 1));
      c.fillStyle = t.dark; c.globalAlpha = 0.2; c.fill(strip(points, from, to, -1, -0.32));
      c.fillStyle = '#fff'; c.globalAlpha = 0.2; c.fill(strip(points, from, to, 0.4, 1));
      c.globalAlpha = 0.55; c.fill(strip(points, from, to, 0.94, 1)); c.globalAlpha = 1;
    }
    if (light === null) return;
    c.fillStyle = '#fff';                                                    // a glint, lying the way the ribbon leans
    for (const wide of [0.26, 0.19, 0.12, 0.06]) {
      const inside = points.map((p, k) => [p, k]).filter(([p]) => Math.abs(p[4] - light) < wide);
      if (inside.length < 2) continue;
      const lo = inside[0][1], hi = inside.at(-1)[1], cut = (k, n, s) => { const a = points[k], b = points[n]; if (!b || a[4] === b[4]) return a; const u = Math.max(0, Math.min(1, (s - a[4]) / (b[4] - a[4]))); return a.map((v, j) => v + (b[j] - v) * u); };
      const band = [cut(lo, lo - 1, light - wide), ...points.slice(lo, hi + 1), cut(hi, hi + 1, light + wide)];
      c.globalAlpha = 0.17 * o.shine; c.fill(strip(band, 0, band.length - 1, -1, 1));
    }
    c.globalAlpha = 1;
  }

  function draw() {
    c.clearRect(0, 0, W, H);
    for (const s of signs) {
      if (s.open <= 0 || !s.lines.length) continue;
      const total = s.lines.reduce((n, l) => n + l.at(-1)[2], 0); let done = 0;
      const laid = s.lines.map(line => { const long = line.at(-1)[2], open = Math.min(1, (s.open * total - done) / long), from = done; done += long; return open > 0.01 ? [lay(s, line, open), from] : null; });
      for (let k = laid.length - 1; k >= 0; k--) if (laid[k]) paint(laid[k][0], k > 0, !still && s.shine < 1.4 ? s.shine / 1.1 * (total + 0.6) - 0.3 - laid[k][1] : null);
    }
  }

  const wave = () => { signs.forEach((s, i) => { s.shine = -0.09 * i; s.v += 5 * o.twist; }); };
  const run = loop(el, (t, dt) => {
    clock = t; still = !dt;
    if (still) { signs.forEach(s => { s.open = 1; s.a = s.v = 0; s.past.fill(0); }); return draw(); }
    if (!next) next = 2.6 + (o.every ? 0 : 0.6);
    if (t > next) { wave(); next = t + (o.every || 6); }
    spare += dt;
    for (; spare > STEP; spare -= STEP) for (const s of signs) {
      s.v += (-44 * s.a - 3.4 * s.v) * STEP; s.a += s.v * STEP; s.head = (s.head + 1) % KEEP; s.past[s.head] = s.a;
    }
    for (const s of signs) { const u = Math.max(0, Math.min(1, (t - s.at) / 0.95)); s.open = u * u * (3 - 2 * u); s.shine += dt; }
    draw();
  });

  // Swipe across the ribbon and it twists. The twist starts at one end and travels to the other.
  let last = null;
  const move = e => {
    const now = performance.now(), b = box.canvas.getBoundingClientRect(), k = b.width / W || 1, x = (e.clientX - b.left) / k, y = (e.clientY - b.top) / k;
    if (last && now - last.t < 120 && !still) for (const s of signs) {
      const wide = s.w / 100 * h, d = Math.hypot(Math.max(0, Math.abs(x - s.x - wide / 2) - wide / 2), Math.max(0, Math.abs(y - s.y - h / 2) - h / 2));
      if (d < h * 0.2) s.v = Math.max(-17, Math.min(17, s.v + Math.max(-60, Math.min(60, (x - last.x) - (y - last.y) * 0.5)) * 0.11 * o.twist));
    }
    last = { x, y, t: now };
  };
  addEventListener('pointermove', move, { passive: true });
  dye(); space(); box.size();
  document.fonts?.ready.then(() => { measure(); run.refresh(); });
  return {
    set(more) { o = { ...o, ...more }; dye(); if ('width' in more || 'angle' in more) { space(); measure(); } run.refresh(); },
    replay() { next = 0; signs.forEach(s => { s.open = s.a = s.v = 0; s.past.fill(0); s.shine = 9; }); run.restart(); },
    destroy() { run.stop(); removeEventListener('pointermove', move); box.remove(); restore(); el.style.webkitTextFillColor = before; },
  };
}
