// Hot road, by Tony Schaffert. https://tonyschaffert.com/effects/hot-road/
// A text effect in one file. Nothing to install.
//
//   import hotRoad from './hot-road.js'
//   const fx = hotRoad(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { heat: 1, reflection: 0.55, speed: 1 };

const ROAD = `precision highp float;
uniform vec2 size; uniform float time,heat,reflection,ground,em; uniform sampler2D words;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 p=gl_FragCoord.xy;p.y=size.y-p.y;
  float below=(p.y-ground)/em,y=p.y;
  if(below>0.)y=ground-(p.y-ground)*(1.+below*.12);                 // the road mirrors the word, slightly squashed
  float near=exp(-abs(below)*(below>0.?.5:2.1));                    // the air shakes most at the ground
  float a=noise(vec2(p.x/em*2.2,p.y/em*5.-time*2.6))-.5,b=noise(vec2(p.x/em*6.,p.y/em*13.-time*5.))-.5;
  vec2 bend=vec2(a*.11+b*.045,a*.04)*em*heat*near*(below>0.?1.9:1.);
  vec4 c=texture2D(words,(vec2(p.x,y)+bend)/size);
  if(below>0.){
    float pool=smoothstep(.2,.62,noise(vec2(p.x/em*.7+time*.12,p.y/em*7.-time*.5))+.42-below*.42);
    c*=reflection*pool*exp(-below*1.1);
  }
  gl_FragColor=c;
}`;

export default function hotRoad(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, tex = null;
  const { show, chars, restore } = letters(el), style = getComputedStyle(el), before = el.style.webkitTextFillColor;
  // Room for the shimmer around the word, and a full word height of road under it.
  const view = shader(el, ROAD, (w, h) => { W = w; H = h; draw(); run?.refresh(); }, { maxDpr: 2, css: 'left:-.5em;top:-.4em;width:calc(100% + 1em);height:calc(200% + .4em);z-index:0' });
  if (view.gl) el.style.webkitTextFillColor = 'transparent';               // hides the real text, but its color can still be read
  function draw() {
    if (!view.gl) return;
    const { canvas } = view.gl, k = canvas.width / W, page = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height }), c = page.getContext('2d');
    const box = canvas.getBoundingClientRect(), from = show.getBoundingClientRect(), em = parseFloat(style.fontSize);
    c.scale(k, k); c.fillStyle = style.color; c.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    let ground = 0;
    for (const s of chars) {
      const m = c.measureText(s.textContent), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent;
      const y = from.top - box.top + s.offsetTop + (s.offsetHeight - up - down) / 2 + up;
      c.fillText(s.textContent, from.left - box.left + s.offsetLeft, y);
      ground = Math.max(ground, y);
    }
    const { gl } = view;
    if (!tex) view.texture('words', 0, () => { tex = gl.getParameter(gl.TEXTURE_BINDING_2D); });
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page);
    view.set('ground', (ground + em * 0.03) * k); view.set('em', em * k);
  }
  const run = loop(el, t => { view.set('time', t * o.speed); view.set('heat', o.heat); view.set('reflection', o.reflection); view.draw(); });
  view.size();
  document.fonts?.ready.then(() => { draw(); run.refresh(); });
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    destroy() { run.stop(); view.remove(); restore(); el.style.webkitTextFillColor = before; },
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
