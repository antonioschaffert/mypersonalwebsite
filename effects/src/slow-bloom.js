//= loop fill glkit turning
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
