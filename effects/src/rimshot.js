//= loop fill
export const defaults = { background: '#e8fb70', dot: '#16101a', gap: 26, dotSize: 0.34, power: 1, every: 3.4 };

export default function rimshot(el, options) {
  let o = { ...defaults, ...options }, W = 0, H = 0, now = 0, next = 0.4;
  const hits = [];
  const box = fill(el, (w, h, dpr) => { W = w; H = h; c.setTransform(dpr, 0, 0, dpr, 0, 0); run?.refresh(); });
  const c = box.canvas.getContext('2d');
  // Ba (low, left), dum (low, right), tss (wide and shivering, from the middle).
  const hit = (x, y, at, kind) => { hits.push({ x, y, at, kind }); if (hits.length > 12) hits.shift(); };
  const joke = at => { hit(W * 0.26, H * 0.62, at, 'drum'); hit(W * 0.74, H * 0.62, at + 0.2, 'drum'); hit(W * 0.5, H * 0.4, at + 0.52, 'crash'); };
  const run = loop(el, (t, dt) => {
    now = t;
    if (!dt) { hits.length = 0; joke(t - 0.95); }
    else if (t > next) { joke(t); next = t + o.every; }
    c.fillStyle = o.background; c.fillRect(0, 0, W, H);
    c.fillStyle = o.dot; c.beginPath();
    const g = o.gap, base = g * o.dotSize * 0.42, reach = Math.hypot(W, H), live = hits.filter(h => t >= h.at && t - h.at < 2.4);
    const cols = Math.ceil(W / g) + 1, rows = Math.ceil(H / g) + 1, ox = (W - (cols - 1) * g) / 2, oy = (H - (rows - 1) * g) / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      let x = ox + i * g, y = oy + j * g, r = base;
      for (const h of live) {
        const age = t - h.at, dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy) || 1, crash = h.kind === 'crash';
        const front = age * reach * (crash ? 0.62 : 0.4), wide = crash ? g * 4.2 : g * 2.2, k = (d - front) / wide;
        if (k > 2.4 || k < -5) continue;
        const swell = Math.exp(-k * k) * Math.exp(-age * (crash ? 1.5 : 2.4)) * o.power;
        const shiver = crash ? 1 + 0.35 * Math.sin(age * 60 + i * 2.1 + j * 1.7) : 1;
        r += swell * g * (crash ? 0.42 : 0.5) * shiver;
        x += dx / d * swell * g * 0.45; y += dy / d * swell * g * 0.45;
      }
      r = Math.min(r, g * 0.72);
      c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832);
    }
    c.fill();
  });
  const tap = e => { const b = el.getBoundingClientRect(); hit(e.clientX - b.left, e.clientY - b.top, now, 'crash'); next = now + o.every; };
  el.addEventListener('pointerdown', tap);
  box.size();
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    destroy() { run.stop(); el.removeEventListener('pointerdown', tap); box.remove(); },
  };
}
