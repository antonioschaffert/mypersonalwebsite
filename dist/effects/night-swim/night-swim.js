// Night swim, by Tony Schaffert. https://tonyschaffert.com/effects/night-swim/
// A background in one file. Nothing to install.
//
//   import nightSwim from './night-swim.js'
//   const fx = nightSwim(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { water: '#03101f', glow: '#2fd4ff', bright: 1, lasts: 1, grain: 1, fish: 5 };

const SEA = `precision highp float;
uniform vec2 size;uniform float time,bright,grain,px;uniform vec3 water,glow;uniform sampler2D field;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
// Plankton: one tiny dot per square, each with its own size and its own blink.
float specks(vec2 p,float fill){vec2 i=floor(p),f=fract(p)-.5;float h=hash(i);vec2 at=vec2(hash(i+7.3),hash(i+3.1))*.6-.3;
  float r=mix(.09,.3,h*h);return step(1.-fill,h)*smoothstep(r,r*.25,length(f-at))*(.55+.45*sin(time*(2.+h*5.)+h*40.));}
void main(){
  vec2 p=gl_FragCoord.xy/px,uv=gl_FragCoord.xy/size;uv.y=1.-uv.y;
  float swell=noise(p*.006+time*.08)+.5*noise(p*.014-time*.06);
  vec4 f=texture2D(field,uv+(swell-.7)*.006);float g=f.r*f.r,fresh=f.g*f.g;
  vec3 c=water*(.55+.7*swell);
  c+=glow*(g*.56+g*g*.4)*bright;
  c+=mix(glow,vec3(1.),.62)*fresh*fresh*.7*bright;
  float s=specks(p/5.,.55)+specks(p/3.1+40.,.4)*.8;
  c+=mix(glow,vec3(1.),.45)*s*grain*(smoothstep(.015,.55,g)*1.25*bright+.035);
  c+=(hash(gl_FragCoord.xy+time)-.5)*.014;
  gl_FragColor=vec4(c,1.);
}`;

export default function nightSwim(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, cell = 6, nx = 0, ny = 0, f = null, fish = [], clock = 0;
  const view = shader(el, SEA, (w, h) => { W = w; H = h; build(); view_(); run?.refresh(); });
  const view_ = () => { for (const k of ['water', 'glow', 'bright', 'grain']) view.set(k, o[k]); view.set('px', view.gl ? view.gl.canvas.width / W : 1); };
  // The water is a grid of squares that carry light, and push on each other so it curls instead of smearing.
  function build() {
    cell = Math.max(5, Math.sqrt(W * H / 24000)); nx = Math.ceil(W / cell) + 2; ny = Math.ceil(H / cell) + 2;
    const n = nx * ny, a = () => new Float32Array(n);
    f = { u: a(), v: a(), g: a(), w: a(), p: a(), d: a(), t: a(), px: new Uint8Array(n * 4) };
    fish = []; school();
  }
  const school = () => { while (fish.length < Math.round(o.fish)) { const i = fish.length; fish.push({ x: nx * (0.18 + 0.64 * (i * 0.618 % 1)), y: ny * (0.2 + 0.6 * (i * 0.382 % 1)), a: i * 2.4, turn: 0, pace: 5, next: 0.4 + i * 0.7, big: 0.75 + (i * 0.618 % 1) * 0.6, seed: i * 3.1 }); } fish.length = Math.round(o.fish); };
  // Stirs the water at x, y (in squares): adds light and a push.
  function stir(x, y, r, light, vx, vy) {
    const R = Math.ceil(r * 2.2);
    for (let j = Math.max(1, (y | 0) - R); j <= Math.min(ny - 2, (y | 0) + R); j++) for (let i = Math.max(1, (x | 0) - R); i <= Math.min(nx - 2, (x | 0) + R); i++) {
      const k = Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (r * r)), q = j * nx + i; if (k < 0.02) continue;
      f.g[q] = Math.min(1.25, f.g[q] + light * k); f.w[q] = Math.min(1, f.w[q] + light * k * 0.8);
      f.u[q] += (vx - f.u[q]) * k * 0.6; f.v[q] += (vy - f.v[q]) * k * 0.6;
    }
  }
  // Every square asks: where did my water come from? Then takes what was there.
  function carry(name, dt, keep) {
    const from = f[name], to = f.t, { u, v } = f;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const q = j * nx + i, x = Math.max(0.5, Math.min(nx - 1.5, i - u[q] * dt)), y = Math.max(0.5, Math.min(ny - 1.5, j - v[q] * dt)), a = x | 0, b = y | 0, s = x - a, t = y - b, z = b * nx + a;
      to[q] = ((from[z] * (1 - s) + from[z + 1] * s) * (1 - t) + (from[z + nx] * (1 - s) + from[z + nx + 1] * s) * t) * keep;
    }
    f[name] = to; f.t = from;
  }
  // The grid blurs small whirls away, so this gives them back a little spin.
  function curl(dt) {
    const { u, v, d } = f;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = j * nx + i; d[q] = (v[q + 1] - v[q - 1] - u[q + nx] + u[q - nx]) / 2; }
    for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) {
      const q = j * nx + i, gx = Math.abs(d[q + 1]) - Math.abs(d[q - 1]), gy = Math.abs(d[q + nx]) - Math.abs(d[q - nx]), k = 9 * dt * d[q] / (Math.hypot(gx, gy) + 0.01);
      u[q] += gy * k; v[q] -= gx * k;
    }
  }
  function settle() {
    const { u, v, p, d } = f;
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = j * nx + i; d[q] = (u[q + 1] - u[q - 1] + v[q + nx] - v[q - nx]) / 2; p[q] *= 0.8; }
    for (let k = 0; k < 10; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = j * nx + i; p[q] = (p[q - 1] + p[q + 1] + p[q - nx] + p[q + nx] - d[q]) / 4; }
    for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = j * nx + i; u[q] -= (p[q + 1] - p[q - 1]) / 2; v[q] -= (p[q + nx] - p[q - nx]) / 2; }
  }
  function swim(dt) {
    for (const z of fish) {
      if (clock > z.next) { z.pace = 34 + 22 * z.big; z.turn = (Math.random() - 0.5) * 5; z.next = clock + 1.6 + Math.random() * 3.6; }
      z.pace += (6 - z.pace) * dt * 1.5; z.turn += ((Math.sin(clock * 0.7 + z.seed) * 0.9) - z.turn) * dt * 1.8;
      const ex = z.x < nx * 0.1 ? 1 : z.x > nx * 0.9 ? -1 : 0, ey = z.y < ny * 0.14 ? 1 : z.y > ny * 0.86 ? -1 : 0;
      if (ex || ey) { const want = Math.atan2(ey || Math.sin(z.a) * 0.4, ex || Math.cos(z.a) * 0.4), off = Math.atan2(Math.sin(want - z.a), Math.cos(want - z.a)); z.turn += off * dt * 22; }
      z.a += z.turn * dt; const cx = Math.cos(z.a), cy = Math.sin(z.a), way = z.pace * dt, steps = Math.max(1, Math.ceil(way / 1.2));
      for (let k = 0; k < steps; k++) {
        z.x += cx * way / steps; z.y += cy * way / steps;
        const tail = Math.sin(clock * (8 + z.pace * 0.35) + k * 0.5) * 1.1 * z.big, fast = Math.min(1, z.pace / 30);
        stir(z.x, z.y, 0.95 * z.big, (0.07 + 0.3 * fast) / Math.sqrt(steps), cx * z.pace * 0.55, cy * z.pace * 0.55);
        stir(z.x - cx * 3.4 * z.big - cy * tail, z.y - cy * 3.4 * z.big + cx * tail, 0.8 * z.big, (0.04 + 0.2 * fast) / Math.sqrt(steps), -cy * tail * 9, cx * tail * 9);
      }
    }
  }
  function step(dt) {
    swim(dt); carry('u', dt, 1 - dt * 0.55); carry('v', dt, 1 - dt * 0.55); curl(dt); settle();
    carry('g', dt, Math.exp(-dt * 0.42 / Math.max(0.1, o.lasts))); carry('w', dt, Math.exp(-dt * 3.4));
  }
  function show() {
    const { g, w, px } = f, { gl } = view; if (!gl) return;
    for (let q = 0; q < g.length; q++) { px[q * 4] = Math.sqrt(Math.min(1, g[q])) * 255; px[q * 4 + 1] = Math.sqrt(Math.min(1, w[q])) * 255; px[q * 4 + 3] = 255; }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, nx, ny, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    view.set('time', clock); view.draw();
  }
  view.texture('field', 0, () => {});

  const run = loop(el, (t, dt) => {
    if (!f) return;
    clock = t;
    if (!dt && !f.posed) { f.posed = true; for (clock = 0; clock < 3.2; clock += 1 / 40) { const a = clock * 2.1, r = 0.12 + clock * 0.05; if (clock > 1.2) stir(nx / 2 + Math.cos(a) * r * nx, ny / 2 + Math.sin(a) * r * ny * 1.4, 2, 0.3, -Math.sin(a) * 26, Math.cos(a) * 26); step(1 / 40); } }
    if (dt) step(dt);
    show();
  });
  let last = null;
  const at = e => { const b = el.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W / cell + 0.5, (e.clientY - b.top) / b.height * H / cell + 0.5]; };
  const move = e => {
    const [x, y] = at(e), now = performance.now();
    if (last && now - last.t < 120) {
      const dx = x - last.x, dy = y - last.y, far = Math.hypot(dx, dy), n = Math.min(60, Math.ceil(far / 1.4)), gap = Math.max(8, now - last.t) / 1000, k = Math.min(1, 70 / (far / gap || 1)) / gap * 0.8;
      for (let i = 1; i <= n; i++) stir(last.x + dx * i / n, last.y + dy * i / n, 2, Math.min(0.6, 0.18 + far * 0.04), dx * k, dy * k);
      for (const z of fish) if (Math.hypot(z.x - x, z.y - y) < 11 && z.pace < 20) { z.a = Math.atan2(z.y - y, z.x - x); z.pace = 48; z.turn = 0; z.next = clock + 2; }      // they do not like company
    }
    last = { x, y, t: now };
  };
  const splash = e => { const [x, y] = at(e); for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; stir(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 1.6, 0.3, Math.cos(a) * 46, Math.sin(a) * 46); } last = null; };
  el.addEventListener('pointermove', move); el.addEventListener('pointerdown', splash);
  view.size();
  return {
    set(more) { o = { ...o, ...more }; school(); view_(); run.refresh(); },
    destroy() { run.stop(); el.removeEventListener('pointermove', move); el.removeEventListener('pointerdown', splash); view.remove(); },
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
