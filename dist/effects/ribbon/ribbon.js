// Ribbon, by Tony Schaffert. https://tonyschaffert.com/effects/ribbon/
// A text effect in one file. Nothing to install.
//
//   import ribbon from './ribbon.js'
//   const fx = ribbon(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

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

// A small alphabet of single lines, on a grid where a capital is 100 tall: [width, path].
const O = 'M31 0C52 0 59 22 59 50C59 78 52 100 31 100C10 100 3 78 3 50C3 22 10 0 31 0', C = 'M58 20C50 5 41 0 31 0C10 0 3 22 3 50C3 78 10 100 31 100C41 100 50 95 58 80', P = 'M6 100V0H32C64 0 64 54 32 54H6';
const TUBES = {
  A: [62, 'M3 100L31 0L59 100M13 66H49'], B: [63, 'M6 47H32C60 47 60 0 32 0H6V100H34C70 100 70 47 34 47'], C: [61, C], D: [62, 'M6 0V100H26C50 100 59 78 59 50C59 22 50 0 26 0H6'],
  E: [58, 'M56 0H6V100H57M6 48H48'], F: [57, 'M56 0H6V100M6 48H46'], G: [62, 'M58 20C50 5 41 0 31 0C10 0 3 22 3 50C3 78 10 100 31 100C50 100 59 86 59 56H36'], H: [62, 'M6 0V100M56 0V100M6 48H56'],
  I: [12, 'M6 0V100'], J: [56, 'M50 0V70C50 90 42 100 26 100C12 100 4 90 3 74'], K: [60, 'M6 0V100M56 0L6 58M25 36L58 100'], L: [56, 'M6 0V100H54'],
  M: [76, 'M5 100V0L38 62L71 0V100'], N: [62, 'M6 100V0L56 100V0'], O: [62, O], P: [59, P], Q: [64, O + 'M38 74L61 106'], R: [61, P + 'M32 54L58 100'],
  S: [61, 'M56 18C50 5 42 0 31 0C14 0 5 10 5 24C5 40 16 45 31 49C46 53 58 59 58 75C58 90 47 100 31 100C17 100 8 94 3 80'], T: [62, 'M2 0H60M31 0V100'], U: [62, 'M6 0V66C6 90 15 100 31 100C47 100 56 90 56 66V0'],
  V: [62, 'M3 0L31 100L59 0'], W: [82, 'M3 0L22 100L41 22L60 100L79 0'], X: [62, 'M5 0L57 100M57 0L5 100'], Y: [62, 'M3 0L31 48L59 0M31 48V100'], Z: [62, 'M5 0H57L4 100H58'],
  0: [62, O], 1: [36, 'M8 18L30 0V100'], 2: [62, 'M3 27C4 10 15 0 31 0C47 0 58 11 58 28C58 52 20 70 3 100H60'], 3: [61, 'M6 14C13 3 22 0 30 0C46 0 54 10 54 24C54 40 42 47 24 47C46 47 58 56 58 74C58 90 46 100 30 100C16 100 8 94 3 82'],
  4: [62, 'M46 100V0L3 70H60'], 5: [61, 'M54 0H12L8 44C16 38 22 36 31 36C48 36 58 48 58 67C58 88 46 100 29 100C16 100 8 94 3 83'], 6: [62, 'M50 0C26 10 3 36 3 69C3 88 14 100 31 100C48 100 59 88 59 69C59 50 48 40 31 40C17 40 7 48 4 61'],
  7: [62, 'M2 0H60C42 30 25 62 21 100'], 8: [62, 'M31 47C14 47 7 36 7 24C7 9 16 0 31 0C46 0 55 9 55 24C55 36 48 47 31 47C12 47 3 58 3 73C3 90 14 100 31 100C48 100 59 90 59 73C59 58 50 47 31 47'], 9: [62, 'M12 100C36 90 59 64 59 31C59 12 48 0 31 0C14 0 3 12 3 31C3 50 14 60 31 60C45 60 55 52 58 39'],
  '.': [12, 'M6 95V100'], ',': [14, 'M9 94C10 104 7 110 3 114'], '!': [12, 'M6 0V68M6 95V100'], '?': [56, 'M4 20C8 6 17 0 28 0C44 0 53 10 53 24C53 44 28 46 28 70M28 95V100'], "'": [12, 'M6 0V20'], '"': [28, 'M6 0V20M22 0V20'],
  '-': [44, 'M4 50H40'], '+': [54, 'M27 27V75M3 51H51'], '=': [54, 'M3 40H51M3 62H51'], '/': [46, 'M3 104L43 -4'], ':': [12, 'M6 34V39M6 90V95'], '#': [66, 'M22 4L14 96M50 4L42 96M4 34H62M2 66H60'], '&': [68, 'M64 100L16 30C6 14 14 0 28 0C44 0 50 18 36 32C22 45 3 52 3 74C3 90 14 100 28 100C48 100 58 80 60 56'],
  '(': [26, 'M22 -4C0 26 0 74 22 104'], ')': [26, 'M4 -4C26 26 26 74 4 104'], '♥': [84, 'M42 98C16 74 3 54 3 30C3 12 13 2 24 2C33 2 39 8 42 20C45 8 51 2 60 2C71 2 81 12 81 30C81 54 68 74 42 98'],
};
TUBES['’'] = TUBES["'"]; TUBES['❤'] = TUBES['♥'];
// Accents, drawn over the middle of the letter below them.
const MARKS = { '\u0301': 'M-6 -14L9 -28', '\u0300': 'M6 -14L-9 -28', '\u0302': 'M-13 -14L0 -28L13 -14', '\u0303': 'M-16 -16C-9 -30 9 -8 16 -22', '\u0308': 'M-10 -20V-17M10 -20V-17', '\u0327': 'M0 100C12 106 8 120 -7 117' };
