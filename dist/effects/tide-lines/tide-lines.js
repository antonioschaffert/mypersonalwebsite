// Tide lines, by Tony Schaffert. https://tonyschaffert.com/effects/tide-lines/
// A background in one file. Nothing to install.
//
//   import tideLines from './tide-lines.js'
//   const fx = tideLines(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { deep: '#06222b', shallow: '#0d4a52', line: '#7fe3d4', crest: '#ffd9a0', lines: 14, weight: 1.2, speed: 1, lift: 0.5 };

const TIDE = `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 size,mouse; uniform float time,lines,weight,lift,scale; uniform vec3 deep,shallow,line,crest;
vec2 grad(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));float a=6.2831*fract(sin(p.x+p.y*.37)*43758.5453)+time*.22;return vec2(cos(a),sin(a));}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(dot(grad(i),f),dot(grad(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(grad(i+vec2(0,1)),f-vec2(0,1)),dot(grad(i+vec2(1,1)),f-vec2(1,1)),u.x),u.y);}
void main(){
  vec2 p=gl_FragCoord.xy/size.y,m=mouse/size.y;
  float h=.5+.62*noise(p*1.7+vec2(time*.05,time*.02))+.2*noise(p*3.6-time*.04);
  h+=lift*.55*exp(-dot(p-m,p-m)*14.);
  float v=h*lines,w=fwidth(v),d=abs(fract(v)-.5);
  float fifth=step(mod(floor(v),5.),.5);
  float stroke=1.-smoothstep(0.,1.,(d-w*weight*scale*(.5+fifth*.5))/w);
  vec3 c=mix(deep,shallow,smoothstep(.1,1.,h));
  c=mix(c,mix(line,crest,fifth),stroke*(.35+.65*smoothstep(.15,.9,h)+fifth*.2));
  gl_FragColor=vec4(c,1.);
}`;

export default function tideLines(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1;
  const at = { x: 0.7, y: 0.5, tx: 0.7, ty: 0.5, on: 0, seen: false };
  const view = shader(el, TIDE, (w, h) => { W = w; H = h; apply(); run?.refresh(); }, { maxDpr: 2 });
  const apply = () => { for (const k of ['deep', 'shallow', 'line', 'crest', 'lines', 'weight']) view.set(k, o[k]); view.set('scale', Math.min(devicePixelRatio || 1, 2) / 1.4); };
  const run = loop(el, (t, dt) => {
    // Until a pointer shows up, the swell wanders on its own.
    if (!at.seen) { at.tx = 0.5 + Math.sin(t * 0.21) * 0.34; at.ty = 0.5 + Math.cos(t * 0.29) * 0.26; }
    const k = dt ? Math.min(1, dt * 4) : 1;
    at.x += (at.tx - at.x) * k; at.y += (at.ty - at.y) * k;
    const dpr = view.gl ? view.gl.canvas.width / W : 1;
    view.set('mouse', [at.x * W * dpr, (1 - at.y) * H * dpr]);
    view.set('lift', o.lift); view.set('time', t * o.speed);
    view.draw();
  });
  const move = e => { const b = el.getBoundingClientRect(); at.seen = true; at.tx = (e.clientX - b.left) / b.width; at.ty = (e.clientY - b.top) / b.height; };
  const leave = () => { at.seen = false; };
  el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
  view.size();
  return {
    set(more) { o = { ...o, ...more }; apply(); run.refresh(); },
    destroy() { run.stop(); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); view.remove(); },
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
