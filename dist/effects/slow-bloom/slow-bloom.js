// Slow bloom, by Tony Schaffert. https://tonyschaffert.com/effects/slow-bloom/
// A background in one file. Nothing to install.
//
//   import slowBloom from './slow-bloom.js'
//   const fx = slowBloom(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { every: 8, pace: 1, dust: 1, heart: '#ffd49a', petal: '#ff6db3', edge: '#5f7dff', at: null };

// Every petal is also a piece of a spiral arm. Wound flat it is a galaxy. Unwound and lifted it is a flower.
// wind: 0 galaxy, 1 bud. bloom: 0 bud, 1 open.
const PETAL = `precision highp float;
uniform mat4 cam;uniform float time,wind,bloom,px,flip;uniform vec3 heart,petal,edge;
const float PI=3.14159265;const float N=40.;
float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
float rnd(float n){return fract(sin(n*12.9898)*43758.5453);}
// n: which petal, 0 is the innermost. s: from its base to its tip. w: across it, -1 to 1.
vec3 place(float n,float s,float w){
  float i=n/N,q=ease(wind*1.5-.5*(1.-i)),b=ease(bloom*1.7-.7*(1.-i)),breath=sin(time*.35+n*.7);
  float len=mix(mix(.5,2.35,pow(i,.7))*(.88+.24*rnd(n)),mix(.4,1.3,pow(i,.75)),q),broad=mix(.16,mix(.17,.42,pow(i,.7)),q);
  float shape=pow(max(0.,sin(PI*pow(s,.72))),.75)*(1.-.25*s);
  float lift=q*mix(mix(1.02,1.2,1.-i),mix(1.15,.02,pow(i,.8))+.025*breath,b),curl=q*mix(mix(.95,.6,1.-i),mix(.5,.62,i)+.03*breath,b)+.002;
  float a=lift+curl*s,x=mix(.05,.03+.05*i,q)+len*(sin(a)-sin(lift))/curl,y=len*(cos(lift)-cos(a))/curl,z=w*shape*broad;
  float cup=mix(0.,mix(.75,.42,b),q)*w*w*shape*broad;x-=sin(a)*cup;y+=cos(a)*cup;
  y+=q*.018*sin(s*9.+w*4.+n)*w*w*s;
  float arm=mod(n,2.)*PI+(rnd(n+3.)-.5)*(1.+.5*mod(n,3.)),home=n*2.39996,turn=mix(arm,home-floor((home-arm)/(2.*PI)+.5)*2.*PI,q);
  float r=length(vec2(x,z)),th=atan(z,x)+turn-(1.-q)*2.35*log(r/.09+.35)+time*.02*(1.-q);
  return vec3(cos(th)*r,y,sin(th)*r);
}
`;
const LEAF = PETAL + `attribute vec2 a;uniform float n;varying vec2 at;varying vec3 nor,eye;varying float on,deep;
void main(){vec3 o=place(n,a.x,a.y),u=place(n,min(a.x+.02,1.),a.y)-place(n,min(a.x+.02,1.)-.02,a.y),v=place(n,a.x,a.y+.04)-place(n,a.x,a.y-.04);
  nor=cross(u,v)+vec3(0.,1e-6,0.);o.y*=flip;nor.y*=flip;gl_Position=cam*vec4(o,1.);eye=vec3(cam[0][3],cam[1][3],cam[2][3]);at=a;on=ease(wind*1.5-.5*(1.-n/N));deep=o.y;}`;
const GLOW = `precision highp float;uniform vec3 heart,petal,edge;uniform float n,bloom,time,fade;varying vec2 at;varying vec3 nor,eye;varying float on,deep;
void main(){
  vec3 N_=normalize(nor);float f=1.-abs(dot(N_,normalize(eye))),i=n/40.,s=at.x,w=abs(at.y);
  float vein=pow(.5+.5*cos(at.y*(20.-8.*s)+sin(s*5.)*.6),5.)*(1.-w*.6),side=smoothstep(.8,1.,w),tip=smoothstep(.55,1.,s);
  vec3 c=mix(heart,petal,smoothstep(.02,.5,s+.12*i));c=mix(c,edge,smoothstep(.35,1.05,s*.72+w*w*.32+.12*i));
  float inside=exp(-s*3.2)*(1.05-.35*i),lum=.1+.72*inside+.17*vein*(1.-s*.5)+.62*pow(f,2.4)+.42*side*(1.-inside)+.16*tip;
  float cover=(.5+.35*f)*on;
  vec3 dust=mix(edge,petal,.35)*(.055*(1.-w*w)*pow(1.-s,.6));
  gl_FragColor=vec4(mix(dust,c*lum+vec3(1.)*.16*pow(f,6.),on)*fade,cover*fade);
}`;
const STAR = PETAL + `attribute vec4 a,b;varying vec4 col;
// a = petal, along, across, kind. b = where it strays in the galaxy, and its own number.
void main(){
  float n=a.x,s=a.y,w=a.z,kind=a.w,seed=b.w,i=n/N,q=ease(wind*1.5-.5*(1.-i)),loose=1.-q;vec3 at,c;float size,lit;
  if(kind<.5){
    at=place(n,s,w)+b.xyz*loose*(.16+.5*s*i);
    vec3 young=mix(vec3(.62,.75,1.),edge,.35),pink=petal,old=mix(heart,vec3(1.),.35);
    vec3 g=mix(old,mix(young,pink,step(.86,seed)),smoothstep(.12,.7,length(at.xz)));
    vec3 f=mix(mix(heart,petal,smoothstep(0.,.5,s)),mix(edge,vec3(1.),.45),smoothstep(.45,1.,s));
    c=mix(g,f,q);size=mix(.007+.02*pow(fract(seed*17.),9.),.0062,q);lit=mix(.75*(1.-.55*s),.24+.6*step(.88,abs(w))+.35*step(.93,s),q);
  }else if(kind<1.5){                                                            // the core, which becomes the stamens
    float ang=seed*251.,R=.42*pow(s,1.7);vec3 core=vec3(cos(ang)*R,b.y*.32*(1.-s),sin(ang)*R);
    float k=floor(n*1.7),A=k*2.39996,h=fract(seed*9.),bo=ease(bloom*1.4-.4),len_=.26+.12*rnd(k),lean=mix(.1,.55+.2*rnd(k+2.),bo);
    float tip=step(.45,fract(seed*31.)),hh=tip>.5?1.:h;vec3 st=vec3(cos(A)*sin(lean*hh)*len_*hh*1.1,.03+len_*hh*cos(lean*hh),sin(A)*sin(lean*hh)*len_*hh*1.1)+tip*b.xyz*.028;
    at=mix(core,st,ease(wind));c=mix(heart,vec3(1.),.3*(1.-wind));size=mix(.013,.0075,wind);lit=mix(.42,(tip>.5?.42:.2)*(.45+.55*bloom),wind);
  }else{                                                                          // pollen, which drifts up and becomes the next stars
    float h1=rnd(b.x*91.7+b.z*13.),h2=rnd(b.z*57.3+b.y*7.),life=fract(h1+time*(.012+.012*h2)),R=.1+(.3+1.5*rnd(b.x*33.+2.))*life,A=h2*6.2832+life*2.2+seed;
    vec3 up=vec3(cos(A)*R,.25+life*1.9,sin(A)*R),far=vec3(cos(A),0.,sin(A))*(1.2+2.6*h1)+vec3(0.,(fract(seed*23.)-.5)*1.4,0.);
    float k=ease(bloom*1.3-.3);at=mix(far,up,k);c=mix(vec3(.8,.87,1.),mix(heart,petal,life*.6),k);size=mix(.007,.017,k);lit=mix(.4,sin(PI*life)*1.2,k);
  }
  at.y*=flip;gl_Position=cam*vec4(at,1.);float z=gl_Position.w,raw=size*px/z,big=max(raw,1.6);gl_PointSize=min(big,64.);
  col=vec4(c,lit*min(1.,raw*raw/2.56+.1)*(.82+.18*sin(time*(1.+3.*seed)+seed*80.)));
}`;
const DOT = `precision mediump float;uniform float fade;varying vec4 col;void main(){float k=smoothstep(1.,0.,length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(mix(col.rgb,vec3(1.),k*k*k*.5)*col.a*k*k*fade,0.);}`;
const SPACE = `precision highp float;uniform vec2 size,mid,look;uniform float time,wind,bloom,asp;uniform vec3 heart,petal,edge;varying vec2 u;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}
float star(vec2 p,float n,float r){vec2 g=p*n,i=floor(g);float h=hash(i);vec2 o=vec2(hash(i+3.1),hash(i+7.7))*.6-.3;return step(1.-r,h)*pow(smoothstep(.2,0.,length(fract(g)-.5-o)*(1.6-.7*fract(h*91.))),1.6)*(.65+.35*sin(time*(1.+3.*fract(h*37.))+h*70.));}
void main(){
  vec2 p=u*vec2(size.x/size.y,1.);float t=time*.012;
  float a=fbm(p*1.1+vec2(t,2.)),b=fbm(p*1.7+a*1.6+vec2(5.,-t)),d=length((p-mid)*vec2(.8,1.));
  vec3 c=vec3(.012,.013,.036)+edge*.34*pow(b,2.1)+petal*.3*pow(a*b*1.75,2.2);c*=1.-.45*wind;
  c+=(vec3(.8,.88,1.)*(star(p,13.,.1)*.8+star(p+5.,31.,.14)*.5));
  c+=mix(heart,petal,.35)*(.34*exp(-d*d*mix(9.,5.,wind))+.13*exp(-d*1.9))*mix(.85,.6+.5*bloom,wind);
  // where this line of sight meets the water: slow rings spread from the flower
  vec3 ray=normalize(vec3(p/2.25,-1.));float cp=cos(look.x),sp=sin(look.x);ray=vec3(ray.x,ray.y*cp+ray.z*sp*1.,-ray.y*sp+ray.z*cp);
  if(ray.y<-.02&&wind>.3){vec3 from=vec3(0.,look.y*sp,look.y*cp);from.y-=mid.y;float k=-from.y/ray.y,R=length((from+ray*k).xz),calm=smoothstep(.3,1.,wind);
    float ring=pow(.5+.5*sin(R*11.-time*.7),6.)*exp(-R*.62)*(.35+.65*noise((from+ray*k).xz*2.+time*.1));c+=mix(petal,edge,smoothstep(.6,2.6,R))*ring*.13*calm*bloom;c+=mix(heart,petal,.6)*.12*exp(-R*1.5)*calm*(.3+bloom);}
  c*=1.-.35*smoothstep(.7,2.1,length(p));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy+fract(time))-.5)*.014,1.);
}`;

export default function slowBloom(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, eye = [0, 0], want = [0, 0], spin = 0.4, clock = 0;
  const kit = glkit(el, (w, h) => { W = w; H = h; run?.refresh(); }), { gl } = kit, N = 40;
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, bell = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  function stars() {
    const a = [], b = [], add = (n, s, w, kind) => { a.push(n, s, w, kind); b.push(bell(), bell() * 0.35, bell(), rnd()); };
    for (let i = 0; i < 46000; i++) { const n = Math.floor(N * rnd() ** 0.75), r = rnd(); add(n, r < 0.12 ? 0.93 + rnd() * 0.07 : rnd() ** 0.85, rnd() < 0.24 ? (rnd() < 0.5 ? -1 : 1) * (0.9 + rnd() * 0.1) : rnd() * 2 - 1, 0); if (i % 8 === 0) add(rnd() * 40, rnd(), 0, 1); if (i % 24 === 0) add(0, 0, 0, 2); }
    return { a: [4, new Float32Array(a)], b: [4, new Float32Array(b)] };
  }
  function leaf() {
    const a = [], index = [], M = 30, K = 14;
    for (let i = 0; i <= M; i++) for (let j = 0; j <= K; j++) a.push(i / M, j / K * 2 - 1);
    for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) { const q = i * (K + 1) + j; index.push(q, q + 1, q + K + 1, q + 1, q + K + 2, q + K + 1); }
    return [{ a: [2, new Float32Array(a)] }, { index: new Uint16Array(index) }];
  }
  const art = gl && { space: kit.program('attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a,0.,1.);}', SPACE), leaf: kit.program(LEAF, GLOW), stars: kit.program(STAR, DOT) };
  const made = gl && { all: kit.shape({ a: [2, new Float32Array([-1, -1, 3, -1, -1, 3])] }), leaf: kit.shape(...leaf()), stars: kit.shape(stars()) };
  const change = turning(el, () => o, { seconds: () => 17 / o.pace, changed: () => run.refresh() });
  const run = loop(el, (t, dt) => {
    if (!gl) return;
    kit.keepUp(dt);
    const p = change.step(dt), span = (a, b) => Math.min(1, Math.max(0, (p - a) / (b - a))), wind = span(0, 0.5), bloom = span(0.4, 1), e = p * p * (3 - 2 * p), mix = (a, b, k = e) => a + (b - a) * k, asp = W / H;
    clock += dt * o.pace; spin += dt * 0.05 * o.pace; for (const i of [0, 1]) eye[i] += (want[i] - eye[i]) * Math.min(1, dt * 2);
    const f = 2.25, small = Math.max(1, 1.2 / Math.max(asp, 0.42) ** 0.8), pitch = mix(0.62, 0.5) + eye[1] * 0.1, yaw = spin + eye[0] * 0.25, tall = Math.sin(Math.PI * Math.min(1, Math.max(0, p - 0.02) / 0.98) ** 0.72) ** 1.5, away = (mix(2.9, 2.75) + 0.95 * tall) * small, down = mix(0, -0.2) - 0.42 * tall;
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), near = 0.05, far = 40, z = (far + near) / (near - far), zz = 2 * far * near / (near - far);
    const rows = [[cy, 0, sy, 0], [sp * sy, cp, -sp * cy, down * cp], [-cp * sy, sp, cp * cy, down * sp - away]], cam = [0, 1, 2, 3].flatMap(c => [rows[0][c] * f / asp, rows[1][c] * f, rows[2][c] * z + (c === 3 ? zz : 0), -rows[2][c]]);
    const all = { cam, time: clock + 30, wind, bloom, px: gl.canvas.height * f / 2, heart: o.heart, petal: o.petal, edge: o.edge, flip: 1, fade: 1 };
    gl.disable(gl.BLEND);
    art.space.set({ ...all, size: [gl.canvas.width, gl.canvas.height], mid: [0, (down * cp + mix(0, 0.1)) * f / away], look: [pitch, away], asp }).draw(made.all);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // Far petals first, so near ones cover them. The outer petals also lie under the inner ones.
    const order = Array.from({ length: N }, (_, n) => { const A = n * 2.39996, reach = 0.2 + n / N * 0.8; return [n, (-cp * sy * Math.cos(A) + cp * cy * Math.sin(A)) * reach]; }).sort((a, b) => a[1] - b[1]);
    const wet = Math.min(1, Math.max(0, wind * 2 - 1)) * 0.3;
    if (wet) { art.leaf.set({ ...all, flip: -1, fade: wet }); for (const [n] of order) art.leaf.set({ n }).draw(made.leaf); }
    art.leaf.set(all); for (const [n] of order) art.leaf.set({ n }).draw(made.leaf);
    gl.blendFunc(gl.ONE, gl.ONE);
    art.stars.set(all).draw(made.stars, gl.POINTS, Math.min(1, o.dust));
  });
  const move = e => { const b = el.getBoundingClientRect(); want = [(e.clientX - b.left) / b.width * 2 - 1, (e.clientY - b.top) / b.height * 2 - 1]; };
  el.addEventListener('pointermove', move);
  kit.size();
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    destroy() { run.stop(); change.remove(); el.removeEventListener('pointermove', move); kit.remove(); },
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

// Carries a change from 0 to 1 and back. It happens by itself every few seconds, or when someone clicks.
// Or you decide: set `at` to a number from 0 to 1, for example how far the page is scrolled.
function turning(el, read, { seconds = 5, still = 1, changed } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let p = 0, goal = 0, rest = 0, first = true, shown = still;
  const flip = () => { goal = 1 - goal; rest = 0; first = false; };
  const click = () => {
    if (calm.matches) shown = shown ? 0 : still; else flip();
    changed?.();
  };
  el.addEventListener('click', click);
  return {
    step(dt) {
      const { at, every } = read();
      if (typeof at === 'number') return p = Math.min(1, Math.max(0, at));
      if (!dt) return shown;                                  // visitors who prefer less motion get a picture, and a click changes it
      if (p !== goal) { const way = dt / (typeof seconds === 'function' ? seconds() : seconds); p = goal > p ? Math.min(goal, p + way) : Math.max(goal, p - way); }
      else if (every > 0 && (rest += dt) > (first ? Math.min(2.5, every) : every)) flip();
      return p;
    },
    remove() { el.removeEventListener('click', click); },
  };
}
