// Gas worlds, by Tony Schaffert. https://tonyschaffert.com/effects/gas-worlds/
// A background in one file. Nothing to install.
//
//   import gasWorlds from './gas-worlds.js'
//   const fx = gasWorlds(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { worlds: 9, pace: 1, tilt: 0.42, distance: 1, turn: 0, cool: '#5fb8ff', warm: '#ff9d6b', deep: '#a06bff' };

const SKY = `precision highp float;
uniform float time;uniform vec3 cool,warm,deep;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hash3(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash3(i),hash3(i+vec3(1,0,0)),f.x),mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise(p)*.52+noise(p*2.1+4.)*.27+noise(p*4.3+9.)*.14+noise(p*8.6+2.)*.07;}
float soft(vec3 p){return noise(p)*.62+noise(p*2.3+4.)*.3+.04;}
`;
// Deep space: a river of colored gas with dark lanes through it. It is soft, so it is painted small and stretched.
const GAS = SKY + `varying vec2 u;uniform vec2 lens;uniform mat4 back;void main(){vec3 d=normalize((back*vec4(u*lens,-1.,0.)).xyz);
  float a=soft(d*2.3+vec3(0.,time*.006,2.)),b=fbm(d*3.9+a*2.2),river=exp(-pow(dot(d,normalize(vec3(.42,.86,-.28)))*2.1+(a-.5)*.9,2.));
  vec3 rose=mix(deep,warm,.42)*vec3(1.15,.62,1.1),c=vec3(.004,.005,.02)+(deep*deep*2.1*pow(b,3.6)+cool*cool*1.9*pow(a,3.9)+rose*rose*2.3*pow(a*b*1.8,3.8))*(.3+.85*river);c*=mix(1.,smoothstep(.62,.36,soft(d*5.2+7.)),.55*river);
  gl_FragColor=vec4(sqrt(c*1.05/(1.+c*.75)),river);}`;
// The same sky at full size, with two sizes of stars on top
const SPACE = SKY + `varying vec2 u;uniform vec2 lens;uniform mat4 back;uniform sampler2D gas;
vec3 stars(vec3 d,float n,float rare,float size){vec3 g=d*n,i=floor(g);float h=hash3(i);if(h<rare)return vec3(0.);return pow(smoothstep(size,0.,length(fract(g)-.5)),2.)*mix(vec3(.7,.84,1.),vec3(1.,.86,.74),fract(h*133.))*(.3+fract(h*57.))*(.75+.25*sin(time*(1.+3.*fract(h*91.))+h*80.));}
void main(){vec3 d=normalize((back*vec4(u*lens,-1.,0.)).xyz);vec4 g=texture2D(gas,u*.5+.5);
  gl_FragColor=vec4(g.rgb*g.rgb+stars(d,70.,.955,.4)*(.6+.6*g.a)+stars(d,150.,.93,.46)*(.12+.5*g.a)+(hash(gl_FragCoord.xy+fract(time))-.5)*.012,1.);}`;
const BALL = `precision highp float;attribute vec3 a;uniform mat4 cam;uniform vec4 orb;uniform float squash;varying vec3 nor,at;void main(){vec3 q=a*vec3(1.-squash*.5,1.+squash,1.-squash*.5);nor=normalize(a/vec3(1.-squash*.5,1.+squash,1.-squash*.5));at=orb.xyz+q*orb.w;gl_Position=cam*vec4(at,1.);}`;
// A world of gas: bands that drift and curl, a lit side, and a thin glowing edge of air
const WORLD = SKY + `varying vec3 nor,at;uniform vec3 eye;uniform vec4 tint;uniform float kind;void main(){
  vec3 n=normalize(nor),v=normalize(at-eye);float edge=1.-max(0.,dot(-v,n)),lean=.25*sin(kind*2.3),s=time*(.07+.05*fract(kind*.37));vec3 m=vec3(n.x*cos(lean)-n.y*sin(lean),n.x*sin(lean)+n.y*cos(lean),n.z),q=vec3(m.x*cos(s)-m.z*sin(s),m.y,m.x*sin(s)+m.z*cos(s));
  if(kind<.5){float h=fbm(q*4.+time*.12),g=fbm(q*9.-time*.1+h);vec3 c=mix(mix(warm,vec3(1.,.5,.16),.5)*.95,vec3(1.,.9,.66),smoothstep(.3,.68,h*.62+g*.42));gl_FragColor=vec4(mix(c,vec3(1.,.93,.74)*1.12,pow(1.-edge,2.2)*.62)+warm*.3*pow(edge,2.),1.);return;}
  float a=fbm(q*vec3(1.1,2.6,1.1)+kind*7.),b=fbm(q*vec3(1.6,6.,1.6)+vec3(a*2.8,a*1.3,time*.012)+kind),fine=noise(q*vec3(5.,26.,5.)+a*7.);
  vec3 land=mix(tint.rgb*.3,tint.rgb,smoothstep(.2,.6,b));land=mix(land,mix(tint.gbr,vec3(1.),.35),smoothstep(.42,.8,a)*.65);land=mix(land,vec3(1.),pow(smoothstep(.5,.9,b),2.)*.4);land*=.86+.28*fine;
  float sun=dot(n,normalize(-at)),day=smoothstep(-.22,.8,sun);
  gl_FragColor=vec4(land*(.23+.85*day)+mix(tint.rgb,vec3(1.),.3)*pow(edge,2.4)*(.55+.6*day)+tint.rgb*.22*pow(smoothstep(.6,.3,b),2.)*(1.-day),1.);}`;
const HAZE = `precision highp float;attribute vec2 a;uniform mat4 cam;uniform vec4 orb;uniform float wide;uniform vec2 lens;varying vec2 u;void main(){u=a;vec4 c=cam*vec4(orb.xyz,1.);c.xy+=a*orb.w*wide/lens;gl_Position=c;}`;
const AURA = `precision highp float;uniform vec4 tint;uniform float lit;varying vec2 u;void main(){float d=length(u);gl_FragColor=vec4(tint.rgb*lit*pow(max(0.,1.-d),3.2),0.);}`;
const PATH = `precision highp float;attribute vec2 a;uniform mat4 cam;uniform vec3 orbit;uniform float now;varying float k;void main(){float th=a.x*6.2831853;k=pow(fract((th-now)/6.2831853),5.);gl_Position=cam*vec4(cos(th)*orbit.x,sin(th+orbit.y)*orbit.z*orbit.x,sin(th)*orbit.x,1.);}`;
const LINE = `precision mediump float;uniform vec4 tint;uniform float lit;varying float k;void main(){gl_FragColor=vec4(tint.rgb*lit*(.08+.8*k),0.);}`;
const DISC = `precision highp float;attribute vec2 a;uniform mat4 cam;uniform vec4 orb;varying vec2 u;varying vec3 at;void main(){u=a;at=orb.xyz+(a.x*vec3(.93,.34,.1)+a.y*vec3(-.12,.0,.99))*orb.w*2.35;gl_Position=cam*vec4(at,1.);}`;
const RINGS = `precision highp float;uniform vec4 tint,orb;varying vec2 u;varying vec3 at;float h(float n){return fract(sin(n*12.9898)*43758.5453);}void main(){float r=length(u),n=r*46.,b=mix(h(floor(n)),h(floor(n)+1.),smoothstep(0.,1.,fract(n)));float on=smoothstep(.55,.58,r)*smoothstep(1.,.97,r)*(1.-.85*smoothstep(.012,.0,abs(r-.82)));
  vec3 s=normalize(-at),c=at-orb.xyz;float t=dot(c,s),dark=smoothstep(.0,-.25*orb.w,t)*smoothstep(1.08*orb.w,.8*orb.w,length(c-s*t));float al=on*(.25+.6*b);gl_FragColor=vec4(mix(tint.rgb,vec3(1.),.45)*(.45+.6*b)*(1.-.72*dark),1.)*al;}`;
const DUST = `precision highp float;attribute vec4 a;uniform mat4 cam;uniform float time,px;uniform vec3 cool,warm;varying vec4 col;void main(){
  float R=1.92+.42*a.y+.3*a.y*a.y,th=a.x*6.2831853+time*.07/(.6+a.y);vec3 p=vec3(cos(th)*R,(a.z-.5)*.13+.07*sin(th*2.),sin(th)*R);gl_Position=cam*vec4(p,1.);float raw=(.006+.017*pow(a.w,6.))*px/gl_Position.w,big=clamp(raw,1.6,26.);gl_PointSize=big;
  col=vec4(mix(mix(cool,vec3(1.),.6),mix(warm,vec3(1.),.4),step(.55,a.y)),min(1.,raw*raw/2.56+.15)*(.55+.45*sin(time*(1.+3.*a.w)+a.w*90.)));}`;
const DOT = `precision mediump float;varying vec4 col;void main(){float k=smoothstep(1.,0.,length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(mix(col.rgb,vec3(1.),k*k*.5)*col.a*k*k,0.);}`;

export default function gasWorlds(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, eye = [0, 0], want = [0, 0], clock = 0, waves = [], run;
  const kit = glkit(el, (w, h) => { W = w; H = h; run?.refresh(); }, { antialias: true, maxDpr: 1.5 }), { gl } = kit, TAU = Math.PI * 2;
  const mix = (a, b, t) => a + (b - a) * t, rnd = n => { const v = Math.sin(n * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const rgb = v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255), blend = (a, b, t) => rgb(a).map((v, i) => mix(v, rgb(b)[i], t));
  function globe(M, K) {
    const a = [], index = []; for (let i = 0; i <= M; i++) for (let j = 0; j <= K; j++) a.push(Math.cos(i / M * TAU) * Math.sin(j / K * Math.PI), Math.cos(j / K * Math.PI), Math.sin(i / M * TAU) * Math.sin(j / K * Math.PI));
    for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) { const q = i * (K + 1) + j; index.push(q, q + 1, q + K + 1, q + 1, q + K + 2, q + K + 1); } return [{ a: [3, new Float32Array(a)] }, { index: new Uint16Array(index) }];
  }
  const FULL = 'attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a,0.,1.);}', art = gl && { gas: kit.program(FULL, GAS), space: kit.program(FULL, SPACE), ball: kit.program(BALL, WORLD), haze: kit.program(HAZE, AURA), path: kit.program(PATH, LINE), disc: kit.program(DISC, RINGS), dust: kit.program(DUST, DOT) };
  const made = gl && { all: kit.shape({ a: [2, new Float32Array([-1, -1, 3, -1, -1, 3])] }), square: kit.shape({ a: [2, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1])] }), ball: kit.shape(...globe(56, 36)), ring: kit.shape({ a: [2, new Float32Array(Array.from({ length: 220 }, (_, i) => [i / 220, 0]).flat())] }), dust: kit.shape({ a: [4, new Float32Array(Array.from({ length: 1800 }, (_, i) => [rnd(i + 0.1), rnd(i + 0.37), rnd(i + 0.71), rnd(i + 0.93)]).flat())] }) };
  const small = gl && { w: 0, h: 0, picture: gl.createTexture(), frame: gl.createFramebuffer() };
  function gas(values) {
    const c = gl.canvas, w = Math.max(2, Math.round(c.width / 3)), h = Math.max(2, Math.round(c.height / 3));
    if (w !== small.w || h !== small.h) {
      small.w = w; small.h = h; gl.bindTexture(gl.TEXTURE_2D, small.picture); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const [k, v] of [['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE'], ['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR']]) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}`], gl[v]);
      gl.bindFramebuffer(gl.FRAMEBUFFER, small.frame); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, small.picture, 0);
    }
    gl.bindTexture(gl.TEXTURE_2D, null); gl.bindFramebuffer(gl.FRAMEBUFFER, small.frame); gl.viewport(0, 0, w, h); art.gas.set(values).draw(made.all);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, c.width, c.height); gl.bindTexture(gl.TEXTURE_2D, small.picture);
  }
  // Every orbit sits on a spring. A click sends a wave outward from the sun, and each world rides it and swings back.
  const spring = Array.from({ length: 16 }, () => ({ x: 0, v: 0 }));
  run = loop(el, (t, dt) => {
    if (!gl) return; kit.keepUp(dt); clock += dt * o.pace; for (const i of [0, 1]) eye[i] += (want[i] - eye[i]) * Math.min(1, dt * 1.8);
    const n = Math.round(Math.min(12, o.worlds)), asp = W / H, f = 2.25, tall = Math.min(1, Math.max(0, (1.05 - asp) / 0.45)), path = i => 0.44 + (1.3 - 0.12 * tall) * (i - 0.4) / Math.max(5, n) + 0.03 * Math.sin(i * 7);
    waves = waves.filter(w => { const was = w.r; w.r += dt * 1.9; spring.forEach((s, i) => { const at = i ? path(i) : 0; if (at >= was && at < w.r) s.v += 2.1; }); return w.r < 3; });
    for (const s of spring) { s.v += (-s.x * 46 - s.v * 2.6) * dt; s.x += s.v * dt; }
    const yaw = eye[0] * 0.3 + clock * 0.03 + o.turn, pitch = mix(0.06, 1.2, Math.min(1, Math.max(0, o.tilt + 0.14 * tall))) + eye[1] * 0.1, away = Math.max(3.5, (1.95 - 0.26 * tall) * f / Math.max(asp, 0.4)) * o.distance, cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), near = 0.02, far = 60, z = (far + near) / (near - far), zz = 2 * far * near / (near - far);
    const rows = [[cy, 0, sy, 0], [sp * sy, cp, -sp * cy, 0], [-cp * sy, sp, cp * cy, -away]], cam = [0, 1, 2, 3].flatMap(c => [rows[0][c] * f / asp, rows[1][c] * f, rows[2][c] * z + (c === 3 ? zz : 0), -rows[2][c]]), from = [0, 1, 2].map(i => -rows[2][i] * rows[2][3]), back = [rows[0][0], rows[1][0], rows[2][0], 0, rows[0][1], rows[1][1], rows[2][1], 0, rows[0][2], rows[1][2], rows[2][2], 0, 0, 0, 0, 1];
    const base = { time: clock + 30, cool: o.cool, warm: o.warm, deep: o.deep, cam, eye: from, lens: [asp / f, 1 / f] }, big = 1 + 0.32 * tall;
    const things = [{ at: [0, 0, 0], r: 0.2 * (1 + spring[0].x * 0.5), tint: blend(o.warm, '#ffe9b8', 0.45), kind: 0, squash: spring[0].v * 0.03 }];
    for (let i = 1; i <= n; i++) {
      const s = spring[i], orbit = path(i) * (1 + s.x * 0.9), a = i * 2.4 + 0.6 + clock * 0.2 / path(i) ** 1.5, sway = i * 1.7, at = [Math.cos(a) * orbit, Math.sin(a + sway) * 0.07 * orbit, Math.sin(a) * orbit], r = (0.055 + 0.1 * rnd(i * 3.3) ** 1.3 + 0.014 * path(i)) * big;
      const tint = blend(...[[o.cool, '#ffffff', 0.1], [o.deep, o.cool, 0.25], [o.warm, '#ffd9b0', 0.3], [o.cool, '#1fe0c0', 0.5], [o.deep, o.warm, 0.5]][i % 5]);
      things.push({ at, r, tint, kind: i, squash: Math.max(-0.3, Math.min(0.3, s.v * 0.09)), orbit: [orbit, sway, 0.07], angle: a, ringed: i % 6 === 5 });
      if (i % 4 === 3) for (const m of [0, 1]) { const b = clock * (0.9 - m * 0.3) + m * 2.5 + i, R = r * (1.75 + m * 0.6); things.push({ at: [at[0] + Math.cos(b) * R, at[1] + Math.sin(b) * R * 0.3, at[2] + Math.sin(b) * R], r: r * (0.17 - m * 0.05), tint: blend('#cfd6e6', o.warm, 0.2), kind: i + 0.4 + m * 0.2, squash: 0 }); }
    }
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.depthMask(true); gas({ ...base, back }); gl.clear(gl.DEPTH_BUFFER_BIT); art.space.set({ ...base, back }).draw(made.all);
    gl.enable(gl.DEPTH_TEST); for (const q of things) art.ball.set({ ...base, orb: [...q.at, q.r], tint: [...q.tint, 1], kind: q.kind, squash: q.squash }).draw(made.ball);
    gl.enable(gl.BLEND); gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); for (const q of things) if (q.ringed) art.disc.set({ cam, orb: [...q.at, q.r], tint: [...q.tint, 1] }).draw(made.square);
    gl.blendFunc(gl.ONE, gl.ONE); for (const q of things) if (!(q.kind % 1)) { if (q.orbit) art.path.set({ cam, orbit: q.orbit, now: q.angle, tint: [...q.tint, 1], lit: 0.75 }).draw(made.ring, gl.LINE_LOOP); art.haze.set({ cam, lens: base.lens, orb: [...q.at, q.r], tint: [...q.tint, 1], wide: q.kind ? 2.6 : 6.5 + 2 * Math.min(1, o.distance), lit: (q.kind ? 0.2 : 0.72 + spring[0].x) * (0.45 + 0.55 * Math.min(1, o.distance)) }).draw(made.square); }
    art.dust.set({ ...base, px: gl.canvas.height * f / 2 }).draw(made.dust, gl.POINTS); gl.depthMask(true);
  });
  const move = e => { const b = el.getBoundingClientRect(); want = [(e.clientX - b.left) / b.width * 2 - 1, (e.clientY - b.top) / b.height * 2 - 1]; }, wave = () => { waves.push({ r: -0.01 }); };
  el.addEventListener('pointermove', move); el.addEventListener('click', wave); kit.size();
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); }, replay: wave,
    destroy() { run.stop(); el.removeEventListener('pointermove', move); el.removeEventListener('click', wave); kit.remove(); },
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

// A small kit for drawing shapes with WebGL. Without WebGL, gl is null and el's own background shows.
function glkit(el, onSize, { maxDpr = 1.5, antialias = false } = {}) {
  let sharp = 1, frames = 0, spent = 0;
  const box = fill(el, (w, h, dpr) => {
    const c = box.canvas; if (sharp < 1) { c.width = Math.round(c.width * sharp); c.height = Math.round(c.height * sharp); }
    gl?.viewport(0, 0, c.width, c.height); onSize(w, h, dpr);
  }, { maxDpr });
  const gl = box.canvas.getContext('webgl', { antialias, premultipliedAlpha: true, powerPreference: 'low-power' });
  const many = gl?.getExtension('ANGLE_instanced_arrays');
  gl?.getExtension('OES_standard_derivatives');
  return {
    gl, size: box.size,
    // Call it every frame. If the device can not keep up, the picture gets a little softer instead of slower.
    keepUp(dt) { if (!dt || (spent += dt, ++frames < 45)) return; if (spent / frames > 0.021 && sharp > 0.5) { sharp *= 0.82; box.size(); } frames = spent = 0; },
    // shape({ name: [numbers per point, data] }, { index, each }): `each` names the lists that move on once per copy, not once per point.
    shape(lists, { index, each = [] } = {}) {
      const put = (kind, data) => { const b = gl.createBuffer(); gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); return b; }, at = {};
      for (const [name, [n, data]] of Object.entries(lists)) at[name] = { n, buffer: put(gl.ARRAY_BUFFER, data), each: each.includes(name) ? 1 : 0, count: data.length / n };
      const [per] = Object.values(at).filter(a => !a.each), [copy] = Object.values(at).filter(a => a.each);
      return { at, index: index && put(gl.ELEMENT_ARRAY_BUFFER, index), count: index ? index.length : per.count, copies: copy?.count };
    },
    program(vertex, fragment) {
      const pr = gl.createProgram(), places = {};
      for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, code); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s));
        gl.attachShader(pr, s);
      }
      gl.linkProgram(pr);
      return {
        // Numbers, arrays, 4x4 grids and '#rrggbb' colors
        set(values) {
          gl.useProgram(pr);
          for (const [name, value] of Object.entries(values)) {
            const place = places[name] ??= gl.getUniformLocation(pr, name), v = typeof value === 'string' ? [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16) / 255) : [value].flat();
            if (v.length === 16) gl.uniformMatrix4fv(place, false, v); else gl[`uniform${v.length}f`](place, ...v);
          }
          return this;
        },
        draw(shape, mode = gl.TRIANGLES, share = 1) {
          gl.useProgram(pr);
          const used = [];
          for (const [name, a] of Object.entries(shape.at)) {
            const place = gl.getAttribLocation(pr, name); if (place < 0) continue;
            gl.bindBuffer(gl.ARRAY_BUFFER, a.buffer); gl.enableVertexAttribArray(place); gl.vertexAttribPointer(place, a.n, gl.FLOAT, false, 0, 0);
            many?.vertexAttribDivisorANGLE(place, a.each); used.push(place);
          }
          if (shape.index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape.index);
          const n = shape.copies ? shape.count : Math.floor(shape.count * share), copies = Math.floor(shape.copies * share);
          if (shape.copies) shape.index ? many?.drawElementsInstancedANGLE(mode, n, gl.UNSIGNED_SHORT, 0, copies) : many?.drawArraysInstancedANGLE(mode, 0, n, copies);
          else if (shape.index) gl.drawElements(mode, n, gl.UNSIGNED_SHORT, 0); else gl.drawArrays(mode, 0, n);
          for (const place of used) { many?.vertexAttribDivisorANGLE(place, 0); gl.disableVertexAttribArray(place); }
        },
      };
    },
    remove() { gl?.getExtension('WEBGL_lose_context')?.loseContext(); box.remove(); },
  };
}
