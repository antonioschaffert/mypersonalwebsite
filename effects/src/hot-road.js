//= loop fill shader letters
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
