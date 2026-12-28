// Taffy, by Tony Schaffert. https://tonyschaffert.com/effects/taffy/
// A text effect in one file. Nothing to install.
//
//   import taffy from './taffy.js'
//   const fx = taffy(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { thin: '#ff4f8f', grip: 1, stretch: 1, bounce: 1, hands: true, every: 0 };

const MOVE = 'attribute vec4 p;attribute float s;uniform vec2 size;varying vec2 uv;varying float thin;void main(){uv=p.zw;thin=s;gl_Position=vec4(p.x/size.x*2.-1.,1.-p.y/size.y*2.,0.,1.);}';
const CANDY = 'precision mediump float;uniform sampler2D words;uniform vec3 ink,pulled;varying vec2 uv;varying float thin;void main(){float a=texture2D(words,uv).a;gl_FragColor=vec4(mix(ink,pulled,clamp(thin,0.,1.)),1.)*a;}';

export default function taffy(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, em = 16, still = false, dirty = true, clock = 0, next = 0.9, held = null, tug = null, ink = [0, 0, 0], net = null;
  const { show, chars, restore } = letters(el), style = getComputedStyle(el), before = el.style.webkitTextFillColor;
  const box = fill(el, (w, h) => { W = w; H = h; bake(); run?.refresh(); }, { css: 'left:-1.5em;top:-1.5em;width:calc(100% + 3em);height:calc(100% + 3em);z-index:0' });
  const gl = box.canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' }), at = {};
  let points, order;
  if (gl) {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, MOVE], [gl.FRAGMENT_SHADER, CANDY]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s); }
    gl.linkProgram(program); gl.useProgram(program);
    for (const name of ['size', 'ink', 'pulled']) at[name] = gl.getUniformLocation(program, name);
    points = gl.createBuffer(); order = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, points); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order);
    for (const [name, n, from] of [['p', 4, 0], ['s', 1, 16]]) { const a = gl.getAttribLocation(program, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 20, from); }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    el.style.webkitTextFillColor = 'transparent';                            // hides the real text, but its color can still be read
  }

  // Draws the words once, then lays a net of springs over them. Moving the net moves the letters.
  function bake() {
    if (!gl) return;
    const { canvas } = box, k = canvas.width / W, fine = Math.min(1.6, 4000 / Math.max(canvas.width, canvas.height)) * k, page = Object.assign(document.createElement('canvas'), { width: Math.round(W * fine), height: Math.round(H * fine) }), c = page.getContext('2d');
    const a = canvas.getBoundingClientRect(), b = show.getBoundingClientRect(), z = a.width / W || 1, ox = (b.left - a.left) / z, oy = (b.top - a.top) / z;
    em = parseFloat(style.fontSize);
    // Whatever way the color is written, one painted pixel says what it is.
    c.fillStyle = style.color; c.fillRect(0, 0, 1, 1); ink = [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).map(v => v / 255); c.clearRect(0, 0, 1, 1);
    c.scale(fine, fine); c.fillStyle = '#fff'; c.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    for (const s of chars) { const m = c.measureText(s.textContent), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent; c.fillText(s.textContent, ox + s.offsetLeft, oy + s.offsetTop + (s.offsetHeight - up - down) / 2 + up); }
    gl.viewport(0, 0, canvas.width, canvas.height); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page);
    const pad = em * 0.25, x0 = ox - pad, y0 = oy - pad, w = show.offsetWidth + pad * 2, h = show.offsetHeight + pad * 2, gap = Math.max(em * 0.06, Math.sqrt(w * h / 5000)), nx = Math.ceil(w / gap) + 1, ny = Math.ceil(h / gap) + 1, n = nx * ny;
    net = { x0, y0, gap, stiff: 14000 * (em * 0.06 / gap) ** 2, nx, ny, n, x: new Float32Array(n), y: new Float32Array(n), vx: new Float32Array(n), vy: new Float32Array(n), data: new Float32Array(n * 5), awake: false };
    const tri = new Uint16Array((nx - 1) * (ny - 1) * 6); let t = 0;
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = j * nx + i; tri.set([q, q + 1, q + nx, q + 1, q + nx + 1, q + nx], t); t += 6; }
    net.count = t; gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, tri, gl.STATIC_DRAW);
    net.inked = (x, y) => chars.some(s => { const l = ox + s.offsetLeft, u = oy + s.offsetTop; return x > l - em * 0.08 && x < l + s.offsetWidth + em * 0.08 && y > u + s.offsetHeight * 0.06 && y < u + s.offsetHeight; });
    net.middle = i => { const s = chars[i]; return [ox + s.offsetLeft + s.offsetWidth / 2, oy + s.offsetTop + s.offsetHeight * (0.45 + Math.random() * 0.25)]; };
    dirty = true;
  }

  // Where the held piece wants every point to be. Behind the hand it narrows as it stretches, like the real thing.
  function shape() {
    const { x0, y0, gap, nx, n } = net, far = Math.hypot(held.dx, held.dy) || 1e-3, most = em * 1.6 * o.stretch, g = most * Math.tanh(far / most), ux = held.dx / far, uy = held.dy / far, R = em * 0.34 * o.grip, front = R + g * 1.4;
    for (let q = 0; q < n; q++) {
      const rx = x0 + (q % nx) * gap - held.x, ry = y0 + (q / nx | 0) * gap - held.y, along = rx * ux + ry * uy, side = ry * ux - rx * uy, l = along > 0 ? along / front : along / R, w = Math.exp(-l * l - side * side / (R * R) * 0.8);
      if (w < 0.02) continue;
      const pull = -2 * l / (along > 0 ? front : R) * w * g, narrow = side * ((1 + Math.max(-0.3, pull)) ** -0.5 - 1) * Math.min(1, w * 2.2);
      const k = 0.55 * Math.min(1, w * 2), tx = ux * g * w - uy * narrow, ty = uy * g * w + ux * narrow;
      net.x[q] += (tx - net.x[q]) * k; net.y[q] += (ty - net.y[q]) * k; net.vx[q] *= 1 - k; net.vy[q] *= 1 - k;
    }
  }
  function step(dt) {
    const { nx, ny, n, x, y, vx, vy } = net, K = 300, D = 5 / Math.max(0.15, o.bounce), C = net.stiff, F = C / 500;
    let busy = 0;
    for (let q = 0; q < n; q++) {
      const i = q % nx, l = i ? q - 1 : q, r = i < nx - 1 ? q + 1 : q, u = q >= nx ? q - nx : q, d = q < n - nx ? q + nx : q;
      vx[q] += (-K * x[q] - D * vx[q] + C * (x[l] + x[r] + x[u] + x[d] - 4 * x[q]) + F * (vx[l] + vx[r] + vx[u] + vx[d] - 4 * vx[q])) * dt;
      vy[q] += (-K * y[q] - D * vy[q] + C * (y[l] + y[r] + y[u] + y[d] - 4 * y[q]) + F * (vy[l] + vy[r] + vy[u] + vy[d] - 4 * vy[q])) * dt;
    }
    for (let q = 0; q < n; q++) { x[q] += vx[q] * dt; y[q] += vy[q] * dt; busy = Math.max(busy, Math.abs(x[q]) + Math.abs(y[q]) + (Math.abs(vx[q]) + Math.abs(vy[q])) * 0.05); }
    if (held) shape(); else if (busy < 0.05) { net.awake = false; for (const a of [x, y, vx, vy]) a.fill(0); }
  }
  function draw() {
    const { x0, y0, gap, nx, n, x, y, data } = net;
    for (let q = 0; q < n; q++) {
      const i = q % nx, hx = x0 + i * gap, hy = y0 + (q / nx | 0) * gap, l = i ? q - 1 : q, r = i < nx - 1 ? q + 1 : q, u = q >= nx ? q - nx : q, d = q < n - nx ? q + nx : q;
      const a = Math.hypot(1 + (x[r] - x[l]) / (2 * gap), (y[r] - y[l]) / (2 * gap)), b = Math.hypot((x[d] - x[u]) / (2 * gap), 1 + (y[d] - y[u]) / (2 * gap));
      data.set([hx + x[q], hy + y[q], hx / W, hy / H, (Math.max(a, b) - 1.08) * 0.75], q * 5);
    }
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    gl.uniform2f(at.size, W, H); gl.uniform3f(at.ink, ...ink); gl.uniform3f(at.pulled, ...[1, 3, 5].map(i => parseInt(o.thin.slice(i, i + 2), 16) / 255));
    gl.clear(gl.COLOR_BUFFER_BIT); gl.drawElements(gl.TRIANGLES, net.count, gl.UNSIGNED_SHORT, 0);
  }

  // An unseen hand: takes the word somewhere, pulls, lets go.
  function pull() {
    if (held || !net) return;
    const [x, y] = net.middle(Math.random() * chars.length | 0), a = (Math.random() < 0.5 ? -1 : 1) * (0.9 + Math.random() * 1.3), far = em * (0.8 + Math.random() * 0.6);
    held = { x, y, dx: 0, dy: 0 }; tug = { at: clock, x: Math.cos(a) * far, y: Math.sin(a) * far };
  }
  const run = loop(el, (t, dt) => {
    clock = t; still = !dt;
    if (!net) return;
    if (still) { for (const a of [net.x, net.y, net.vx, net.vy]) a.fill(0); return draw(); }
    if (t > next) { pull(); next = o.every ? t + o.every : Infinity; }
    if (tug) { const u = Math.min(1, (t - tug.at) / 0.55), e = u * u * (3 - 2 * u); if (held) { held.dx = tug.x * e; held.dy = tug.y * e; } if (u === 1) tug = held = null; }
    if (held) net.awake = true;
    if (net.awake) { const count = Math.max(1, Math.ceil(dt * 320)); for (let k = 0; k < count; k++) step(dt / count); }
    if (net.awake || dirty) draw();
    dirty = net.awake;
  });

  const local = (x, y) => { const b = box.canvas.getBoundingClientRect(), k = b.width / W || 1; return [(x - b.left) / k, (y - b.top) / k]; };
  const hands = grab(el, {
    find(x, y, now) {
      if (still || !net || !o.hands) return null;
      const p = local(x, y), hit = net.inked(...p);
      if (hit && now) { tug = null; next = Infinity; held = { x: p[0], y: p[1], dx: 0, dy: 0 }; }
      return hit;
    },
    hold(x, y) { if (!held) return; const p = local(x, y); held.dx = p[0] - held.x; held.dy = p[1] - held.y; },
    drop() { held = null; if (o.every) next = clock + o.every; },
    // Brushing past without pressing makes it shiver.
    pass(x, y, dx, dy) {
      if (still || !net) return;
      const [px, py] = local(x, y), { x0, y0, gap, nx, n } = net, reach = em * 0.4, cap = v => Math.max(-40, Math.min(40, v)) * 3.2;
      for (let q = 0; q < n; q++) { const d = Math.hypot(x0 + (q % nx) * gap - px, y0 + (q / nx | 0) * gap - py); if (d < reach) { const f = (1 - d / reach) ** 2; net.awake = true; net.vx[q] += cap(dx) * f; net.vy[q] += cap(dy) * f; } }
    },
  });
  box.size();
  document.fonts?.ready.then(() => { bake(); run.refresh(); });
  return {
    set(more) { o = { ...o, ...more }; dirty = true; run.refresh(); },
    replay() { pull(); },
    destroy() { run.stop(); hands.remove(); gl?.getExtension('WEBGL_lose_context')?.loseContext(); box.remove(); restore(); el.style.webkitTextFillColor = before; },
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
