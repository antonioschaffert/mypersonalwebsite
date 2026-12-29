// Milky whale, by Tony Schaffert. https://tonyschaffert.com/effects/milky-whale/
// A background in one file. Nothing to install.
//
//   import milkyWhale from './milky-whale.js'
//   const fx = milkyWhale(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { every: 9, pace: 1, stars: 1, skin: '#4aa8ff', nebula: '#c05cff', warm: '#ffc58a', at: null };

// The whale at rest: x runs from its nose (0) to its tail (1), and this bends it. A slow wave travels down the body and grows on the way.
const SWIM = `precision highp float;
uniform mat4 cam;uniform float time,p,px,flip,sea;uniform vec3 skin,nebula,warm;
const float PI=3.14159265,LONG=3.;
float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
float near_(float s){return ease(p*1.5-.5*clamp(s,0.,1.));}
vec3 swim(vec3 a,float fin){
  float s=max(a.x,0.),A=.008+.075*pow(s,2.1),w=time*.8,ph=w-s*4.4,Y=A*sin(ph),D=.158*pow(s+.001,1.1)*sin(ph)-4.4*A*cos(ph);
  vec3 q=vec3(a.x-a.y*D,a.y+Y,a.z);float f=abs(fin);
  q.y+=pow(f,1.35)*(.085*sin(w*.9+.9)+.02);q.x+=f*f*.03*cos(w*.9+.9);q.z*=1.-.06*f*sin(w*.9+.9);
  q.z+=.02*sin(time*.23+s*2.4);q.y+=.012*sin(time*.4);
  return vec3((.5-q.x)*LONG,q.y*LONG,q.z*LONG);
}
vec4 look(vec3 o){if(flip<0.){float d=o.y-sea;o.y=sea-d;o.x+=.025*sin(o.y*34.+time*1.3)+.012*sin(o.y*71.-time*2.);}return cam*vec4(o,1.);}
`;
const HIDE = SWIM + `attribute vec4 a;attribute vec4 b;varying vec3 nor,eye,rest;varying vec2 at;varying float on;
void main(){float e=.012;vec3 t=normalize(abs(b.x)<.9?cross(b.xyz,vec3(1.,0.,0.)):cross(b.xyz,vec3(0.,0.,1.))),u=cross(b.xyz,t);
  vec3 o=swim(a.xyz,a.w),n=cross(swim(a.xyz+t*e,a.w)-o,swim(a.xyz+u*e,a.w)-o);n*=sign(dot(n,vec3(-b.x,b.y,b.z)));
  rest=a.xyz;at=vec2(a.x,b.w);nor=n;eye=vec3(cam[0][3],cam[1][3],cam[2][3]);gl_Position=look(o);on=smoothstep(.55,1.,near_(a.x));}`;
const INSIDE = `precision highp float;uniform vec3 skin,nebula,warm;uniform float time,fade;varying vec3 nor,eye,rest;varying vec2 at;varying float on;
float hash(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return noise(p)*.52+noise(p*2.1+4.)*.27+noise(p*4.3+9.)*.14+noise(p*8.6+2.)*.07;}
void main(){
  vec3 n=normalize(nor),v=normalize(eye);float f=1.-abs(dot(n,v)),around=at.y;
  vec3 q=rest*vec3(9.,15.,15.)+vec3(time*.03,0.,3.);float a=fbm(q),b=fbm(q*1.6+a*2.2+7.),cloud=smoothstep(.34,.8,b);
  vec3 c=vec3(.006,.014,.045)+skin*.16*pow(a,1.5)+nebula*.85*pow(cloud,1.5)*smoothstep(.2,.65,a)+warm*.95*pow(smoothstep(.48,.8,b),2.);
  float sheet=step(5.,around),belly=smoothstep(1.75,2.25,abs(around))*(1.-sheet),groove=pow(.5+.5*cos(around*31.),4.)*belly*smoothstep(.02,.07,at.x)*smoothstep(.56,.42,at.x);
  c+=mix(skin,vec3(1.),.35)*(belly*.07+groove*.3)*smoothstep(.75,.3,at.x);
  c+=(skin*(.62*pow(f,2.3))+mix(skin,vec3(1.),.7)*.75*pow(f,6.5))*(1.-.72*sheet)+skin*.1*sheet;c+=skin*.12*max(0.,n.y);
  gl_FragColor=vec4(c*fade,.93*fade)*on;
}`;
const STAR = SWIM + `attribute vec4 a,b,c;varying vec4 col;
// a = place on the whale and fin. b = which way the skin faces, and kind. c = where it strays when it is only the Milky Way, and its own number.
void main(){
  float kind=b.w,seed=c.w,s=a.x,q=near_(s),loose=1.-q;vec3 whale=swim(a.xyz+b.xyz*.0015,a.w);
  if(kind>1.5&&kind<2.5){float go=fract(seed*13.+time*(.014+.014*fract(seed*7.))),h=.4+.9*fract(seed*29.);whale=swim(vec3(-.1+go*1.7,a.y,a.z),0.);whale.yz*=1.;whale+=c.xyz*vec3(.0,.12,.12)*(1.+2.*go)*h;}
  // The Milky Way: the same stars, stretched far to both sides and spread out
  float along=(.5-s)*LONG*2.5,wide=.17+.2*exp(-along*along*.35);vec3 band=vec3(along+c.x*.9,c.y*wide*1.25,c.z*wide*1.6);
  float lane=.05*sin(along*1.7+1.)+.03*sin(along*4.1),dark=mix(.16,1.,smoothstep(.015,.1,abs(band.y-lane)+.03*sin(along*9.+seed*3.)));
  band.y+=.05*sin(along*.9+time*.05);
  float sw=sin(q*PI);vec3 at=mix(band,whale,q)+vec3(-.1*sw,.16*sw*sin(seed*40.+s*5.),.22*sw*cos(seed*40.+s*5.));
  gl_Position=look(at);float z=gl_Position.w;
  vec3 e=vec3(cam[0][3],cam[1][3],cam[2][3]),n=vec3(-b.x,b.y,b.z);float face=dot(n,normalize(e)),rim=pow(1.-abs(face),2.);
  float shown=kind<.5?mix(.0,1.,smoothstep(-.12,.12,-face)):1.;
  vec3 sky=mix(mix(vec3(.75,.85,1.),skin,.25),mix(warm,vec3(1.),.35),exp(-along*along*.5)*step(.35,seed));sky=mix(sky,nebula,step(.93,seed)*.7);
  vec3 own=mix(mix(skin,vec3(1.),.45+.4*fract(seed*5.)),mix(nebula,vec3(1.),.4),step(.8,fract(seed*3.)));if(kind>.5&&kind<1.5)own=mix(skin,vec3(1.),.75);if(kind>2.5)own=mix(warm,vec3(1.),.4);
  float big=.0075+.02*pow(fract(seed*17.),12.),size=mix(big,kind>.5&&kind<1.5?.0085:big*.9,q),lit=mix(.8*dark,kind<.5?.42+.8*rim:kind<1.5?.85:.5,q)*mix(1.,shown,q);
  if(kind>1.5&&kind<2.5)lit*=mix(1.,smoothstep(0.,.1,fract(seed*13.+time*(.014+.014*fract(seed*7.))))*smoothstep(1.,.6,fract(seed*13.+time*(.014+.014*fract(seed*7.)))),q);
  if(kind>2.5){size=mix(.01,.015,q);lit=mix(.4,.75,q)*mix(1.,shown,q);}
  float raw=size*px/z,s2=max(raw,1.6);gl_PointSize=min(s2,48.);
  col=vec4(mix(sky,own,q),lit*min(1.,raw*raw/2.56+.12)*(.8+.2*sin(time*(.8+2.5*seed)+seed*90.)));
}`;
const DOT = `precision mediump float;uniform float fade;varying vec4 col;void main(){float k=smoothstep(1.,0.,length(gl_PointCoord-.5)*2.);gl_FragColor=vec4(mix(col.rgb,vec3(1.),k*k*k*.5)*col.a*k*k*fade,0.);}`;
const NIGHT = `precision highp float;uniform vec2 size,mid;uniform float time,q,shore,roll;uniform vec3 skin,nebula,warm;varying vec2 u;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return v;}
float star(vec2 p,float n,float r){vec2 g=p*n,i=floor(g);float h=hash(i);vec2 o=vec2(hash(i+3.1),hash(i+7.7))*.6-.3;return step(1.-r,h)*pow(smoothstep(.2,0.,length(fract(g)-.5-o)*(1.6-.7*fract(h*91.))),1.6)*(.65+.35*sin(time*(.6+2.*fract(h*37.))+h*70.));}
vec3 sky(vec2 p){
  vec3 c=mix(mix(vec3(.03,.075,.16),skin*.2,.4),vec3(.006,.011,.04),smoothstep(shore,shore+1.25,p.y));
  c+=mix(skin,warm,.45)*.2*exp(-abs(p.y-shore)*5.5);
  vec2 m=p-mid,r=vec2(m.x*cos(roll)+m.y*sin(roll),-m.x*sin(roll)+m.y*cos(roll));float f=fbm(r*vec2(1.3,2.6)+3.),wide=.2+.14*exp(-r.x*r.x*1.2),band=exp(-pow((r.y+.18*(f-.5))/wide,2.));
  float dust=smoothstep(.42,.72,fbm(r*vec2(2.,5.)+9.))*exp(-pow(r.y/(wide*.75),2.));
  vec3 milk=band*(mix(skin,vec3(.7,.8,1.),.4)*.24+mix(warm,vec3(1.),.2)*.5*exp(-r.x*r.x*1.4)+nebula*.5*pow(f,2.))*(.5+1.*f)*(1.-.8*dust);
  c+=milk*mix(1.,.1,q);
  c+=vec3(.82,.9,1.)*(star(p,12.,.1)+star(p+5.,29.,.17)*.65+star(p+8.,55.,.12)*.4)*smoothstep(shore,shore+.35,p.y);
  return c;
}
void main(){
  vec2 p=u*vec2(size.x/size.y,1.);vec3 c;
  if(p.y>shore)c=sky(p);else{float d=shore-p.y,z=1./(d+.06);float w=noise(vec2(p.x*2.2*(1.+z*.06),z*1.6+time*.22))-.5,v=noise(vec2(p.x*8.,z*4.-time*.3))-.5;
    c=sky(vec2(p.x+(w*.04+v*.012)*min(1.,d*4.),shore+d+(w*.09+v*.03)*min(1.,d*4.)))*mix(.62,.3,smoothstep(0.,1.,d))+vec3(.0,.004,.012);}
  c*=1.-.3*smoothstep(.8,2.2,length(p));
  gl_FragColor=vec4(c+(hash(gl_FragCoord.xy+fract(time))-.5)*.014,1.);
}`;

export default function milkyWhale(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, eye = [0, 0], want = [0, 0], clock = 0;
  const kit = glkit(el, (w, h) => { W = w; H = h; run?.refresh(); }, { antialias: true }), { gl } = kit;
  let seed = 23; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, bell = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  // How tall and wide it is, every so often from nose to tail
  const AT = [0, 0.03, 0.08, 0.16, 0.26, 0.38, 0.5, 0.62, 0.74, 0.84, 0.92, 1.02], TOP = [0.002, 0.024, 0.043, 0.064, 0.083, 0.094, 0.09, 0.075, 0.055, 0.038, 0.026, 0.004], LOW = [0.004, 0.034, 0.062, 0.094, 0.118, 0.122, 0.106, 0.08, 0.052, 0.032, 0.02, 0.003], WIDE = [0.003, 0.03, 0.052, 0.076, 0.094, 0.1, 0.092, 0.073, 0.047, 0.027, 0.014, 0.003];
  const along = (list, s) => { let i = 0; while (i < AT.length - 2 && s > AT[i + 1]) i++; const t = (s - AT[i]) / (AT[i + 1] - AT[i]), at = k => list[Math.min(AT.length - 1, Math.max(0, k))], [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); };
  const body = (s, g) => { const c = Math.cos(g), z = Math.sin(g), fin = c > 0 ? 0.045 * Math.max(0, 1 - Math.abs(s - 0.69 - 0.25 * c * 0.05) / 0.05) ** 1.4 * Math.exp(-((z / 0.1) ** 2)) : 0; return [s, (c > 0 ? along(TOP, s) * c : along(LOW, s) * c) + fin, along(WIDE, s) * Math.sign(z) * Math.abs(z) ** 0.92, 0]; };
  const flipper = side => (u, v) => { const chord = 0.078 * (1 - 0.5 * u) * Math.min(1, ((1 - u) * 5) ** 0.6) * (1 + 0.05 * Math.sin(u * 34)); return [0.265 + 0.12 * u + 0.11 * u * u + (v - 0.35) * chord, -0.055 - 0.29 * u + 0.07 * u * u, side * (0.075 + 0.15 * u - 0.04 * u * u), side * u]; };
  const fluke = (u, v) => { const k = u * 2 - 1, a = Math.abs(k), lead = 0.965 + 0.045 * a + 0.105 * a ** 2.2, back = 1.045 + 0.065 * Math.min(1, a * 2.4) ** 0.8 - 0.02 * Math.min(1, a * 2.4) + 0.028 * a ** 3; return [lead + (Math.max(back, lead + 0.002) - lead) * v, 0.004 + 0.02 * a * a, k * 0.215, 0]; };
  const facing = (f, u, v, out) => { const e = 0.004, a = f(u + e, v), b = f(u - e, v), c = f(u, v + e), d = f(u, v - e), x = [0, 1, 2].map(i => a[i] - b[i]), y = [0, 1, 2].map(i => c[i] - d[i]), n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = Math.hypot(...n) || 1, way = out ? Math.sign(out(u, v).reduce((s, q, i) => s + q * n[i], 0)) || 1 : 1; return n.map(q => q / l * way); };
  const TAU = Math.PI * 2, round = (u, v) => body(Math.min(1.02, Math.max(0, u * 1.02)), (v - 0.5) * TAU), outward = (u, v) => [0, Math.cos((v - 0.5) * TAU), Math.sin((v - 0.5) * TAU)], over = () => [0, 1, 0];
  const PIECES = [[round, 90, 48, outward, 34000], [flipper(1), 26, 8, over, 1900], [flipper(-1), 26, 8, over, 1900], [fluke, 36, 8, over, 2400]];
  function hide() {
    const a = [], b = [], index = [];
    for (const [f, M, K, out] of PIECES) { const from = a.length / 4; for (let i = 0; i <= M; i++) for (let j = 0; j <= K; j++) { const u = i / M, v = j / K; a.push(...f(u, v)); b.push(...facing(f, Math.min(0.995, Math.max(0.005, u)), f === round ? v : Math.min(0.99, Math.max(0.01, v)), out), f === round ? (v - 0.5) * TAU : 9); } for (let i = 0; i < M; i++) for (let j = 0; j < K; j++) { const q = from + i * (K + 1) + j; index.push(q, q + 1, q + K + 1, q + 1, q + K + 2, q + K + 1); } }
    return [{ a: [4, new Float32Array(a)], b: [4, new Float32Array(b)] }, { index: new Uint16Array(index) }];
  }
  function stars() {
    const all = [], add = (at, n, kind) => all.push([...at, ...n, kind, bell(), bell(), bell(), rnd()]);
    for (const [f, , , out, count] of PIECES) for (let i = 0; i < count; i++) {
      let u = rnd(), v = rnd(); if (f === round) { while (rnd() > (along(WIDE, u) + along(TOP, u)) / 0.2 + 0.06) u = rnd(); } else if (i % 4 === 0) v = rnd() < 0.5 ? 0.02 : 0.98;
      add(f(u, v), facing(f, Math.min(0.995, Math.max(0.005, u)), Math.min(0.995, Math.max(0.005, v)), out), f === round ? 0 : i % 4 === 0 ? 1 : 0);
    }
    const line = (n, f) => { for (let i = 0; i < n; i++) { const [s, g] = f((i + rnd()) / n); add(body(s, g), outward(0, g / TAU + 0.5), 1); } };
    for (const side of [1, -1]) {
      line(520, t => [0.002 + 0.176 * t, side * (1.62 - 0.3 * Math.sin(t * 2.3) + 0.36 * t ** 5)]);                                     // the mouth
      for (let k = 0; k < 9; k++) line(330, t => [0.02 + (0.44 - k * 0.012) * t, side * (1.86 + k * 0.142)]);             // the long folds of its throat
      for (let k = 0; k < 26; k++) { const g = rnd() * TAU, r = 0.0045 * rnd() ** 0.5; add(body(0.192 + r * Math.cos(g), side * (1.5 + 9 * r * Math.sin(g))), outward(0, side * 1.5 / TAU + 0.5), 3); }      // an eye
    }
    line(420, t => [0.05 + 0.95 * t, 0]);
    for (let i = 0; i < 11000; i++) { const s = rnd(), g = rnd() * TAU; add(body(s, g), outward(0, g / TAU), 2); }
    for (let i = all.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [all[i], all[j]] = [all[j], all[i]]; }
    return { a: [4, new Float32Array(all.flatMap(q => q.slice(0, 4)))], b: [4, new Float32Array(all.flatMap(q => q.slice(4, 8)))], c: [4, new Float32Array(all.flatMap(q => q.slice(8, 12)))] };
  }
  const art = gl && { night: kit.program('attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a,0.,1.);}', NIGHT), hide: kit.program(HIDE, INSIDE), stars: kit.program(STAR, DOT) };
  const made = gl && { all: kit.shape({ a: [2, new Float32Array([-1, -1, 3, -1, -1, 3])] }), hide: kit.shape(...hide()), stars: kit.shape(stars()) };
  const change = turning(el, () => o, { seconds: () => 16 / o.pace, changed: () => run.refresh() });
  const run = loop(el, (t, dt) => {
    if (!gl) return;
    kit.keepUp(dt);
    const p = change.step(dt), e = p * p * (3 - 2 * p), mix = (a, b) => a + (b - a) * e, asp = W / H;
    clock += dt * o.pace; for (const i of [0, 1]) eye[i] += (want[i] - eye[i]) * Math.min(1, dt * 1.6);
    const f = 2.25, pitch = mix(-0.05, -0.24) - eye[1] * 0.1, yaw = mix(0, -0.62 + 0.26 * Math.sin(clock * 0.11)) - eye[0] * 0.25, roll = mix(0.3, 0.16 + 0.04 * Math.sin(clock * 0.17)), away = mix(3.3, 3.15) * Math.max(1, 1.45 / Math.max(asp, 0.42) ** 0.8), up = mix(0.3, 0.26), sea = -1.02;
    const cr = Math.cos(roll), sr = Math.sin(roll), cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), near = 0.05, far = 40, z = (far + near) / (near - far), zz = 2 * far * near / (near - far);
    // climb, turn, tilt, step back
    const R = [[cy * cr, -cy * sr, sy], [sr, cr, 0], [-sy * cr, sy * sr, cy]], rows = [[...R[0], 0], [0, 1, 2].map(i => cp * R[1][i] - sp * R[2][i]).concat(up), [0, 1, 2].map(i => sp * R[1][i] + cp * R[2][i]).concat(-away)];
    const lens = m => [0, 1, 2, 3].flatMap(c => [m[0][c] * f / asp, m[1][c] * f, m[2][c] * z + (c === 3 ? zz : 0), -m[2][c]]), cam = lens(rows), shore = -0.5;
    // Its reflection: the same whale, turned over below the horizon
    const under = lens([rows[0], rows[1].map((v, i) => -v + (i === 3 ? 2 * shore * away / f : 0)), rows[2]]);
    const all = { cam, time: clock + 40, p, px: gl.canvas.height * f / 2, flip: 1, sea, fade: 1, skin: o.skin, nebula: o.nebula, warm: o.warm };
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.clear(gl.DEPTH_BUFFER_BIT);
    art.night.set({ ...all, size: [gl.canvas.width, gl.canvas.height], mid: [0, up * f / away], q: e, shore, roll }).draw(made.all);
    gl.enable(gl.BLEND);
    for (const [view, fade] of [[under, 0.3], [cam, 1]]) {
      if (p > 0.3) { gl.enable(gl.DEPTH_TEST); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); art.hide.set({ ...all, cam: view, fade }).draw(made.hide); }
      gl.depthMask(false); gl.blendFunc(gl.ONE, gl.ONE); art.stars.set({ ...all, cam: view, fade }).draw(made.stars, gl.POINTS, Math.min(1, o.stars) * (fade < 1 ? 0.45 : 1)); gl.depthMask(true); gl.disable(gl.DEPTH_TEST); gl.clear(gl.DEPTH_BUFFER_BIT);
    }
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
