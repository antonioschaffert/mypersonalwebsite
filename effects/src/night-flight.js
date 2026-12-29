//= loop fill glkit turning
export const defaults = { every: 8, pace: 1, lights: 1, lamps: '#ffab5c', glow: '#58c8ff', heart: '#ff74c4', at: null };

// The city is a flat sheet described by two numbers: how far from downtown (r) and which way (th).
// Bend that sheet and it is a jellyfish: ring roads circle the bell, and highways hang down as tentacles.
const BEND = `precision highp float;
uniform mat4 cam;uniform float time,p,beat,px;uniform vec3 lamps,glow,heart;
const float PI=3.14159265;
float ease(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
float turned(float r){return ease(p*1.45-.45*min(r/3.4,1.));}
float squeeze(float r){float k=fract(beat-r*.17);return smoothstep(0.,.24,k)*(1.-smoothstep(.28,1.,k));}
vec3 bend(float r,float th,float q){
  float a=min(r,1.),c=squeeze(a)*q,k=q*mix(1.42,2.05,c)+.0001,big=mix(1.,1.36,q),city=1.-q;
  th+=city*(.07*sin(th*2.+1.+min(r,1.6)*1.5)+.025*sin(th*5.+min(r,1.6)*4.));                     // no real city is a perfect wheel
  float R=sin(k*a)/k*big,y=(cos(k*a)-1.)/k*big*mix(1.,.8,q),side=0.;
  R*=1.+city*(.07*sin(th*3.+2.)+.02*sin(th*7.+a*4.));
  float flap=pow(abs(cos(th*8.)),.7);R*=1.+q*.035*flap*pow(a,6.);y-=q*.07*(flap-.4)*pow(a,9.);
  if(r>1.){float s=(r-1.)/2.4,h=fract(sin(floor(th*3.8197+.5)*12.99)*437.5),far=2.4*s*mix(1.,.62+.95*h,q),k2=mix(k,q*1.72,smoothstep(0.,.35,s));
    R+=far*cos(k2);y-=far*sin(k2)*mix(1.,.93,c);
    float w=q*min(s,1.4);
    R+=w*(.2*sin(s*5.2-time*.8+th*3.)+.08*sin(s*11.-time*1.2+th*7.));
    side=w*(.24*sin(s*4.1-time*.62+th*5.+1.)+.07*sin(s*12.-time*1.1+th*9.));
    side+=city*.1*s*sin(s*3.5+h*20.);}
  return vec3(cos(th)*R-sin(th)*side,y,sin(th)*R+cos(th)*side);
}
`;
const LIGHT = BEND + `attribute vec4 a,b;varying vec4 col;
void main(){
  float r=a.x,th=a.y,h=a.z,kind=a.w,seed=b.x,size=b.y,tone=b.z,lit=b.w;
  if(kind>3.5&&kind<4.5)th+=time*seed*.05/max(r,.2);
  if(kind>4.5)r=a.x+mod(h+time*seed*.06,3.4-a.x);
  float q=turned(r),deep=0.;vec3 at;
  if(kind>2.5&&kind<3.5){
    vec3 up=bend(r,th,0.)+vec3(0.,h,0.);float s=h/.46,A=(floor(th/PI*2.)+.5)*PI*.5,w=.5+.5*sin(s*19.+seed*2.-time*.9);
    float R=.1+.16*s+.11*w*(1.-s*.6),T=A+(seed-.5)*(.9+.8*w);
    vec3 down=vec3(cos(T)*R,-.12-s*1.75-.08*squeeze(.4),sin(T)*R)+s*vec3(.14*sin(s*4.-time*.62+A),0.,.14*cos(s*3.4-time*.5+A));
    at=mix(up,down,q);deep=.7;
  }else if(kind>1.5&&kind<2.5){
    vec3 flat_=bend(r,th,0.);flat_=mix(flat_,vec3(cos(th)*r,0.,sin(th)*r),step(3.3,r));float R=.5+4.2*fract(seed*7.3);
    vec3 snow=vec3(cos(th*3.+time*.02)*R,mod(seed*47.+time*(.05+.05*seed),6.)-4.2,sin(th*3.+time*.02)*R);
    at=mix(flat_,snow,q);
  }else{at=bend(r,th,q);at.y+=h*(1.-q)*step(kind,3.5);if(tone>2.5)at.y-=q*.16;}
  gl_Position=cam*vec4(at,1.);
  float w=gl_Position.w,raw=size*px/w*mix(1.,1.15,q),big=max(raw,1.7);
  gl_PointSize=min(big,px*.5);
  vec3 warm=mix(lamps,vec3(1.,.93,.82),fract(seed*13.)*.45);
  vec3 street=tone<.5?warm:tone<1.5?vec3(.72,.84,1.):tone<2.5?vec3(1.,.16,.1):mix(lamps,vec3(1.),.5);
  vec3 sea=mix(glow,vec3(1.),.35*fract(seed*7.));sea=mix(sea,heart,max(deep,smoothstep(1.,2.6,r)*.75));
  if(tone>2.5)sea=mix(heart,vec3(1.),.3);
  if(kind>3.5)sea=mix(glow,vec3(1.),.75);
  float way=mod(floor(th*3.8197+.5),3.),main_=kind<1.5&&size<.05&&h<.0001?(r>1.?(way<.5?1.:.42)*(1.-.75*smoothstep(1.6,3.3,r)):1.):1.;
  float far=exp(-max(0.,w-2.2)*.12),blink=.84+.16*sin(time*(2.+seed*5.)+seed*60.);
  float on=lit*min(1.,(raw*raw)/(1.7*1.7)+.12)*mix(far*blink*main_*1.15,1.,q);
  on*=mix(1.,kind>1.5&&kind<2.5?.3:r>1.?1.05-.5*smoothstep(1.,3.4,r):.62+.7*smoothstep(.75,1.,r)+.35*squeeze(min(r,1.)),q);
  col=vec4(mix(street,sea,smoothstep(.15,.85,q)),on);
}`;
const DOT = `precision mediump float;varying vec4 col;void main(){float d=length(gl_PointCoord-.5)*2.;float k=smoothstep(1.,.0,d);gl_FragColor=vec4(mix(col.rgb,vec3(1.),k*k*k*.45)*col.a*k*k,0.);}`;
const ROAD = BEND + `attribute vec3 a;varying vec3 col;void main(){float q=turned(a.x);gl_Position=cam*vec4(bend(a.x,a.y,q),1.);float w=gl_Position.w;
  vec3 sea=mix(glow,heart,smoothstep(1.,2.8,a.x)*.8);float run=.5+.5*sin(a.x*9.-time*1.5+a.y*4.);
  col=mix(lamps*.2*exp(-max(0.,w-2.)*.3)*(a.x>1.&&mod(floor(a.y*3.8197+.5),3.)>.5?.4:1.)*(1.-smoothstep(2.,3.3,a.x)),sea*(a.x>1.?mix(.55,.14,smoothstep(1.,3.4,a.x))*(.55+.75*run*run):.13),smoothstep(.1,.9,q))*a.z;}`;
const INK = `precision mediump float;varying vec3 col;void main(){gl_FragColor=vec4(col,0.);}`;
const SKIN = BEND + `attribute vec3 a;varying vec3 n,v;varying vec2 at;varying float on;void main(){float q=turned(a.x);
  vec3 o=bend(a.x,a.y,q),u=bend(a.x+.01,a.y,q)-o,s=bend(a.x+.0001,a.y+.02,q)-o;o*=vec3(a.z);
  gl_Position=cam*vec4(o,1.);n=normalize(cross(s,u)+vec3(0.,1e-5,0.));v=vec3(cam[0][3],cam[1][3],cam[2][3]);at=a.xy;on=smoothstep(.25,.95,q)*(a.z<.99?.6:1.);}`;
const GEL = `precision highp float;uniform vec3 glow,heart;uniform float time;varying vec3 n,v;varying vec2 at;varying float on;void main(){
  float f=1.-abs(dot(normalize(n),normalize(v))),rib=pow(.5+.5*cos(at.y*16.),6.);
  float veil=.5+.5*sin(at.x*26.+sin(at.y*8.)*1.5);
  vec3 c=glow*(.06+.42*pow(f,2.2))+mix(glow,vec3(1.),.55)*.4*pow(f,6.)+heart*.34*exp(-at.x*at.x*9.)+mix(glow,heart,.4)*rib*.13*smoothstep(.25,1.,at.x)+glow*.05*veil*at.x+mix(glow,heart,.55)*.34*smoothstep(.9,1.,at.x);
  gl_FragColor=vec4(c*on,0.);}`;
// Four soft arms under the bell, ruffled along both edges
const ARM = BEND + `attribute vec3 a;varying vec3 n,v;varying vec2 at;varying float on;
vec3 arm(float s,float w,float k){float A=(k+.5)*PI*.5,wide=.19*(1.-s*.72)*(.5+.5*smoothstep(0.,.12,s)),r=.09+.2*s,f=abs(w)*w;
  vec3 out_=vec3(cos(A),0.,sin(A)),along=vec3(-sin(A),0.,cos(A));
  return out_*(r+f*.12*sin(s*34.+w*2.-time*.6+k)+.1*s*sin(s*5.-time*.7+k*2.))+along*(w*wide+.05*f*cos(s*27.-time*.5+k)+.17*s*sin(s*4.2-time*.55+k*1.7))-vec3(0.,.1+s*1.9*(1.-.05*squeeze(.4)),0.);}
void main(){float q=smoothstep(.45,1.,turned(.3));float s=a.x*q;vec3 o=arm(s,a.y,a.z),u=arm(s+.01,a.y,a.z)-o,t=arm(s,a.y+.05,a.z)-o;
  gl_Position=cam*vec4(o,1.);n=cross(u,t);v=vec3(cam[0][3],cam[1][3],cam[2][3]);at=vec2(a.x,a.y);on=q;}`;
const SILK = `precision highp float;uniform vec3 glow,heart;varying vec3 n,v;varying vec2 at;varying float on;void main(){
  float f=1.-abs(dot(normalize(n),normalize(v))),edge=smoothstep(.72,1.,abs(at.y));
  gl_FragColor=vec4((mix(heart,glow,at.x*.6)*(.07+.34*f*f+.42*edge)+vec3(1.)*.12*edge*f)*on*pow(1.-at.x,.6),0.);}`;
// Behind it: the last light on the horizon, which sinks into deep water.
const BACK = `precision highp float;uniform vec2 size;uniform float time,q,line,tan_;uniform vec3 lamps,glow;varying vec2 u;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 s=u*vec2(size.x/size.y,1.);float y=(s.y-line+.035*s.x*s.x)/tan_,west=exp(-pow(s.x*.62-.45,2.));
  vec3 ground=mix(vec3(.012,.018,.042),vec3(.05,.055,.11),exp(min(0.,y)*3.2))+lamps*.085*exp(-dot(s*vec2(.75,1.5),s*vec2(.75,1.5))*1.6);
  vec3 sky=mix(mix(vec3(.13,.09,.19),vec3(.62,.27,.17),west*.8),vec3(.07,.085,.21),smoothstep(0.,.085,y));sky=mix(sky,vec3(.018,.028,.085),smoothstep(.06,.42,y));
  vec2 g=s*70.,i=floor(g);float h=hash(i);sky+=step(.93,h)*smoothstep(.16,.0,length(fract(g)-.5+vec2(hash(i+3.),hash(i+5.))*.5-.25))*smoothstep(.1,.5,y)*h;
  vec3 night=mix(ground,sky,smoothstep(-.03,.016,y))+vec3(1.,.46,.3)*(.03+.11*west)*exp(-abs(y)*13.);
  float ray=noise(vec2(s.x*2.6/(1.7-s.y)+time*.05,time*.07))*noise(vec2(s.x*6.2/(1.7-s.y)-time*.04,3.));
  vec3 sea=mix(vec3(.006,.012,.04),mix(vec3(.01,.07,.16),glow*.32,.45),smoothstep(-1.1,1.25,s.y+.12*noise(s*1.5+time*.06)))+glow*.5*ray*smoothstep(-.4,1.2,s.y);
  gl_FragColor=vec4(mix(night,sea,q)+(hash(gl_FragCoord.xy+fract(time))-.5)*.012,1.);}`;

export default function nightFlight(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, eye = [0, 0], want = [0, 0], pulse = 0, spin = -0.55, clock = 0;
  const kit = glkit(el, (w, h) => { W = w; H = h; run?.refresh(); }), { gl } = kit, TAU = Math.PI * 2;
  // The same city every time
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, between = (a, b) => a + rnd() * (b - a);
  const RINGS = [0.13, 0.3, 0.47, 0.64, 0.82, 1], WAYS = Array.from({ length: 24 }, (_, i) => i / 24 * TAU);
  // A bay on one side, with only the causeways lit
  const bay = (x, z) => { const r = Math.hypot(x, z), th = Math.atan2(z, x), edge = 0.7 + 0.1 * Math.sin(th * 7) + 0.05 * Math.sin(th * 17 + 2); return r > edge && Math.abs(th - 1.5 - 0.12 * Math.sin(r * 4)) < 0.2 + 0.32 * Math.min(1, (r - edge) * 1.6); };
  function lights() {
    const a = [], b = [], add = (r, th, h, kind, size, tone, lit, s = rnd()) => { a.push(r, (th + TAU) % TAU, h, kind); b.push(s, size, tone, lit); };
    const put = (x, z, h, kind, ...more) => add(Math.hypot(x, z), Math.atan2(z, x), h, kind, ...more);
    const roads = [...RINGS.map(r => [r, null]), ...WAYS.map((th, i) => [null, th, i % 3 ? i % 3 === 1 ? 0.47 : 0.13 : 0])];
    for (const [r, th, from] of roads) {
      if (r) for (let i = 0, n = r * TAU / 0.0125; i < n; i++) { add(r + (i % 2 ? 0.0024 : -0.0024), i / n * TAU, 0, 0, 0.0115, 0, 0.85); if (i % 9 === 0) add(r, i / n * TAU, 0, 0, 0.11, 0, 0.05); }
      else { for (let d = from; d < 3.4; d += 0.0115) add(d, th + (Math.round(d / 0.0115) % 2 ? 0.0024 : -0.0024) / Math.max(d, 0.1), 0, d > 1 ? 1 : 0, 0.0115, 0, d > 1 ? 0.75 : 0.85); for (let d = from; d < 3.4; d += 0.1) add(d, th, 0, d > 1 ? 1 : 0, 0.13, 0, 0.05); }
    }
    // Four loops where the highways meet downtown. In the jellyfish they are the clover you can see through the top.
    for (let k = 0; k < 4; k++) for (let i = 0; i < 90; i++) { const t = i / 90 * TAU, c = (k + 0.5) * TAU / 4; put(Math.cos(c) * 0.23 + Math.cos(t) * 0.105, Math.sin(c) * 0.23 + Math.sin(t) * 0.105, 0, 0, 0.0135, 3, 1); if (i % 5 === 0) put(Math.cos(c) * 0.23 + Math.cos(t) * 0.105, Math.sin(c) * 0.23 + Math.sin(t) * 0.105, 0, 0, 0.1, 3, 0.09); }
    // Neighborhoods: each has streets that run its own way
    const block = (cx, cz, half, gap, step, inside, kind, size, light, cold) => {
      const turn = rnd() * TAU, C = Math.cos(turn), S = Math.sin(turn);
      for (let u = -half; u < half; u += gap) for (let v = -half; v < half; v += step) for (const [m, n] of [[u, v], [v, u]]) {
        const x = cx + m * C - n * S, z = cz + m * S + n * C; if (rnd() < 0.8 && inside(x, z) && !bay(x, z)) put(x, z, 0, kind, size, rnd() < cold ? 1 : 0, light * between(0.4, 1.15));
      }
    };
    for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) {
      const r0 = i ? RINGS[i - 1] : 0, r1 = RINGS[i], c = (j + 0.5) / 12 * TAU; if (rnd() < 0.07) continue;            // a park
      block(Math.cos(c) * (r0 + r1) / 2, Math.sin(c) * (r0 + r1) / 2, 0.34, between(0.022, 0.036), 0.0125, (x, z) => { const r = Math.hypot(x, z), th = (Math.atan2(z, x) + TAU) % TAU; return r > r0 && r < r1 && Math.abs(th - c) < TAU / 24; }, 0, 0.0108, between(0.45, 1), rnd() < 0.25 ? 0.75 : 0.1);
    }
    // Towers downtown, and a few by the water
    for (let i = 0; i < 95; i++) { const d = i < 70 ? Math.abs(between(-1, 1) * between(0, 1)) * 0.36 + 0.02 : between(0.4, 0.7), t = i < 70 ? rnd() * TAU : between(1.1, 1.9), tall = i < 70 ? 0.46 * Math.exp(-d * 5) * between(0.35, 1) : between(0.06, 0.15), wide = between(0.006, 0.013); for (let k = 0, n = 14 + tall * 150; k < n; k++) add(Math.hypot(d, 0) + between(-wide, wide), t + between(-wide, wide) / Math.max(d, 0.05), rnd() * tall, 3, 0.0078, rnd() < 0.55 ? 1 : 0, between(0.35, 1)); }
    // Suburbs, thinning out toward the horizon
    for (let i = 0; i < 420; i++) {
      const d = 1.02 + 12 * rnd() ** 2.3, th = rnd() * TAU, big = between(0.06, 0.2) * (1 + d * 0.12), x = Math.cos(th) * d, z = Math.sin(th) * d;
      block(x, z, big, between(0.03, 0.05) * (1 + d * 0.16), 0.017 * (1 + d * 0.2), (X, Z) => Math.hypot(X, Z) > 1.02 && Math.hypot(X - x, Z - z) < big * (0.75 + 0.35 * Math.sin(Math.atan2(Z - z, X - x) * 3 + i)), 2, 0.0112 * (1 + d * 0.1), between(0.35, 0.95), rnd() < 0.25 ? 0.7 : 0.12);
    }
    // The haze a city makes
    for (let i = 0; i < 260; i++) { const r = rnd() ** 0.8 * 1.02; add(r, rnd() * TAU, 0, 0, between(0.2, 0.42), 0, 0.03 * (1.25 - r)); }
    for (let i = 0; i < 160; i++) { const r = 1 + 9 * rnd() ** 1.6; add(r, rnd() * TAU, 0, 2, between(0.3, 0.6), 0, 0.022); }
    // Traffic
    for (let i = 0; i < 520; i++) { const out = rnd() < 0.5; add(RINGS[2 + (rnd() * 4 | 0)] + (out ? 0.006 : -0.006), rnd() * TAU, 0, 4, 0.0125, out ? 1 : 2, 0.95, (out ? 1 : -1) * between(0.5, 1)); }
    for (let i = 0; i < 1100; i++) { const out = rnd() < 0.5, w = WAYS[rnd() * 24 | 0]; add(0.48, w + (out ? 0.006 : -0.006), rnd() * 3, 5, 0.0135, out ? 2 : 1, 0.95, (out ? 1 : -1) * between(0.5, 1)); }
    // Shuffled, so showing fewer lights thins the whole city evenly
    const n = a.length / 4, order = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
    return { a: [4, new Float32Array(order.flatMap(i => a.slice(i * 4, i * 4 + 4)))], b: [4, new Float32Array(order.flatMap(i => b.slice(i * 4, i * 4 + 4)))] };
  }
  function roads() {
    const a = [], line = (n, f) => { for (let i = 0; i < n; i++) a.push(...f(i / n), ...f((i + 1) / n)); };
    for (const r of RINGS) line(120, t => [r, t * TAU, 1]);
    WAYS.forEach((th, i) => line(90, t => [t * 3.4, th, i % 3 ? t * 3.4 < 0.47 ? 0 : 0.8 : 1]));
    for (let i = 0; i < 48; i++) if (i % 2) line(50, t => [1 + t * (0.5 + (i * 0.618 % 1) * 0.9), i / 48 * TAU, 0.45 * (1 - t)]);
    return { a: [3, new Float32Array(a)] };
  }
  function skin() {
    const a = [], index = [], M = 26, N = 96;
    for (const big of [1, 0.8]) { const from = a.length / 3; for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) a.push(i / M, j / N * TAU, big); for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const q = from + i * (N + 1) + j; index.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } }
    return [{ a: [3, new Float32Array(a)] }, { index: new Uint16Array(index) }];
  }
  function arms() {
    const a = [], index = [], M = 110, N = 10;
    for (let k = 0; k < 4; k++) { const from = a.length / 3; for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) a.push(i / M, j / N * 2 - 1, k); for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const q = from + i * (N + 1) + j; index.push(q, q + 1, q + N + 1, q + 1, q + N + 2, q + N + 1); } }
    return [{ a: [3, new Float32Array(a)] }, { index: new Uint16Array(index) }];
  }
  const city = gl && lights();
  const art = gl && { dots: kit.program(LIGHT, DOT), ink: kit.program(ROAD, INK), gel: kit.program(SKIN, GEL), silk: kit.program(ARM, SILK), back: kit.program('attribute vec2 a;varying vec2 u;void main(){u=a;gl_Position=vec4(a,0.,1.);}', BACK) };
  const made = gl && { dots: kit.shape(city), roads: kit.shape(roads()), skin: kit.shape(...skin()), arms: kit.shape(...arms()), all: kit.shape({ a: [2, new Float32Array([-1, -1, 3, -1, -1, 3])] }) };

  const change = turning(el, () => o, { seconds: () => 15 / o.pace, changed: () => run.refresh() });
  const run = loop(el, (t, dt) => {
    if (!gl) return;
    kit.keepUp(dt);
    const p = change.step(dt), e = p * p * (3 - 2 * p), mix = (a, b) => a + (b - a) * e, asp = W / H;
    clock += dt * o.pace; pulse += dt * 0.27 * o.pace; spin += dt * mix(0.02, 0.045) * o.pace; for (const i of [0, 1]) eye[i] += (want[i] - eye[i]) * Math.min(1, dt * 2.5);
    const push = pulse % 1, f = 2.25, pitch = mix(0.4, 0.12) + eye[1] * 0.08, yaw = spin + eye[0] * 0.22, away = mix(1.95, 3.9) * Math.max(1, 1.25 / Math.max(asp, 0.45) ** 0.75), down = mix(0.1, 0.98) + e * (0.07 * Math.sin(push * TAU + 0.6)), side = mix(0, 0.12 * Math.sin(clock * 0.21));
    const cp = Math.cos(pitch), sp = Math.sin(pitch), cy = Math.cos(yaw), sy = Math.sin(yaw), near = 0.05, far = 60, z = (far + near) / (near - far), zz = 2 * far * near / (near - far);
    // turn, tilt, step back, then squash into the picture
    const rows = [[cy, 0, sy, side], [sp * sy, cp, -sp * cy, down * cp], [-cp * sy, sp, cp * cy, down * sp - away]];
    const cam = [0, 1, 2, 3].flatMap(c => [rows[0][c] * f / asp, rows[1][c] * f, rows[2][c] * z + (c === 3 ? zz : 0), -rows[2][c]]);
    const all = { cam, time: (clock + 20) % 2000, p, beat: pulse, px: H * f / 2 * (gl.canvas.height / H), lamps: o.lamps, glow: o.glow, heart: o.heart };
    gl.disable(gl.BLEND);
    art.back.set({ size: [gl.canvas.width, gl.canvas.height], time: (clock + 20) % 2000, q: Math.min(1, Math.max(0, (p - 0.08) / 0.5)) ** 2 * (3 - 2 * Math.min(1, Math.max(0, (p - 0.08) / 0.5))), line: Math.tan(pitch) * f, tan_: f, lamps: o.lamps, glow: o.glow }).draw(made.all);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    if (p > 0.1) { art.silk.set(all).draw(made.arms); art.gel.set(all).draw(made.skin); }
    art.ink.set(all).draw(made.roads, gl.LINES);
    art.dots.set(all).draw(made.dots, gl.POINTS, Math.min(1, o.lights));
  });
  const move = e => { const b = el.getBoundingClientRect(); want = [(e.clientX - b.left) / b.width * 2 - 1, (e.clientY - b.top) / b.height * 2 - 1]; };
  el.addEventListener('pointermove', move);
  kit.size();
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    destroy() { run.stop(); change.remove(); el.removeEventListener('pointermove', move); kit.remove(); },
  };
}
