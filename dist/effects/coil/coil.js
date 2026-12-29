// Coil, by Tony Schaffert. https://tonyschaffert.com/effects/coil/
// A text effect in one file. Nothing to install.
//
//   import coil from './coil.js'
//   const fx = coil(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { from: '#2f7bff', middle: '#ff3f7f', to: '#ffd23e', coils: 26, stretch: 1, bounce: 1, hands: true, every: 0 };

export default function coil(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, em = 16, still = false, clock = 0, next = 0, held = null, tug = null, rings = [], awake = true, lively = 1, ox = 0, oy = 0, font = '';
  const { show, chars, restore } = letters(el), style = getComputedStyle(el), before = el.style.webkitTextFillColor;
  const box = fill(el, (w, h, dpr) => { W = w; H = h; c.setTransform(dpr, 0, 0, dpr, 0, 0); measure(); run?.refresh(); }, { css: 'left:-1.7em;top:-1.7em;width:calc(100% + 3.4em);height:calc(100% + 3.4em);z-index:0' });
  const c = box.canvas.getContext('2d'); let ink = '#fff', shades = [];
  el.style.webkitTextFillColor = 'transparent';                              // hides the real text, but its color can still be read
  function measure() {
    const a = box.canvas.getBoundingClientRect(), b = show.getBoundingClientRect(), k = a.width / W || 1;
    ox = (b.left - a.left) / k; oy = (b.top - a.top) / k; em = parseFloat(style.fontSize); ink = style.color; font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`; awake = true;
  }
  // One ring for each coil. The first is stuck to the wall, the last is the word itself. x, y: how far each has been pulled.
  function wind() {
    const n = Math.max(4, Math.round(o.coils)), rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), css = v => `rgb(${v.map(Math.round).join(' ')})`, stops = [o.from, o.middle, o.to].map(rgb);
    if (rings.length !== n + 1) rings = Array.from({ length: n + 1 }, () => ({ x: 0, y: 0, vx: 0, vy: 0 }));
    shades = rings.map((_, i) => { const t = i / n * 2, v = t < 1 ? mix(stops[0], stops[1], t) : mix(stops[1], stops[2], t - 1); return [css(v), css(mix(v, [20, 0, 50], 0.42))]; }); awake = true;
  }
  const reach = () => { const far = Math.hypot(held.x, held.y) || 1, most = em * 2.1 * o.stretch, k = most * Math.tanh(far / most) / far; return [held.x * k, held.y * k]; };
  function step(dt) {
    // The more coils, the stiffer each one has to be for the whole spring to feel the same.
    const n = rings.length - 1, C = (6.4 * n) ** 2, F = C / 900, D = (1.7 + 7 * (1 - lively)) / Math.max(0.15, o.bounce), front = rings[n], sag = em * 26 * Math.min(1, Math.hypot(front.x, front.y) / em);
    for (let i = 1; i <= n; i++) {
      const a = rings[i - 1], r = rings[i], b = rings[i + 1] || r;
      r.ax = C * (a.x + b.x - 2 * r.x) + F * (a.vx + b.vx - 2 * r.vx) - D * r.vx; r.ay = C * (a.y + b.y - 2 * r.y) + F * (a.vy + b.vy - 2 * r.vy) - D * r.vy + (i < n ? sag : 0);
    }
    let busy = held ? 1 : 0;
    for (let i = 1; i <= n; i++) { const r = rings[i]; r.vx += r.ax * dt; r.vy += r.ay * dt; r.x += r.vx * dt; r.y += r.vy * dt; busy = Math.max(busy, Math.abs(r.x) + Math.abs(r.y) + (Math.abs(r.vx) + Math.abs(r.vy)) * 0.05); }
    if (held) { const [x, y] = reach(); front.vx = (x - front.x) * 60; front.vy = (y - front.y) * 60; front.x += (x - front.x) * 0.12; front.y += (y - front.y) * 0.12; }
    lively = Math.min(1, busy / (em * 0.12));                                 // small leftovers die out quickly
    if (busy < 0.06) { awake = false; rings.forEach(r => { r.x = r.y = r.vx = r.vy = 0; }); }
  }
  function draw() {
    const n = rings.length - 1, deep = em * 0.13;
    c.clearRect(0, 0, W, H); c.font = font; c.lineJoin = 'round'; c.lineWidth = Math.max(1, em * 0.016);
    const spots = chars.map(s => { const m = c.measureText(s.textContent), up = m.fontBoundingBoxAscent; return [s.textContent, ox + s.offsetLeft, oy + s.offsetTop + (s.offsetHeight - up - m.fontBoundingBoxDescent) / 2 + up]; });
    rings.forEach((r, i) => {
      const back = (1 - i / n) * deep, x = r.x + back, y = r.y + back;
      c.fillStyle = i === n ? ink : shades[i][0]; c.strokeStyle = shades[Math.min(i, n - 1)][1];
      for (const [ch, sx, sy] of spots) { c.strokeText(ch, sx + x, sy + y); c.fillText(ch, sx + x, sy + y); }
    });
  }
  // An unseen hand: takes the word, pulls it out, lets go.
  function pull() {
    if (held) return;
    const a = -0.35 - Math.random() * 2.4, far = em * (0.75 + Math.random() * 0.5);
    held = { x: 0, y: 0 }; tug = { at: clock, x: Math.cos(a) * far * 1.2, y: Math.sin(a) * far };
  }
  const run = loop(el, (t, dt) => {
    clock = t; still = !dt;
    if (still) { rings.forEach((r, i) => { const u = i / (rings.length - 1); r.x = -em * 0.14 * u; r.y = -em * 0.12 * u * u; r.vx = r.vy = 0; }); return draw(); }
    if (!next) next = 0.7;
    if (t > next) { pull(); next = o.every ? t + o.every : Infinity; }
    if (tug) { const u = Math.min(1, (t - tug.at) / 0.5), e = u * u * (3 - 2 * u); if (held) { held.x = tug.x * e; held.y = tug.y * e; } if (u === 1) tug = held = null; }
    if (held) awake = true;
    if (!awake) return;
    const count = Math.max(1, Math.ceil(dt * Math.max(480, 9 * rings.length)));
    for (let k = 0; k < count; k++) step(dt / count);
    draw();
  });

  const local = (x, y) => { const b = box.canvas.getBoundingClientRect(), k = b.width / W || 1; return [(x - b.left) / k, (y - b.top) / k]; };
  const inside = (x, y) => { const f = rings.at(-1), pad = em * 0.06; return chars.some(s => x > ox + s.offsetLeft + f.x - pad && x < ox + s.offsetLeft + s.offsetWidth + f.x + pad && y > oy + s.offsetTop + s.offsetHeight * 0.1 + f.y && y < oy + s.offsetTop + s.offsetHeight * 0.95 + f.y); };
  const hands = grab(el, {
    find(x, y, now) {
      if (still || !o.hands) return null;
      const p = local(x, y), hit = inside(...p);
      if (hit && now) { const f = rings.at(-1); tug = null; next = Infinity; held = { from: [p[0] - f.x, p[1] - f.y], x: f.x, y: f.y }; }
      return hit;
    },
    hold(x, y) { if (!held?.from) return; const p = local(x, y); held.x = p[0] - held.from[0]; held.y = p[1] - held.from[1]; },
    drop() { held = null; if (o.every) next = clock + o.every; },
    pass(x, y, dx, dy) { if (still || held || !inside(...local(x, y))) return; const f = rings.at(-1), cap = v => Math.max(-40, Math.min(40, v)) * 9; f.vx += cap(dx); f.vy += cap(dy); awake = true; },
  });
  wind(); box.size();
  document.fonts?.ready.then(() => { measure(); run.refresh(); });
  return {
    set(more) { o = { ...o, ...more }; wind(); run.refresh(); },
    replay() { held = tug = null; pull(); },
    destroy() { run.stop(); hands.remove(); box.remove(); restore(); el.style.webkitTextFillColor = before; },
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

// Lets people take hold of something inside el. find(x, y) returns what is under the pointer, or nothing.
// Scrolling only stops while something is actually held.
function grab(el, { find, hold, drop, pass }) {
  let id = null, last = null;
  const down = e => {
    if (e.button || id !== null || !find(e.clientX, e.clientY, true)) return;
    id = e.pointerId; el.style.cursor = 'grabbing'; hold(e.clientX, e.clientY);
  };
  const move = e => {
    if (e.pointerId === id) return hold(e.clientX, e.clientY);
    if (id !== null || e.pointerType !== 'mouse') return;
    if (last && performance.now() - last.t < 120) pass?.(e.clientX, e.clientY, e.clientX - last.x, e.clientY - last.y);
    last = { x: e.clientX, y: e.clientY, t: performance.now() };
    el.style.cursor = find(e.clientX, e.clientY) ? 'grab' : '';
  };
  const up = e => { if (e.pointerId !== id) return; id = null; el.style.cursor = ''; drop(); };
  const quiet = e => { const p = e.touches ? e.touches[0] : e; if (id !== null || find(p.clientX, p.clientY)) e.preventDefault(); };
  const select = el.style.webkitUserSelect;
  el.style.webkitUserSelect = el.style.userSelect = 'none';
  const list = [[el, 'pointerdown', down], [window, 'pointermove', move], [window, 'pointerup', up], [window, 'pointercancel', up], [el, 'mousedown', quiet], [el, 'touchstart', quiet]];
  for (const [on, name, fn] of list) on.addEventListener(name, fn, { passive: fn !== quiet });
  return { remove() { for (const [on, name, fn] of list) on.removeEventListener(name, fn); el.style.cursor = ''; el.style.webkitUserSelect = el.style.userSelect = select; } };
}
