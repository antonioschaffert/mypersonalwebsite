// Solar wind, by Tony Schaffert. https://tonyschaffert.com/effects/solar-wind/
// A background in one file. Nothing to install.
//
//   import solarWind from './solar-wind.js'
//   const fx = solarWind(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { image: '/assets/solar-wind-hero.webp', speed: 1, stretch: 0.06, sparks: 260, push: 1, warm: '#ff9656', cool: '#a27eff' };

const FLOW = `precision highp float;
uniform vec2 size,scale,offset,mouse,ratio; uniform float time,push,stretch; uniform sampler2D picture,flow;
void main(){
  vec2 v=gl_FragCoord.xy/size;v.y=1.-v.y;
  vec2 uv=v*scale+offset,d=(uv-mouse)*ratio;float r=length(d),f=exp(-r*r/.016)*push;
  uv-=d/(r+.002)/ratio*f*.028;
  vec4 q=texture2D(flow,uv);vec2 way=(q.rg*2.-1.)/ratio;
  // Two copies slide along the strands and trade places before either has gone too far.
  float n=q.b*.6+uv.x*.35,a=fract(time+n),b=fract(time+n+.5);
  vec3 A=texture2D(picture,uv-way*(a-.5)*stretch).rgb,B=texture2D(picture,uv-way*(b-.5)*stretch).rgb;
  gl_FragColor=vec4(mix(B,A,smoothstep(0.,1.,1.-abs(a*2.-1.)))*(1.+f*.35),1.);
}`;

export default function solarWind(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, map = null, field = null, t0 = 0, gone = false;
  const FW = 216, sparks = [], mouse = { x: 2, y: 2, tx: 2, ty: 2, on: 0, push: 0 };
  const top = fill(el, (w, h, dpr) => { c.setTransform(dpr, 0, 0, dpr, 0, 0); });
  const c = top.canvas.getContext('2d');
  const view = shader(el, FLOW, (w, h) => { W = w; H = h; fit(); run?.refresh(); });
  const picture = new Image();
  picture.crossOrigin = 'anonymous';

  // Same framing as background-size: cover
  function fit() {
    if (!field) return;
    const k = Math.max(W / picture.naturalWidth, H / picture.naturalHeight), w = picture.naturalWidth * k, h = picture.naturalHeight * k;
    map = { w, h, x: (W - w) / 2, y: (H - h) / 2 };
    view.set('scale', [W / w, H / h]); view.set('offset', [-map.x / w, -map.y / h]);
  }
  // Which way does each part of the picture run? Edges say so: a strand runs across its own gradient.
  function read() {
    const wide = picture.naturalWidth / picture.naturalHeight, FH = Math.round(FW / wide), n = FW * FH;
    const g = Object.assign(document.createElement('canvas'), { width: FW, height: FH }).getContext('2d', { willReadFrequently: true });
    g.drawImage(picture, 0, 0, FW, FH);
    const px = g.getImageData(0, 0, FW, FH).data, light = new Float32Array(n);
    for (let i = 0; i < n; i++) light[i] = (px[i * 4] * 0.5 + px[i * 4 + 1] * 0.3 + px[i * 4 + 2] * 0.4) / 255;
    let xx = new Float32Array(n), xy = new Float32Array(n), yy = new Float32Array(n);
    for (let y = 1; y < FH - 1; y++) for (let x = 1; x < FW - 1; x++) {
      const i = y * FW + x, L = light;
      const gx = L[i + 1 - FW] + 2 * L[i + 1] + L[i + 1 + FW] - L[i - 1 - FW] - 2 * L[i - 1] - L[i - 1 + FW];
      const gy = L[i + FW - 1] + 2 * L[i + FW] + L[i + FW + 1] - L[i - FW - 1] - 2 * L[i - FW] - L[i - FW + 1];
      xx[i] = gx * gx; xy[i] = gx * gy; yy[i] = gy * gy;
    }
    const pass = (src, r, len, lines, step, stride) => {
      const out = new Float32Array(n);
      for (let l = 0; l < lines; l++) {
        const at = l * stride; let sum = 0, k = 0;
        for (let j = 0; j < r; j++) { sum += src[at + j * step]; k++; }
        for (let j = 0; j < len; j++) {
          if (j + r < len) { sum += src[at + (j + r) * step]; k++; }
          if (j - r - 1 >= 0) { sum -= src[at + (j - r - 1) * step]; k--; }
          out[at + j * step] = sum / k;
        }
      }
      return out;
    };
    const blur = (s, r) => pass(pass(s, r, FW, FH, 1, FW), r, FH, FW, FW, 1);
    xx = blur(blur(xx, 2), 2); xy = blur(blur(xy, 2), 2); yy = blur(blur(yy, 2), 2);
    // Overall drift: from the brightest side toward the darkest.
    let bx = 0, by = 0, sum = 0;
    for (let i = 0; i < n; i++) { const w = light[i] ** 2; bx += (i % FW) * w; by += (i / FW | 0) * w; sum += w; }
    const sx = bx / sum / FW > 0.5 ? 1 : 0, sy = by / sum / FH > 0.6 ? 1 : 0;
    let fx = new Float32Array(n), fy = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let px0 = ((i % FW) / FW - sx) * wide - (sx ? 0.25 : -0.25), py0 = (i / FW | 0) / FH - sy + (sy ? -0.12 : 0.12), m = Math.hypot(px0, py0) || 1;
      px0 /= m; py0 /= m;
      const turn = 0.5 * Math.atan2(2 * xy[i], xx[i] - yy[i]) + Math.PI / 2;
      let vx = Math.cos(turn), vy = Math.sin(turn); const along = vx * px0 + vy * py0;
      if (along < 0) { vx = -vx; vy = -vy; }
      const sure = Math.sqrt((xx[i] - yy[i]) ** 2 + 4 * xy[i] ** 2) / (xx[i] + yy[i] + 1e-4) * Math.min(1, Math.abs(along) * 2.2);
      vx = px0 + (vx - px0) * sure; vy = py0 + (vy - py0) * sure; m = Math.hypot(vx, vy) || 1;
      fx[i] = vx / m; fy[i] = vy / m;
    }
    fx = blur(fx, 1); fy = blur(fy, 1);
    const bright = [];
    for (let i = 0; i < n; i++) for (let k = Math.min(4, (light[i] - 0.12) * 7 | 0); k > 0; k--) bright.push(i);
    field = { fx, fy, px, bright: bright.length ? bright : [n >> 1], FH, wide };
    view.texture('picture', 0, gl => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture));
    const data = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) data.set([(fx[i] * 0.5 + 0.5) * 255, (fy[i] * 0.5 + 0.5) * 255, (Math.sin(i % FW * 0.11) * Math.cos((i / FW | 0) * 0.13) * 0.5 + 0.5) * 255, 255], i * 4);
    view.texture('flow', 1, gl => gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, FW, FH, 0, gl.RGBA, gl.UNSIGNED_BYTE, data));
    view.set('ratio', [wide, 1]);
    fit();
  }
  function spawn(s, anyAge) {
    const i = field.bright[Math.random() * field.bright.length | 0];
    s.x = (i % FW + Math.random()) / FW; s.y = ((i / FW | 0) + Math.random()) / field.FH;
    s.color = field.px[i * 4] > field.px[i * 4 + 2] * 1.15 ? 'warm' : 'cool';
    s.v = 0.03 + Math.random() ** 2 * 0.11; s.r = 0.5 + Math.random() ** 3 * 1.5; s.vx = s.vy = 0;
    s.life = 1.6 + Math.random() * 3.2; s.age = anyAge ? Math.random() * s.life : 0; s.wob = Math.random() * 6.28;
    return s;
  }
  const run = loop(el, (t, dt) => {
    if (!field) return;
    const ease = k => Math.min(1, dt * k);
    t0 += dt * 0.085 * o.speed;
    mouse.x += (mouse.tx - mouse.x) * ease(9); mouse.y += (mouse.ty - mouse.y) * ease(9); mouse.push += (mouse.on * o.push - mouse.push) * ease(4);
    view.set('time', t0 % 1); view.set('stretch', o.stretch); view.set('push', mouse.push); view.set('mouse', [mouse.x, mouse.y]);
    view.draw();
    const want = Math.round(o.sparks * Math.min(1, W * H / 500000 + 0.25));
    while (sparks.length < want) sparks.push(spawn({}, true));
    sparks.length = want;
    c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const s of sparks) {
      s.age += dt;
      if (s.age > s.life || s.x < -0.05 || s.x > 1.05 || s.y < -0.05 || s.y > 1.05) spawn(s);
      const i = Math.min(field.FH - 1, Math.max(0, s.y * field.FH | 0)) * FW + Math.min(FW - 1, Math.max(0, s.x * FW | 0));
      const wob = Math.sin(t * 1.4 + s.wob) * 0.22, v = s.v * o.speed;
      let tx = (field.fx[i] - field.fy[i] * wob) * v, ty = (field.fy[i] + field.fx[i] * wob) * v;
      const dx = (s.x - mouse.x) * field.wide, dy = s.y - mouse.y, r2 = dx * dx + dy * dy;
      if (r2 < 0.05 && mouse.push > 0.02) {                       // slip around the pointer
        const r = Math.sqrt(r2) + 0.01, f = Math.exp(-r2 / 0.012) * mouse.push * 0.34, side = Math.sign(tx * dy - ty * dx) || 1;
        tx += (dx + dy * side * 0.8) / r * f; ty += (dy - dx * side * 0.8) / r * f;
      }
      s.vx += (tx - s.vx) * ease(7); s.vy += (ty - s.vy) * ease(7);
      s.x += s.vx / field.wide * dt; s.y += s.vy * dt;
      const X = map.x + s.x * map.w, Y = map.y + s.y * map.h, k = s.age / s.life, a = Math.min(1, k * 6, (1 - k) * 2.5) * 0.9;
      if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue;
      c.strokeStyle = c.fillStyle = o[s.color]; c.lineWidth = s.r;
      c.globalAlpha = a * 0.55; c.beginPath(); c.moveTo(X - s.vx / field.wide * map.w * 0.09, Y - s.vy * map.h * 0.09); c.lineTo(X, Y); c.stroke();
      c.globalAlpha = a; c.beginPath(); c.arc(X, Y, s.r * 0.8, 0, 6.2832); c.fill();
    }
    c.globalAlpha = 1;
  });
  const move = e => {
    if (!map || e.pointerType === 'touch') return;
    const b = el.getBoundingClientRect();
    mouse.tx = (e.clientX - b.left - map.x) / map.w; mouse.ty = (e.clientY - b.top - map.y) / map.h;
    if (!mouse.on) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    mouse.on = 1;
  };
  const leave = () => { mouse.on = 0; };
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
  picture.onload = () => { if (!gone) { read(); run.refresh(); } };
  picture.onerror = () => console.warn(`Solar wind could not load ${o.image}. Set the image option to a picture on your site.`);
  picture.src = o.image;
  top.size(); view.size();
  return {
    set(more) { const { image } = o; o = { ...o, ...more }; if (o.image !== image) picture.src = o.image; run.refresh(); },
    destroy() { gone = true; run.stop(); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); view.remove(); top.remove(); },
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

// Draws a fragment shader on a canvas. Without WebGL it quietly does nothing, and el's own background shows.
function shader(el, source, onSize, options) {
  const box = fill(el, (w, h) => {
    if (gl) { gl.viewport(0, 0, box.canvas.width, box.canvas.height); set('size', [box.canvas.width, box.canvas.height]); }
    onSize?.(w, h);
  }, { maxDpr: 1.5, ...options });
  const gl = box.canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  const places = {};
  let program;
  if (gl) {
    gl.getExtension('OES_standard_derivatives');
    program = gl.createProgram();
    const parts = [[gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'], [gl.FRAGMENT_SHADER, source]];
    for (const [type, code] of parts) {
      const s = gl.createShader(type);
      gl.shaderSource(s, code); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
      gl.attachShader(program, s);
    }
    gl.linkProgram(program); gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  }
  // Numbers, arrays and '#rrggbb' colors
  function set(name, value) {
    if (!gl) return;
    const at = places[name] ??= gl.getUniformLocation(program, name);
    const v = typeof value === 'string' ? [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16) / 255) : [value].flat();
    gl[`uniform${v.length}f`](at, ...v);
  }
  return {
    gl, set, size: box.size,
    texture(name, unit, upload) {
      if (!gl) return;
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [k, v] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
      upload(gl);
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
    },
    draw() { gl?.drawArrays(gl.TRIANGLES, 0, 3); },
    remove() { gl?.getExtension('WEBGL_lose_context')?.loseContext(); box.remove(); },
  };
}
