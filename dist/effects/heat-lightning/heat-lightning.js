// Heat lightning, by Tony Schaffert. https://tonyschaffert.com/effects/heat-lightning/
// A background in one file. Nothing to install.
//
//   import heatLightning from './heat-lightning.js'
//   const fx = heatLightning(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { sky: '#0c0a1e', cloud: '#4a3f7a', flash: '#ffd9b0', cover: 0.7, speed: 1, every: 2.6 };

const SKY = `precision highp float;
uniform vec2 size; uniform float time, cover; uniform vec3 sky, cloud, flash, a, b;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,k=.5;for(int i=0;i<5;i++){v+=k*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;k*=.5;}return v;}
float glow(vec2 p,vec3 s){vec2 d=(p-s.xy)*vec2(.8,1.15);return s.z*(exp(-dot(d,d)*9.)+.35*exp(-dot(d,d)*1.6));}
void main(){
  vec2 p=gl_FragCoord.xy/size.y,q=p*vec2(1.5,2.3)+vec2(time*.05,0.);
  float roll=fbm(q+1.1*fbm(q*1.3-time*.03));
  float thick=smoothstep(.62-cover*.5,.94-cover*.5,roll);
  float puff=fbm(q*2.6+roll*2.4+time*.02);
  vec3 c=mix(sky,cloud,thick*(.3+1.25*puff));
  c*=.72+.45*p.y;
  // The light sits inside the cloud: thin parts pass it, thick parts glow at their folds.
  float light=glow(p,a)+glow(p,b);
  c+=flash*light*(.1+thick*pow(puff,1.6)*2.6+(1.-thick)*.3);
  c+=(hash(gl_FragCoord.xy+time)-.5)*.018;
  gl_FragColor=vec4(c,1.);
}`;

export default function heatLightning(el, options) {
  let o = { ...defaults, ...options }, ratio = 1, next = 0.6, now = 0;
  const strikes = [];
  const view = shader(el, SKY, (w, h) => { ratio = w / h; apply(); run?.refresh(); });
  const apply = () => { for (const k of ['sky', 'cloud', 'flash', 'cover']) view.set(k, o[k]); };
  // One strike is a few quick pulses, never a single blink.
  function strike(x = 0.1 + Math.random() * 0.8, y = 0.45 + Math.random() * 0.4) {
    const pulses = Array.from({ length: 2 + Math.random() * 3 | 0 }, (_, i) => [now + i * (0.06 + Math.random() * 0.12), 0.45 + Math.random() * 0.75]);
    strikes.unshift({ x: x * ratio, y, pulses });
    strikes.length = Math.min(strikes.length, 2);
  }
  const power = s => s ? s.pulses.reduce((sum, [at, amp]) => now < at ? sum : sum + amp * Math.exp(-(now - at) * 6.5), 0) : 0;
  const run = loop(el, (t, dt) => {
    now = t;
    if (!dt && !strikes.length) strike(0.68, 0.62);
    if (dt && t > next) { strike(); next = t + o.every * (0.4 + Math.random() * 1.2); }
    ['a', 'b'].forEach((k, i) => { const s = strikes[i]; view.set(k, s ? [s.x, s.y, dt ? power(s) : 0.8] : [0, 0, 0]); });
    view.set('time', t * o.speed);
    view.draw();
  });
  const tap = e => { const b = el.getBoundingClientRect(); strike((e.clientX - b.left) / b.width, 1 - (e.clientY - b.top) / b.height); };
  el.addEventListener('pointerdown', tap);
  view.size();
  return {
    set(more) { o = { ...o, ...more }; apply(); run.refresh(); },
    destroy() { run.stop(); el.removeEventListener('pointerdown', tap); view.remove(); },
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
