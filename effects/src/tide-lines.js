//= loop fill shader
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
