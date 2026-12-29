// Pool float, by Tony Schaffert. https://tonyschaffert.com/effects/pool-float/
// A text effect in one file. Nothing to install.
//
//   import poolFloat from './pool-float.js'
//   const fx = poolFloat(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { color: '#ff3f86', stripe: '#ffffff', water: '#0a7f9c', puff: 1, shine: 1, drift: 1, stripes: true, hands: true, every: 0 };

const PLACE = 'attribute vec2 p;uniform vec2 size,at,half_;uniform float turn,grow;varying vec2 uv;void main(){uv=p*.5+.5;vec2 q=p*half_*grow;float c=cos(turn),s=sin(turn);q=at+vec2(q.x*c-q.y*s,q.x*s+q.y*c);gl_Position=vec4(q.x/size.x*2.-1.,1.-q.y/size.y*2.,0.,1.);}';
const VINYL = `precision highp float;
uniform sampler2D map,skin;uniform vec3 color,stripe,water;uniform vec2 half_;uniform float turn,puff,shine,time,shade,em,seed,bands;varying vec2 uv;
vec3 warm(vec3 c){return c*c*(3.-2.*c);}
void main(){
  vec4 m=texture2D(map,uv);
  if(shade>.5){                                                              // the shadow on the bottom of the pool, bent by the water
    vec2 w=uv+vec2(sin(uv.y*9.+time*1.7+seed),cos(uv.x*8.+time*1.3+seed))*.014;
    float s=smoothstep(.03,.5,texture2D(map,w).b);gl_FragColor=vec4(water*.45,1.)*s*.42;return;
  }
  vec4 k=texture2D(skin,uv);if(k.a<.004)discard;
  vec2 n=m.xy*2.-1.,p=(uv*2.-1.)*half_/em;n=n/sqrt(max(.03,1.-dot(n,n)));
  // Not enough air yet: it creases.
  float slack=clamp(1.-puff,0.,1.);n=n*puff+slack*vec2(sin(p.y*31.+sin(p.x*17.+seed)*2.),sin(p.x*27.+sin(p.y*23.)*2.))*.34;
  float c=cos(turn),s=sin(turn);n=vec2(n.x*c-n.y*s,n.x*s+n.y*c);
  vec3 N=normalize(vec3(n,1.)),R=vec3(2.*N.z*N.xy,2.*N.z*N.z-1.);
  float edge=1.-N.z,line=fract((p.x*.86+p.y*.5)*2.3+m.b*.12);
  float band=bands*smoothstep(.0,.03,line)*(1.-smoothstep(.46,.49,line));
  vec3 base=mix(color,stripe,band);
  float light=dot(N,normalize(vec3(-.42,-.72,.62)));
  vec3 q=base*(.5+.62*clamp(light*.6+.4,0.,1.))+base*base*edge*.5;           // vinyl lets some light through at its edges
  q=mix(q,q*mix(vec3(1.),color,.45),band*edge);
  float up=clamp(-R.y,0.,1.),low=clamp(R.y,0.,1.);
  float net=pow(abs(sin(p.x*7.+R.x*3.+sin(time*1.1+p.y*5.)*1.2)*sin(p.y*6.-time*.8+R.y*4.)),3.);
  q+=water*low*(.34+.9*net)*(.25+edge);                                      // light off the water, from below
  q=mix(q,vec3(.88,.97,1.),pow(edge,2.2)*up*.55*shine);
  float window=smoothstep(.13,.1,abs(R.x+.44))*smoothstep(.17,.13,abs(R.y+.6));
  float strip=smoothstep(.1,.02,abs(R.y+.36+R.x*.1))*smoothstep(.62,.2,abs(R.x-.18));
  q+=(window*.95+strip*.34+pow(max(0.,dot(R,normalize(vec3(-.42,-.62,.66)))),60.)*.3)*shine*(1.-slack*.7);
  q=mix(base*.62+water*.08,q,smoothstep(.1,.9,k.r));                         // the flat welded seam around the outside
  gl_FragColor=vec4(clamp(q,0.,1.),1.)*k.a;
}`;

export default function poolFloat(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, em = 16, still = false, clock = 0, next = 0, held = null;
  const { show, chars, restore } = letters(el), style = getComputedStyle(el), before = el.style.webkitTextFillColor, at = {};
  const toys = chars.map((s, i) => ({ s, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, air: 0, va2: 0, dent: 0, vd: 0, seed: i * 1.7, starts: 0.15 + i * Math.min(0.14, 1.2 / chars.length) }));
  const box = fill(el, (w, h) => { W = w; H = h; bake(); run?.refresh(); }, { css: 'left:-1em;top:-1em;width:calc(100% + 2em);height:calc(100% + 2em);z-index:0' });
  const gl = box.canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (gl) {
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, PLACE], [gl.FRAGMENT_SHADER, VINYL]]) { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); gl.attachShader(program, s); }
    gl.linkProgram(program); gl.useProgram(program);
    for (const name of ['size', 'at', 'half_', 'turn', 'grow', 'map', 'skin', 'color', 'stripe', 'water', 'puff', 'shine', 'time', 'shade', 'em', 'seed', 'bands']) at[name] = gl.getUniformLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(at.map, 0); gl.uniform1i(at.skin, 1);
    el.style.webkitTextFillColor = 'transparent';                            // hides the real text, but it stays on the page
  }
  function picture(old, image, w, h) {
    const t = old || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
    if (w) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, image); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    return t;
  }

  // Blows up one letter: the skin is held down along the outline and pushed up everywhere else, like a real one.
  function inflate(mask, w, h) {
    const inside = new Float32Array(w * h), u = new Float32Array(w * h), out = new Uint8Array(w * h * 4);
    for (let q = 0; q < w * h; q++) inside[q] = mask[q * 4 + 3] / 255;
    for (let turn = 0; turn < 150; turn++) for (let color = 0; color < 2; color++) for (let j = 1; j < h - 1; j++) for (let i = 1 + ((j + color) & 1); i < w - 1; i += 2) {
      const q = j * w + i, a = inside[q]; if (a < 0.02) continue;
      u[q] += 1.72 * ((u[q - 1] + u[q + 1] + u[q - w] + u[q + w] + a) / (4 + (1 - a) * 30) - u[q]);
    }
    const z = u.map(v => Math.sqrt(Math.max(0, v) * 2)), tall = w && h * 0.16;
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const q = j * w + i, dx = (z[q + 1] - z[q - 1]) / 2, dy = (z[q + w] - z[q - w]) / 2, k = 1 / Math.hypot(dx, dy, 1);
      out[q * 4] = 127.5 - dx * k * 127.5; out[q * 4 + 1] = 127.5 - dy * k * 127.5; out[q * 4 + 2] = Math.min(255, z[q] / tall * 255); out[q * 4 + 3] = 255;
    }
    for (let q = 0; q < w * h; q++) if (!out[q * 4 + 3]) { out[q * 4] = out[q * 4 + 1] = 127; out[q * 4 + 3] = 255; }
    return out;
  }
  let baked = '';
  function bake() {
    if (!gl) return;
    const { canvas } = box, k = canvas.width / W, a = canvas.getBoundingClientRect(), b = show.getBoundingClientRect(), zoom = a.width / W || 1, ox = (b.left - a.left) / zoom, oy = (b.top - a.top) / zoom;
    em = parseFloat(style.fontSize); gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(at.size, W, H);
    const font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, key = font + k, again = key !== baked; baked = key;
    for (const t of toys) {
      const { s } = t, pad = em * 0.14, w = s.offsetWidth + pad * 2, h = s.offsetHeight + pad * 2;
      t.hx = ox + s.offsetLeft + s.offsetWidth / 2; t.hy = oy + s.offsetTop + s.offsetHeight / 2; t.w = w; t.h = h; t.r = s.offsetWidth / 2;
      if (!again) continue;
      const draw = (fine, fat, page = document.createElement('canvas')) => {
        page.width = Math.max(8, Math.round(w * fine)); page.height = Math.max(8, Math.round(h * fine));
        const c = page.getContext('2d', { willReadFrequently: true }); c.scale(page.width / w, page.height / h); c.font = font; c.lineJoin = c.lineCap = 'round';
        const m = c.measureText(s.textContent), up = m.fontBoundingBoxAscent, y = pad + (s.offsetHeight - up - m.fontBoundingBoxDescent) / 2 + up;
        for (const [extra, ink] of fat) { c.strokeStyle = c.fillStyle = ink; c.lineWidth = em * extra; c.strokeText(s.textContent, pad, y); c.fillText(s.textContent, pad, y); }
        return [page, c];
      };
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); t.skin = picture(t.skin, draw(Math.min(k, 900 / Math.max(w, h)), [[0.1, '#000'], [0.065, '#f00']])[0]);
      const [page, c] = draw(Math.min(k, 86 / em), [[0.065, '#fff']]), data = c.getImageData(0, 0, page.width, page.height).data;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); t.map = picture(t.map, inflate(data, page.width, page.height), page.width, page.height);
    }
  }

  function step(dt) {
    for (const t of toys) {
      const mine = held?.t === t, sway = o.drift * em * 0.5;
      // The water: always moving a little, and slow to give anything back.
      t.vx += (-5 * t.x - 1.5 * t.vx + Math.sin(clock * 0.8 + t.seed * 0.6) * sway) * dt; t.vy += (-7 * t.y - 1.5 * t.vy + Math.sin(clock * 1.25 + t.seed) * sway * 1.5) * dt;
      t.va += (-7 * t.a - 1.3 * t.va + Math.cos(clock * 0.9 + t.seed * 1.3) * 0.5 * o.drift) * dt;
      if (mine) { t.vx += ((held.x - t.x) * 90 - t.vx * 14) * dt; t.vy += ((held.y - t.y) * 90 - t.vy * 14) * dt; t.va += (-t.vx * held.grip[1] + t.vy * held.grip[0]) / (em * em) * 3 * dt; }
      t.vd += (-260 * (t.dent - (mine ? 0.16 : 0)) - 9 * t.vd) * dt; t.dent += t.vd * dt;
      // Air goes in one breath at a time.
      const breath = Math.max(0, (clock - t.starts) / 0.34), full = breath <= 0 ? 0 : breath >= 3 ? 1 : (Math.floor(breath) + Math.min(1, (breath % 1) * 2.4)) / 3;
      t.va2 += (230 * (full - t.air) - 15 * t.va2) * dt; t.air += t.va2 * dt;
    }
    for (let i = 0; i < toys.length; i++) for (let j = i + 1; j < toys.length; j++) {        // they bump
      const a = toys[i], b = toys[j], dx = b.hx + b.x - a.hx - a.x, dy = b.hy + b.y - a.hy - a.y, far = Math.hypot(dx, dy) || 1, flat = Math.abs(dx) / far;
      const room = Math.min(((a.r + b.r) * flat + em * 0.8 * (1 - flat)) * 0.96, Math.hypot(b.hx - a.hx, b.hy - a.hy) * 0.97), over = room - far;
      if (over <= 0) continue;
      const f = over * 120 * dt, nx = dx / far, ny = dy / far; a.vx -= nx * f; a.vy -= ny * f; b.vx += nx * f; b.vy += ny * f;
      a.va -= ny * f / em * 0.6; b.va -= ny * f / em * 0.6; if (over > em * 0.03) { a.vd += over / em * 4 * dt * 60 * 0.2; b.vd += over / em * 4 * dt * 60 * 0.2; }
    }
    for (const t of toys) { t.x += t.vx * dt; t.y += t.vy * dt; t.a += Math.max(-4, Math.min(4, t.va)) * dt; }
  }
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  function draw() {
    if (!gl || !toys[0]?.map) return;
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform3f(at.color, ...rgb(o.color)); gl.uniform3f(at.stripe, ...rgb(o.stripe)); gl.uniform3f(at.water, ...rgb(o.water)); gl.uniform1f(at.shine, o.shine); gl.uniform1f(at.time, clock); gl.uniform1f(at.em, em); gl.uniform1f(at.bands, o.stripes ? 1 : 0);
    const order = [...toys].sort((a, b) => (held?.t === a) - (held?.t === b));
    for (const shade of [1, 0]) for (const t of order) {
      const air = Math.max(0, t.air), lift = shade * em * (0.05 + 0.13 * air);
      if (t.air < 0.01) continue;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t.map); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, t.skin);
      gl.uniform1f(at.shade, shade); gl.uniform2f(at.at, t.hx + t.x + lift * 0.7, t.hy + t.y + lift * 1.3); gl.uniform2f(at.half_, t.w / 2 * (1 + t.dent * 0.3), t.h / 2 * (1 - t.dent * 0.5));
      gl.uniform1f(at.turn, t.a); gl.uniform1f(at.grow, 0.62 + 0.38 * air); gl.uniform1f(at.puff, Math.max(0.02, air * (1 - t.dent)) * o.puff); gl.uniform1f(at.seed, t.seed);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  // Someone jumps in: a wave runs through the letters.
  const splash = (from = Math.random() * toys.length | 0) => toys.forEach((t, i) => { const d = i - from, k = Math.exp(-Math.abs(d) * 0.35); t.vx += (Math.sign(d) || Math.random() - 0.5) * em * 1.3 * k; t.vy += (d ? -0.8 : 2.2) * em * k; t.va += (Math.random() - 0.5) * 3 * k; t.vd += 2.2 * k; });
  const run = loop(el, (t, dt) => {
    clock = t; still = !dt;
    if (still) { toys.forEach((q, i) => { q.x = 0; q.y = Math.sin(i * 1.9) * em * 0.03; q.a = Math.sin(i * 2.3) * 0.05; q.air = 1; q.dent = 0; }); return draw(); }
    if (!next) next = o.every ? 2.2 + o.every * 0.3 : Infinity;
    if (t > next) { splash(); next = t + o.every; }
    const count = Math.max(1, Math.round(dt * 240));
    for (let k = 0; k < count; k++) step(dt / count);
    draw();
  }, 6);

  const local = (x, y) => { const b = box.canvas.getBoundingClientRect(), k = b.width / W || 1; return [(x - b.left) / k, (y - b.top) / k]; };
  const under = (x, y) => toys.find(t => Math.abs(x - t.hx - t.x) < t.r + em * 0.04 && Math.abs(y - t.hy - t.y) < em * 0.48);
  const hands = grab(el, {
    find(x, y, now) {
      if (still || !gl || !o.hands) return null;
      const p = local(x, y), t = under(...p);
      if (t && now) { held = { t, from: p, x: t.x, y: t.y, start: [t.x, t.y], grip: [p[0] - t.hx - t.x, p[1] - t.hy - t.y] }; t.vd += 2; }
      return t;
    },
    hold(x, y) { if (!held) return; const p = local(x, y); held.x = held.start[0] + p[0] - held.from[0]; held.y = held.start[1] + p[1] - held.from[1]; },
    drop() { held = null; },
    pass(x, y, dx, dy) {                                                     // your hand moves the water, and the water moves them
      if (still) return;
      const [px, py] = local(x, y), cap = v => Math.max(-50, Math.min(50, v));
      for (const t of toys) { const d = Math.hypot(t.hx + t.x - px, t.hy + t.y - py) / em; if (d < 0.75) { const f = (1 - d / 0.75) * 3.2; t.vx += cap(dx) * f; t.vy += cap(dy) * f; t.va += (cap(dx) * (t.hy + t.y - py) - cap(dy) * (t.hx + t.x - px)) / (em * em) * -f * 1.4; } }
    },
  });
  box.size();
  document.fonts?.ready.then(() => { baked = ''; bake(); run.refresh(); });
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    replay() { held = null; next = 0; toys.forEach(t => { t.air = t.va2 = 0; }); run.restart(); },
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
