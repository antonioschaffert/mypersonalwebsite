// Homepage motion: screenshot viewer, solar wind hero, and Blue. The page is complete without this file,
// and everything here stays still when the visitor asks for reduced motion.
(() => {
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

/* =====================================================================
   1. Screens that open up
   ===================================================================== */
const Viewer = (() => {
  let dialog, track, shots = [], card = null, trigger = null, index = 0, busy = false;
  const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>';

  function build() {
    dialog = document.createElement('dialog');
    dialog.className = 'viewer';
    dialog.innerHTML = `<div class="viewer-flood"></div><div class="viewer-track"></div>
      <div class="viewer-bar top"><span class="viewer-name"></span><button class="viewer-close" type="button" aria-label="Close screenshots">${X}</button></div>
      <div class="viewer-bar bottom"><p class="viewer-caption" aria-live="polite"></p><a class="viewer-store" target="_blank" rel="noopener"></a></div>`;
    document.body.append(dialog);
    track = $('.viewer-track', dialog);
    $('.viewer-close', dialog).addEventListener('click', close);
    dialog.addEventListener('cancel', e => { e.preventDefault(); close(); });
    dialog.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { e.preventDefault(); go(clamp(index + step, 0, shots.length - 1)); }
    });
    track.addEventListener('scroll', () => {
      const mid = track.scrollLeft + track.clientWidth / 2;
      const off = $$('.viewer-shot', track).map(el => Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid));
      const near = off.indexOf(Math.min(...off));
      if (near !== index) mark(near);
    }, { passive: true });
    track.addEventListener('click', e => { if (e.target === track) close(); });
  }
  const left = i => { const el = $$('.viewer-shot', track)[i]; return el.offsetLeft + el.offsetWidth / 2 - track.clientWidth / 2; };
  function go(i, behavior = reduced.matches ? 'instant' : 'smooth') { track.scrollTo({ left: left(i), behavior }); mark(i); }
  function mark(i) {
    index = i;
    $$('.viewer-shot', track).forEach((el, n) => el.setAttribute('aria-current', n === i));
    $('.viewer-caption', dialog).textContent = shots[i].img.alt;
  }
  function name(on, where) {
    const set = (el, n) => { if (el) el.style.viewTransitionName = on ? n : ''; };
    if (where === 'card') {
      set($('.project-visual', card), 'flood'); set($('.app-icon-link img', card), 'card-icon');
      shots.forEach((s, i) => set(s.onCard, 'shot-' + i));
    } else {
      set($('.viewer-flood', dialog), 'flood');
      $$('.viewer-shot', track).forEach((el, i) => set(el, 'shot-' + i));
      $$('.viewer-bar', dialog).forEach((el, i) => set(el, 'viewer-bar-' + i));
    }
  }
  async function swap(cls, from, to, change) {
    if (!document.startViewTransition || !!reduced.matches) return change();
    busy = true;
    const root = document.documentElement;
    root.classList.add(cls);
    name(true, from);
    const t = document.startViewTransition(() => { name(false, from); change(); name(true, to); });
    try { await t.finished; } catch {}
    name(false, to);
    root.classList.remove(cls);
    busy = false;
  }
  const screensOf = c => { const t = $('template.card-screens', c); return t ? $$('img', t.content).map(img => ({ img })) : $$('.screenshot-link', c).map(link => ({ link, img: $('img', link), onCard: $('img', link) })); };
  async function open(link) {
    if (busy) return;
    busy = true;
    trigger = link; card = link.closest('.project'); shots = screensOf(card);
    const start = Math.max(0, shots.findIndex(s => s.link === link)), store = $('.app-store-link', card), title = $('h3', card).textContent;
    dialog.style.setProperty('--flood', getComputedStyle($('.project-visual', card)).backgroundColor);
    dialog.setAttribute('aria-label', title + ' screenshots');
    $('.viewer-name', dialog).textContent = title;
    $('.viewer-store', dialog).href = store.href;
    $('.viewer-store', dialog).innerHTML = store.innerHTML;
    track.replaceChildren(...shots.map((s, i) => {
      const b = document.createElement('button'), im = document.importNode(s.img, false);
      b.type = 'button'; b.className = 'viewer-shot';
      im.loading = 'eager'; im.decoding = 'sync'; im.removeAttribute('style');
      b.append(im);
      b.addEventListener('click', () => go(i));
      return b;
    }));
    // Give the pictures a moment to be ready, but never hold up the tap for long.
    await Promise.race([Promise.all($$('img', track).map(im => im.decode().catch(() => {}))), new Promise(r => setTimeout(r, 400))]);
    busy = false;
    swap('viewer-opening', 'card', 'viewer', () => {
      dialog.showModal();
      document.body.classList.add('search-open');
      go(start, 'instant');
      $('.viewer-close', dialog).focus({ preventScroll: true });
    });
  }
  function close() {
    if (busy || !dialog.open) return;
    swap('viewer-closing', 'viewer', 'card', () => {
      dialog.close();
      document.body.classList.remove('search-open');
      (shots[index].link || trigger).focus({ preventScroll: true });
    });
  }
  function init() {
    build();
    document.addEventListener('click', e => {
      const link = e.target.closest?.('.screenshot-link, .app-icon-link');
      if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.button || !screensOf(link.closest('.project')).length) return;
      e.preventDefault();
      open(link);
    });
    // Cards that keep their screenshots in a <template>: fetch them when the card is near, not on page load.
    for (const t of $$('template.card-screens')) {
      const c = t.closest('.project'), link = $('.app-icon-link', c);
      link.setAttribute('aria-label', `View ${$('h3', c).textContent} screenshots`);
      new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); $$('img', t.content).forEach(im => { new Image().src = im.getAttribute('src'); }); } }).observe(c);
    }
  }
  return { init };
})();

/* =====================================================================
   2. Solar wind: the artwork's own strands, set in motion.
   A flow field is read out of the hero image, then used twice: a shader
   slides the light along the strands, and sparks ride the same paths.
   ===================================================================== */
const Wind = (() => {
  const FW = 216, FH = 144, SUN = [1.0, 0.04], IMG = '/assets/solar-wind-hero.webp';
  let art, hero, gl, glc, spc, sp, shade, img, flow, pix, bright = [], U, raf = 0, last = 0, t = 0;
  let W = 0, H = 0, map = null, seen = true, sparks = [], gust = 1, lastY = scrollY, lost = false;
  const mouse = { x: 2, y: 2, tx: 2, ty: 2, on: 0 };

  const breathe = () => new Promise(r => setTimeout(r));   // let taps and scrolling through between steps
  async function readFlow() {
    const c = document.createElement('canvas'); c.width = FW; c.height = FH;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, FW, FH);
    pix = g.getImageData(0, 0, FW, FH).data;
    const n = FW * FH, L = new Float32Array(n);
    for (let i = 0; i < n; i++) L[i] = (pix[i * 4] * .5 + pix[i * 4 + 1] * .3 + pix[i * 4 + 2] * .4) / 255;
    let a = new Float32Array(n), b = new Float32Array(n), d = new Float32Array(n);
    for (let y = 1; y < FH - 1; y++) for (let x = 1; x < FW - 1; x++) {
      const i = y * FW + x;
      const gx = L[i + 1 - FW] + 2 * L[i + 1] + L[i + 1 + FW] - L[i - 1 - FW] - 2 * L[i - 1] - L[i - 1 + FW];
      const gy = L[i + FW - 1] + 2 * L[i + FW] + L[i + FW + 1] - L[i - FW - 1] - 2 * L[i - FW] - L[i - FW + 1];
      a[i] = gx * gx; b[i] = gx * gy; d[i] = gy * gy;
    }
    // Box blur with a running sum: once along rows, once along columns.
    const pass = (src, r, len, lines, step, stride) => {
      const out = new Float32Array(n);
      for (let l = 0; l < lines; l++) {
        const o = l * stride; let sum = 0, k = 0;
        for (let j = 0; j < r; j++) { sum += src[o + j * step]; k++; }
        for (let j = 0; j < len; j++) {
          if (j + r < len) { sum += src[o + (j + r) * step]; k++; }
          if (j - r - 1 >= 0) { sum -= src[o + (j - r - 1) * step]; k--; }
          out[o + j * step] = sum / k;
        }
      }
      return out;
    };
    const blur = (src, r) => pass(pass(src, r, FW, FH, 1, FW), r, FH, FW, FW, 1);
    await breathe();
    a = blur(blur(a, 2), 2); b = blur(blur(b, 2), 2); d = blur(blur(d, 2), 2);
    await breathe();
    let fx = new Float32Array(n), fy = new Float32Array(n);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const i = y * FW + x;
      let px = (x / FW - SUN[0]) * 1.5 - .25, py = (y / FH - SUN[1]) + .12, m = Math.hypot(px, py) || 1; px /= m; py /= m;
      const th = .5 * Math.atan2(2 * b[i], a[i] - d[i]) + Math.PI / 2;
      let vx = Math.cos(th), vy = Math.sin(th);
      const s = vx * px + vy * py; if (s < 0) { vx = -vx; vy = -vy; }
      const co = Math.sqrt((a[i] - d[i]) ** 2 + 4 * b[i] ** 2) / (a[i] + d[i] + 1e-4), w = co * clamp(Math.abs(s) * 2.2, 0, 1);
      vx = lerp(px, vx, w); vy = lerp(py, vy, w); m = Math.hypot(vx, vy) || 1;
      fx[i] = vx / m; fy[i] = vy / m;
    }
    fx = blur(fx, 1); fy = blur(fy, 1);
    await breathe();
    flow = { fx, fy };
    bright = [];
    for (let i = 0; i < n; i++) { const k = Math.floor(clamp((L[i] - .12) * 7, 0, 4)); for (let j = 0; j < k; j++) bright.push(i); }
  }

  const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;varying vec2 v;uniform sampler2D img,flw;uniform vec2 sc,of,ms;uniform float t,push,amp;
    void main(){
      vec2 uv=v*sc+of,px=vec2(1.5,1.);
      vec2 d=(uv-ms)*px;float r=length(d);float f=exp(-r*r/.016)*push;
      uv-=(d/(r+.002))/px*f*.028;
      vec4 q=texture2D(flw,uv);vec2 fl=(q.rg*2.-1.)/px;
      float n=q.b*.6+uv.x*.35;
      float a=fract(t+n),b=fract(t+n+.5),w=1.-abs(a*2.-1.);
      vec3 A=texture2D(img,uv-fl*(a-.5)*amp).rgb,B=texture2D(img,uv-fl*(b-.5)*amp).rgb;
      vec3 c=mix(B,A,smoothstep(0.,1.,w));
      gl_FragColor=vec4(c*(1.+f*.35),1.);
    }`;
  function initGL() {
    gl = glc.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
    if (!gl) return false;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('wind shader', gl.getShaderInfoLog(s)); return false; }
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p');
    gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
    const tex = (unit, fill) => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, val] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
      fill();
    };
    tex(0, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img));
    const data = new Uint8Array(FW * FH * 4);
    for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
      const i = y * FW + x;
      data[i * 4] = (flow.fx[i] * .5 + .5) * 255; data[i * 4 + 1] = (flow.fy[i] * .5 + .5) * 255;
      data[i * 4 + 2] = (Math.sin(x * .11) * Math.cos(y * .13 + x * .04) * .5 + .5) * 255; data[i * 4 + 3] = 255;
    }
    tex(1, () => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FW, FH, 0, gl.RGBA, gl.UNSIGNED_BYTE, data));
    U = Object.fromEntries(['img', 'flw', 'sc', 'of', 'ms', 't', 'push', 'amp'].map(k => [k, gl.getUniformLocation(prog, k)]));
    gl.uniform1i(U.img, 0); gl.uniform1i(U.flw, 1);
    return true;
  }

  function resize() {
    if (!art) return;
    W = art.clientWidth; H = art.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 2), g = Math.min(dpr, 1.5);
    glc.width = W * g; glc.height = H * g; spc.width = W * dpr; spc.height = H * dpr;
    sp.setTransform(dpr, 0, 0, dpr, 0, 0);
    gl.viewport(0, 0, glc.width, glc.height);
    const k = Math.max(W / 1536, H / 1024), iw = 1536 * k, ih = 1024 * k;   // background-size: cover
    map = { iw, ih, ox: (W - iw) / 2, oy: (H - ih) / 2 };
    gl.uniform2f(U.sc, W / iw, H / ih); gl.uniform2f(U.of, -map.ox / iw, -map.oy / ih);
    art.style.backgroundImage = '';
    shade.style.backgroundImage = getComputedStyle(art).backgroundImage.replace(/,\s*url\([^)]*\)\s*$/, '');
    art.style.backgroundImage = 'none';
    const want = Math.round(clamp(W * H / 1500, 140, 520));
    while (sparks.length < want) sparks.push(spawn({}, true));
    sparks.length = want;
  }
  function spawn(s, anyAge) {
    const i = bright[Math.random() * bright.length | 0] || 0;
    s.x = (i % FW + Math.random()) / FW; s.y = ((i / FW | 0) + Math.random()) / FH;
    const r = pix[i * 4], b = pix[i * 4 + 2], hot = r > b * 1.15;
    s.c = hot ? (Math.random() < .3 ? '255,226,178' : '255,150,86') : (Math.random() < .3 ? '222,205,255' : '162,126,255');
    s.v = .03 + Math.random() ** 2 * .11; s.r = .5 + Math.random() ** 3 * 1.5;
    s.life = 1.6 + Math.random() * 3.2; s.age = anyAge ? Math.random() * s.life : 0; s.vx = s.vy = 0; s.wob = Math.random() * TAU;
    return s;
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    // Scrolling away is what makes the wind pick up.
    const dy = Math.abs(scrollY - lastY) / dt; lastY = scrollY;
    const target = 1 + clamp(scrollY / 500, 0, 1) * 1.4 + clamp(dy / 900, 0, 2.2);
    gust += (target - gust) * Math.min(1, dt * (target > gust ? 6 : 1.6));
    t += dt * .085 * gust;
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 9); mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 9);
    mouse.push = lerp(mouse.push || 0, mouse.on, Math.min(1, dt * 4));
    gl.uniform1f(U.t, t % 1); gl.uniform1f(U.amp, .06); gl.uniform1f(U.push, mouse.push); gl.uniform2f(U.ms, mouse.x, mouse.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    sp.clearRect(0, 0, W, H); sp.globalCompositeOperation = 'lighter'; sp.lineCap = 'round';
    for (const s of sparks) {
      s.age += dt;
      if (s.age > s.life || s.x < -.05 || s.y > 1.05 || s.x > 1.05 || s.y < -.05) spawn(s);
      const i = clamp(s.y * FH | 0, 0, FH - 1) * FW + clamp(s.x * FW | 0, 0, FW - 1);
      const wob = Math.sin(now / 700 + s.wob) * .22, v = s.v * gust;
      let tx = (flow.fx[i] - flow.fy[i] * wob) * v, ty = (flow.fy[i] + flow.fx[i] * wob) * v;
      const dx = (s.x - mouse.x) * 1.5, dyy = s.y - mouse.y, r2 = dx * dx + dyy * dyy;
      if (r2 < .05 && mouse.push > .02) {          // slip around the cursor
        const r = Math.sqrt(r2) + .01, f = Math.exp(-r2 / .012) * mouse.push * .34, side = Math.sign(tx * dyy - ty * dx) || 1;
        tx += (dx / r - dyy / r * -side * .8) * f; ty += (dyy / r + dx / r * -side * .8) * f;
      }
      const e = Math.min(1, dt * 7); s.vx += (tx - s.vx) * e; s.vy += (ty - s.vy) * e;
      s.x += s.vx / 1.5 * dt; s.y += s.vy * dt;
      const X = map.ox + s.x * map.iw, Y = map.oy + s.y * map.ih;
      if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue;
      const k = s.age / s.life, al = Math.min(1, k * 6, (1 - k) * 2.5) * .9;
      const tl = .09, ex = s.vx / 1.5 * map.iw * tl, ey = s.vy * map.ih * tl;
      sp.strokeStyle = `rgba(${s.c},${al * .55})`; sp.lineWidth = s.r;
      sp.beginPath(); sp.moveTo(X - ex, Y - ey); sp.lineTo(X, Y); sp.stroke();
      sp.fillStyle = `rgba(${s.c},${al})`; sp.beginPath(); sp.arc(X, Y, s.r * .8, 0, TAU); sp.fill();
    }
  }
  const run = () => { const on = art && seen && !lost && !reduced.matches && !document.hidden; if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } if (!on && raf) { cancelAnimationFrame(raf); raf = 0; } };

  // The last sparks blow down the page and light up "shipped."
  function land() {
    const word = $('#work-title .muted'); if (!word) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || reduced.matches) return;
      io.disconnect();
      const c = document.createElement('canvas'), g = c.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
      c.className = 'landing'; c.width = innerWidth * dpr; c.height = innerHeight * dpr; g.scale(dpr, dpr); document.body.append(c);
      const ps = Array.from({ length: innerWidth < 700 ? 60 : 120 }, () => ({ d: Math.random() * .55, u: Math.random(), w: Math.random(), a: Math.random(), s: .85 + Math.random() * .35, r: .6 + Math.random() * 1.3 }));
      const t0 = performance.now(); let lit = false;
      (function fly(now) {
        const T = (now - t0) / 1000, b = word.getBoundingClientRect(); g.clearRect(0, 0, innerWidth, innerHeight); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        const at = (p, k) => {
          const sx = innerWidth * (.62 + p.a * .45), sy = -40 - p.w * 60, ex = b.left + p.u * b.width, ey = b.top + b.height * (.3 + p.w * .5);
          const mx = lerp(sx, ex, .32) + 60, my = lerp(sy, ey, .85), q = 1 - k;
          return [q * q * sx + 2 * q * k * mx + k * k * ex, q * q * sy + 2 * q * k * my + k * k * ey];
        };
        for (const p of ps) {
          const k = clamp((T - p.d) / p.s, 0, 1); if (k <= 0 || k >= 1) continue;
          const e = 1 - (1 - k) ** 2.2, [x, y] = at(p, e), [x0, y0] = at(p, Math.max(0, e - .045));
          const col = `${lerp(255, 180, p.u) | 0},${lerp(166, 141, p.u) | 0},${lerp(110, 247, p.u) | 0}`, al = Math.min(1, k * 5, (1 - k) * 5);
          g.strokeStyle = `rgba(${col},${al * .8})`; g.lineWidth = p.r; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
        }
        if (!lit && T > .62) { lit = true; word.classList.add('lit'); }
        if (T < 1.9) requestAnimationFrame(fly); else c.remove();
      })(t0);
    }, { rootMargin: '0px 0px -22% 0px', threshold: 1 });
    io.observe(word);
  }

  async function init() {
    if (navigator.connection?.saveData) return;
    art = $('.hero-art'); hero = $('.hero');
    glc = document.createElement('canvas'); spc = document.createElement('canvas'); shade = document.createElement('div');
    glc.className = spc.className = 'wind-layer'; shade.className = 'wind-shade';
    sp = spc.getContext('2d');
    img = new Image(); img.src = IMG;
    try { await img.decode(); } catch { return; }
    await readFlow();
    await breathe();
    if (!initGL()) { art = null; return; }
    glc.addEventListener('webglcontextlost', () => { lost = true; update(); });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(hero);
    document.addEventListener('visibilitychange', run);
    addEventListener('resize', () => { if (glc.isConnected) resize(); });
    hero.addEventListener('pointermove', e => {
      if (!map || e.pointerType === 'touch') return;
      const b = art.getBoundingClientRect();
      mouse.tx = (e.clientX - b.left - map.ox) / map.iw; mouse.ty = (e.clientY - b.top - map.oy) / map.ih;
      if (!mouse.on) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
      mouse.on = 1;
    });
    hero.addEventListener('pointerleave', () => { mouse.on = 0; });
    land();
    update();
  }
  function update() {
    if (!art || !gl) return;
    if (!reduced.matches && !lost) {
      if (!glc.isConnected) art.append(glc, spc, shade);
      resize(); requestAnimationFrame(() => art.classList.add('wind-ready'));
    } else { art.classList.remove('wind-ready'); art.style.backgroundImage = ''; glc.remove(); spc.remove(); shade.remove(); }
    run();
  }
  return { init, update };
})();

/* =====================================================================
   3. Blue walks you down the page.
   A posed skeleton drawn as tapered capsules. Drawing every part once in
   neon (slightly fatter) and once in the page color leaves one clean outline.
   ===================================================================== */
const Blue = (() => {
  const VW = 204, VH = 132, G = 104, OX = 16; // drawing units; G is the ground
  const CYAN = '#37dcf5', GOLD = '#ffc63b', BG = '#0b0b0e';
  let box, cv, c, trail, scale = .8, raf = 0, last = 0, clock = 0;
  let x = null, v = 0, phase = 0, amp = 0, face = 1, turn = 1, sit = 1, lie = 0, perk = 0, still = 9, lookAt = 0, blink = 0, wag = 0;
  const ptr = { x: 0, y: 0, t: -9 };
  let motto = null, start = 0, covered = false, checked = false, tick = 0, lastY = 0, quiet = 0, link, blocked = false, called = false;   // called: someone points at Blue

  function cap(p, x1, y1, r1, x2, y2, r2) {
    const d = Math.hypot(x2 - x1, y2 - y1);
    if (d <= Math.abs(r1 - r2) + .01) { const b = r1 > r2; p.moveTo((b ? x1 : x2) + Math.max(r1, r2), b ? y1 : y2); p.arc(b ? x1 : x2, b ? y1 : y2, Math.max(r1, r2), 0, TAU); return; }
    const a = Math.atan2(y2 - y1, x2 - x1), b = Math.acos((r1 - r2) / d);
    p.moveTo(x1 + r1 * Math.cos(a + b), y1 + r1 * Math.sin(a + b));
    p.arc(x1, y1, r1, a + b, a - b + TAU); p.arc(x2, y2, r2, a - b, a + b); p.closePath();
  }
  const ik = (ax, ay, bx, by, l1, l2, dir) => {
    const d = clamp(Math.hypot(bx - ax, by - ay), 1, l1 + l2 - .05), a = Math.atan2(by - ay, bx - ax);
    const k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * dir;
    return [ax + Math.cos(a + k) * l1, ay + Math.sin(a + k) * l1];
  };
  const foot = ph => {
    ph = ((ph % 1) + 1) % 1; const st = .56;
    if (ph < st) return [lerp(1, -1, ph / st), 0];
    const s = (ph - st) / (1 - st); return [lerp(-1, 1, s * s * (3 - 2 * s)), Math.sin(s * Math.PI)];
  };
  // Each leg: [hip/shoulder, mid joint, ankle, paw]
  function standLeg(hind, ph, far, bob) {
    const [fx, fy] = foot(ph), A = 12 * amp, o = far ? 5 : 0;
    if (!hind) {
      const sh = [91 + o, 68 + bob], paw = [94 + o + fx * A, 100.6 - fy * 9 * amp], wr = [paw[0] - 2.4 - fy * 3 * amp, paw[1] - 7 + fy * amp * 1.5];
      return [sh, ik(...sh, ...wr, 14, 13.5, 1), wr, paw];
    }
    const hp = [50 + o, 66 + bob], paw = [49 + o + fx * A, 100.6 - fy * 8 * amp], hk = [paw[0] - 6 - fy * 2 * amp, paw[1] - 10.5];
    return [hp, ik(...hp, ...hk, 16, 15, -1), hk, paw];
  }
  const SIT = {
    R: [57, 86], C: [81, 65], N: [87, 53], H: [101, 33],
    front: [[85, 70], [85, 84], [87.5, 94], [91, 100.6]], frontF: [[89, 70], [90, 84], [93, 94], [97, 100.6]],
    hind: [[59, 88], [76, 86], [63, 98], [78, 100.6]], hindF: [[62, 88], [80, 87], [67, 98], [83, 100.6]], T: [46, 93], ta: Math.PI + .02
  };
  const LIE = {
    R: [45, 88], C: [84, 92], N: [94, 88], H: [108, 85.5],
    front: [[88, 94], [92, 99], [108, 101], [124, 101]], frontF: [[91, 94], [96, 98], [114, 100], [131, 100.6]],
    hind: [[47, 90], [62, 87], [52, 99], [70, 101]], hindF: [[50, 91], [66, 89], [58, 99], [75, 101]], T: [35, 95], ta: Math.PI + .02
  };
  const mix = (a, b, d) => { const p = q => lerp(lerp(a[q], b[q], sit), d[q], lie); return [p(0), p(1)]; };
  const mixLeg = (a, b, d) => a.map((_, i) => mix(a[i], b[i], d[i]));

  function legCaps(p, L, hind, grow) {
    const r = hind ? [10.5, 6, 3.1, 3.2] : [7.5, 4.6, 3.2, 3.2];
    for (let i = 0; i < 3; i++) cap(p, ...L[i], r[i] + grow, ...L[i + 1], r[i + 1] + grow);
    cap(p, L[3][0], L[3][1], 3.2 + grow, L[3][0] + 3.4, L[3][1] + .5, 2.7 + grow);
  }
  function paint() {
    const bob = Math.sin(phase * TAU * 2) * 1.3 * amp, breath = Math.sin(clock * 1.9) * .35 * (1 - amp), idle = 1 - Math.max(sit, lie);
    const ST = { R: [51, 62 + bob], C: [89, 63 + bob * .6], N: [97, 53 + bob * .5], H: [113, 35 + bob * .9 - perk * 2], T: [41, 55 + bob], ta: Math.PI + .42 };
    const R = mix(ST.R, SIT.R, LIE.R), C = mix(ST.C, SIT.C, LIE.C), N = mix(ST.N, SIT.N, LIE.N), Hd = mix(ST.H, SIT.H, LIE.H), Tb = mix(ST.T, SIT.T, LIE.T);
    Hd[1] -= perk * 2.5 * (1 - lie) - breath * .5;
    const hf = mixLeg(standLeg(true, phase, true, bob), SIT.hindF, LIE.hindF), ff = mixLeg(standLeg(false, phase + .5, true, bob), SIT.frontF, LIE.frontF);
    const hn = mixLeg(standLeg(true, phase + .5, false, bob), SIT.hind, LIE.hind), fn = mixLeg(standLeg(false, phase, false, bob), SIT.front, LIE.front);
    const ha = lerp(.1 - perk * .18 + lookAt * (1 - amp), .06, lie) + Math.sin(phase * TAU * 2 + 1) * .035 * amp;

    // Tail: a feathered plume along a bending chain
    const ta = lerp(lerp(ST.ta, SIT.ta, sit), LIE.ta, lie), curl = lerp(.16, .02, Math.max(sit, lie)), tail = [Tb];
    let ang = ta + wag * lerp(.5, .16, Math.max(sit, lie)), q = Tb;
    for (let i = 0; i < 5; i++) { q = [q[0] + Math.cos(ang) * 7.6, Math.min(q[1] + Math.sin(ang) * 7.6, G - 5)]; tail.push(q); ang += curl + wag * .13 + Math.sin(phase * TAU * 2 - i) * .05 * amp; }
    const tr = [3, 4.4, 5.6, 5.8, 4.2, 1.2];

    const hc = Math.cos(ha), hs = Math.sin(ha), P = (a, b) => [Hd[0] + a * hc - b * hs, Hd[1] + a * hs + b * hc];
    const body = grow => {
      const p = new Path2D();
      for (let i = 0; i < 5; i++) cap(p, ...tail[i], tr[i] + grow, ...tail[i + 1], tr[i + 1] + grow);
      cap(p, ...R, lerp(13, 14.5, lie) + grow, ...C, lerp(15.2, 11, lie) + breath + grow);
      cap(p, ...C, lerp(13.5, 11, lie) + breath + grow, ...N, lerp(11.5, 9.5, lie) + grow);
      cap(p, ...N, lerp(11.5, 9.5, lie) + grow, ...P(-2, 2), 8.2 + grow);
      cap(p, ...P(0, 0), 10.4 + grow, ...P(5, 1.6), 8.6 + grow);
      cap(p, ...P(5, 2.4), 7.6 + grow, ...P(19, 5), 4.5 + grow);
      legCaps(p, hn, true, grow); legCaps(p, fn, false, grow);
      return p;
    };
    const far = grow => { const p = new Path2D(); legCaps(p, hf, true, grow); legCaps(p, ff, false, grow); return p; };

    c.save();
    c.clearRect(0, 0, VW, VH);
    c.translate(VW / 2, 0); c.scale(Math.abs(turn) < .08 ? .08 * Math.sign(turn || 1) : turn, 1); c.translate(OX - VW / 2, 0);
    c.lineCap = c.lineJoin = 'round';
    c.fillStyle = BG; c.fill(far(2.6)); c.fill(body(3));
    c.fillStyle = '#1a7886'; c.fill(far(.8)); c.fillStyle = BG; c.fill(far(-.8));
    c.save(); c.shadowColor = CYAN; c.shadowBlur = 9 * scale * (cv.width / cv.clientWidth || 1); c.fillStyle = CYAN; c.fill(body(1)); c.restore();
    c.fillStyle = BG; c.fill(body(-.9));

    const line = (col, w, pts) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(...pts[0]); if (pts.length === 3) c.quadraticCurveTo(...pts[1], ...pts[2]); else c.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); c.stroke(); };
    c.save(); c.shadowColor = GOLD; c.shadowBlur = 5 * scale;
    // Gold feathering, as in the logo: chest, haunch, tail
    c.globalAlpha = 1 - lie;
    line(GOLD, 1.7, [[N[0] + 5, N[1] + 2], [N[0] + 7, N[1] + 9], [N[0] + 1, N[1] + 14]]);
    line(GOLD, 1.7, [[N[0] - 2, N[1] + 5], [N[0], N[1] + 12], [N[0] - 6, N[1] + 17]]);
    c.globalAlpha = 1;
    line(GOLD, 1.7, [[hn[0][0] + 5, hn[0][1] - 9], [hn[0][0] + 13, hn[0][1] - 4], [hn[0][0] + 10, hn[0][1] + 7]]);
    line(GOLD, 1.6, [tail[1], tail[2], tail[3], tail[4]]);
    // Muzzle and brow
    line(GOLD, 1.6, [P(20, 8.2), P(14, 9.4), P(9.5, 6.6)]);
    line(GOLD, 1.6, [P(3.4, -5.2), P(6.6, -7.6), P(9.4, -4.6)]);
    c.restore();
    // Eye
    if (blink > .5) line(CYAN, 1.5, [P(5, -1), P(7, .4), P(9, -1)]);
    else { c.fillStyle = CYAN; c.beginPath(); c.arc(...P(7, -1.4), 1.65, 0, TAU); c.fill(); }
    // Nose
    c.fillStyle = CYAN; c.beginPath(); c.ellipse(...P(22, 2.4), 2.9, 2.3, ha + .2, 0, TAU); c.fill();
    // Ear: lifts when something is interesting
    const er = .12 - perk * .5 + Math.sin(phase * TAU * 2 + 2) * .16 * amp, ec = Math.cos(er), es = Math.sin(er), E = (a, b) => P(-3 + a * ec - b * es, -5 + a * es + b * ec);
    c.beginPath(); c.moveTo(...E(-1, -2)); c.bezierCurveTo(...E(-8, 1), ...E(-11, 13), ...E(-6, 17)); c.bezierCurveTo(...E(-1, 20), ...E(4, 11), ...E(4, 1));
    c.fillStyle = BG; c.fill(); c.strokeStyle = CYAN; c.lineWidth = 1.8; c.stroke();
    line(GOLD, 1.5, [E(-3.6, 4), E(-6.4, 9), E(-4.4, 13)]);
    c.restore();
  }

  // Blue is a link to /blue/, except when resting on top of something else you can press.
  function onButton(y) {
    const l = linkX(), rt = l + link.offsetWidth, top = y - link.offsetHeight;
    return $$('main a, main button, main input, .site-header a, .site-header button').some(e => { const b = e.getBoundingClientRect(); return b.width && b.left < rt && b.right > l && b.top < y && b.bottom > top; });
  }
  const linkX = () => clamp(x + 22 * scale, innerWidth * .02, innerWidth * .98 - 160 * scale);
  // Blue steps out of the way after stopping on top of something you might be reading.
  function onText(y) {
    const l = x + (face > 0 ? 18 : 44) * scale, rt = x + (face > 0 ? 160 : 186) * scale, top = y - 80 * scale, range = document.createRange();
    const hit = b => b.left < rt && b.right > l && b.top < y && b.bottom > top;
    const walk = document.createTreeWalker($('main'), NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode;
      if (!n.data.trim() || !hit(n.parentElement.getBoundingClientRect())) continue;
      range.selectNodeContents(n);
      if ([...range.getClientRects()].some(hit)) return true;
    }
    return false;
  }
  function floorY() { const f = $('.site-footer'); return Math.min(innerHeight - 1, f ? f.getBoundingClientRect().top + 1 : 1e9); }
  function size() {
    scale = innerWidth < 700 ? .48 : .8; checked = false; const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.style.width = VW * scale + 'px'; cv.style.height = VH * scale + 'px'; cv.width = VW * scale * dpr; cv.height = VH * scale * dpr;
    link.style.width = 160 * scale + 'px'; link.style.height = Math.max(44, 88 * scale) + 'px';
    c.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0); x = null;
    start = ($('.hero-bottom .mono')?.getBoundingClientRect().right || 0) - 2 * scale;
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; clock += dt;
    const max = document.documentElement.scrollHeight - innerHeight, prog = clamp(scrollY / Math.max(1, max), 0, 1);
    const pad = innerWidth * (innerWidth < 700 ? .06 : .05), w = VW * scale, from = start, to = innerWidth - pad - 194 * scale, goal = lerp(from, to, prog);
    if (x === null) x = goal;
    const want = clamp((goal - x) * 3.6, -760, 760); v += (want - v) * Math.min(1, dt * 16);
    if (Math.abs(goal - x) < .6 && Math.abs(v) < 8) { v = 0; x = goal; }
    x += v * dt;
    const sp = Math.abs(v), moving = sp > 10;
    still = moving ? 0 : still + dt;
    if (sp > 24) face = Math.sign(v); else if (lie > .05 && prog > .965) face = -1;
    else if (still > .5 && prog < .02) face = 1;
    else if (still > .8 && perk > .5) { const lg = $('.bluedb-logo').getBoundingClientRect(); face = Math.sign(lg.left + lg.width / 2 - x - w / 2) || 1; }
    turn += (face - turn) * Math.min(1, dt * 13);
    amp += ((moving ? clamp(.45 + sp / 420, .45, 1.15) : 0) - amp) * Math.min(1, dt * 9);
    phase += Math.min(sp / (43 * scale * Math.max(.5, amp)), 3.3) * dt;
    const atEnd = prog > .965, ease = Math.min(1, dt * 5.5);
    const wantLie = still > .55 && atEnd && !called ? 1 : 0, wantSit = still > .55 && !wantLie ? 1 : 0;
    lie += (wantLie - lie) * ease * .7; sit += (wantSit - sit) * ease;

    const db = $('#blue-db')?.getBoundingClientRect(), near = db && db.top < innerHeight * .62 && db.bottom > innerHeight * .35;
    perk += ((near || called ? 1 : 0) - perk) * Math.min(1, dt * 6);
    const cheer = motto?.cheer > clock ? 1 : 0, happy = Math.max(perk, cheer);
    wag = Math.sin(clock * lerp(3.2, 15, happy)) * lerp(.22, .85, happy) * lerp(1, .5, amp);
    // Glances at the cursor while sitting
    let look = 0;
    if (clock - ptr.t < 2.5 && still > .8) { const hx = x + w * (face > 0 ? .62 : .38), hy = floorY() - 70 * scale; look = clamp(Math.atan2(ptr.y - hy, Math.max(60, (ptr.x - hx) * face)), -.42, .3); }
    lookAt += (look - lookAt) * Math.min(1, dt * 5);
    const asleep = lie > .95 && still > 5 && !cheer && !called; blink = asleep || (clock % 4.3) < .13 ? 1 : 0;

    const y = floorY();
    box.style.transform = `translate3d(0,${y}px,0)`;
    cv.style.transform = `translate3d(${x}px,${-G * scale}px,0)`;
    trail.style.transform = `scaleX(${Math.max(0, x + w * .4 - pad) / 100})`;
    // On a phone Blue barely moves as the page scrolls, so a scroll counts too.
    quiet = scrollY === lastY ? quiet + dt : 0; lastY = scrollY;
    if (moving || !quiet) checked = covered = false;
    else if (!checked && Math.min(still, quiet) > .3) { checked = true; covered = !atEnd && onText(y); blocked = onButton(y); }
    cv.style.opacity = covered ? 0 : 1;
    const ready = checked && !covered && !blocked;
    link.style.transform = `translate3d(${linkX()}px,${-link.offsetHeight}px,0)`;
    link.style.setProperty('--up', lerp(88, 34, lie) * scale + 6 + 'px');      // the label sits just above Blue, sitting or lying down
    link.classList.toggle('ready', ready); link.classList.toggle('offer', ready && still > 1.2 && (atEnd || prog < .02));
    if (covered && still > 1) return;                 // out of sight: nothing to draw
    if (still > 1 && tick++ % 2) return;              // at rest: half the frames is plenty
    paint();
  }

  // while(alive) { keepLearning() } types itself out when it comes into view
  function splitMotto() {
    const h = $('.life-motto'); if (!h) return;
    const code = $('code', h), chars = [];
    h.setAttribute('aria-label', code.textContent); code.setAttribute('aria-hidden', 'true');
    (function walk(node) {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const f = document.createDocumentFragment();
          for (const ch of n.textContent) { const s = document.createElement('span'); s.className = 'ch'; s.style.color = 'inherit'; s.textContent = ch; f.append(s); chars.push(s); }
          n.replaceWith(f);
        } else walk(n);
      }
    })(code);
    motto = { h, chars, cheer: 0, started: false };
    new IntersectionObserver(([e], io) => { if (e.isIntersecting && !reduced.matches) { io.disconnect(); type(); } }, { threshold: 1, rootMargin: '0px 0px -12% 0px' }).observe(h);
  }
  function type() {
    let i = 0;
    (function step() {
      motto.chars[i - 1]?.classList.remove('tip');
      if (i >= motto.chars.length) { motto.chars.at(-1).classList.add('tip'); motto.h.classList.add('done'); motto.cheer = clock + 2.2; return; }
      const el = motto.chars[i++]; el.classList.add('on', 'tip');
      setTimeout(step, el.textContent === ' ' ? 40 : /[({]/.test(el.textContent) ? 190 : 48 + Math.random() * 45);
    })();
  }
  function init() {
    box = document.createElement('div'); box.className = 'blue-floor';
    box.innerHTML = '<div class="blue-line"></div><div class="blue-trail"></div><canvas class="blue-dog" aria-hidden="true"></canvas><a class="blue-play" href="/blue/"><span>Play with Blue</span></a>';
    cv = $('canvas', box); c = cv.getContext('2d'); trail = $('.blue-trail', box); link = $('.blue-play', box);
    for (const [on, off] of [['pointerenter', 'pointerleave'], ['focus', 'blur']]) { link.addEventListener(on, () => { called = true; }); link.addEventListener(off, () => { called = false; }); }
    addEventListener('resize', () => box.isConnected && size());
    addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = clock; }, { passive: true });
    document.fonts?.ready.then(() => { if (box.isConnected) size(); });
    splitMotto(); update();
  }
  function update() {
    const on = !reduced.matches;
    document.documentElement.classList.toggle('blue-on', on);
    if (on && !box.isConnected) { document.body.append(box); size(); last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!on && box?.isConnected) { cancelAnimationFrame(raf); raf = 0; box.remove(); }
  }
  return { init, update };
})();

Viewer.init();
Blue.init();
(window.requestIdleCallback || (f => setTimeout(f, 200)))(() => Wind.init());
reduced.addEventListener('change', () => { Wind.update(); Blue.update(); });
})();
