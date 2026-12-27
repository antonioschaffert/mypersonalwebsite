//= loop fill letters
export const defaults = { cold: '#5d5a68', from: '#ffa679', to: '#bb8df7', sparks: 120, distance: 420, stay: true, every: 0 };

export default function sparkLanding(el, options) {
  let o = { ...defaults, ...options }, seeds = [];
  const kept = el.style.display;
  if (getComputedStyle(el).display === 'inline') el.style.display = 'inline-block';
  const { show, chars, restore } = letters(el), REACH = 460;
  const box = fill(el, (w, h, dpr) => c.setTransform(dpr, 0, 0, dpr, 0, 0), { css: `left:${-REACH / 2}px;top:${-REACH}px;width:calc(100% + ${REACH * 1.5}px);height:calc(100% + ${REACH * 1.5}px);z-index:1` });
  const c = box.canvas.getContext('2d');
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const deal = () => { seeds = Array.from({ length: 400 }, () => ({ u: Math.random(), v: Math.random(), a: Math.random(), d: Math.random() * 0.55, s: 0.85 + Math.random() * 0.35, r: 0.6 + Math.random() * 1.4 })); };
  const run = loop(el, (t, dt) => {
    if (o.every && dt && t > o.every) { deal(); return run.restart(); }
    if (!dt) t = 9;
    const W = show.offsetWidth, H = show.offsetHeight, a = rgb(o.from), b = rgb(o.to), cold = rgb(o.cold);
    // Letters warm up in the order the sparks reach them, right to left.
    for (const s of chars) {
      const x = (s.offsetLeft + s.offsetWidth / 2) / W, lit = Math.min(1, Math.max(0, (t - 0.5 - (1 - x) * 0.5) * 3.2)), cool = o.stay ? 0 : Math.min(1, Math.max(0, (t - 1.9) / 1.4));
      s.style.color = `rgb(${mix(cold, mix(a, b, x), lit * (1 - cool)).map(Math.round)})`;
    }
    c.clearRect(0, 0, box.canvas.width, box.canvas.height);
    if (t > 2.2) return;
    c.save(); c.translate(REACH / 2, REACH); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const p of seeds.slice(0, o.sparks)) {
      const k = (t - p.d) / p.s; if (k <= 0 || k >= 1) continue;
      const ex = p.u * W, ey = H * (0.25 + p.v * 0.5), sx = ex + o.distance * (0.55 + p.a * 0.6), sy = ey - o.distance * (0.75 + p.v * 0.3), mx = ex + (sx - ex) * 0.6 + 40, my = ey - (ey - sy) * 0.14;
      const at = q => { const i = 1 - q; return [i * i * sx + 2 * i * q * mx + q * q * ex, i * i * sy + 2 * i * q * my + q * q * ey]; };
      const e = 1 - (1 - k) ** 2.2, [x, y] = at(e), [x0, y0] = at(Math.max(0, e - 0.05));
      c.strokeStyle = `rgba(${mix(a, b, p.u).map(Math.round)},${Math.min(1, k * 5, (1 - k) * 5) * 0.85})`; c.lineWidth = p.r;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke();
    }
    c.restore();
  });
  deal(); box.size();
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    replay() { deal(); run.restart(); },
    destroy() { run.stop(); box.remove(); restore(); el.style.display = kept; },
  };
}
