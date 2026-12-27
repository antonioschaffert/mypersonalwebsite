//= loop fill shader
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
