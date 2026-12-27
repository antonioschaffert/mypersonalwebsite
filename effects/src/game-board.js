//= loop fill
export const defaults = { background: '#ad80f4', path: '#16101a', stripe: '#f4e6ff', tile: 84, thickness: 0.34, turns: 1 };

export default function gameBoard(el, options) {
  let o = { ...defaults, ...options }, W = 0, H = 0, cols = 0, rows = 0, tiles = [], over = -1, due = 0;
  const box = fill(el, (w, h, dpr) => { W = w; H = h; c.setTransform(dpr, 0, 0, dpr, 0, 0); deal(); run?.refresh(); });
  const c = box.canvas.getContext('2d');
  function deal() {
    cols = Math.ceil(W / o.tile) + 1; rows = Math.ceil(H / o.tile) + 1;
    tiles = Array.from({ length: cols * rows }, () => ({ from: Math.random() * 2 | 0, turn: 0, k: 1 }));
  }
  const spin = (i, dir = Math.random() < 0.5 ? -1 : 1) => { const s = tiles[i]; if (s && s.k >= 1) { s.from += s.turn; s.turn = dir; s.k = 0; } };
  const ease = k => k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
  const run = loop(el, (t, dt) => {
    due += dt * o.turns * tiles.length * 0.06;
    while (due > 1) { due--; spin(Math.random() * tiles.length | 0); }
    const s = o.tile, h = s / 2, ox = (W - cols * s) / 2, oy = (H - rows * s) / 2;
    c.fillStyle = o.background; c.fillRect(0, 0, W, H);
    // Two passes, so a turning tile slides under its neighbors' stripes and not over them.
    for (const [color, width] of [[o.path, s * o.thickness], [o.stripe, s * o.thickness * 0.16]]) {
      c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'butt';
      tiles.forEach((q, i) => {
        if (color === o.path) q.k = Math.min(1, q.k + dt / 0.62);
        const a = (q.from + q.turn * ease(q.k)) * Math.PI / 2, x = ox + (i % cols) * s + h, y = oy + (i / cols | 0) * s + h, C = Math.cos(a), S = Math.sin(a);
        for (const [px, py, start] of [[-h, -h, 0], [h, h, Math.PI]]) {
          c.beginPath(); c.arc(x + px * C - py * S, y + px * S + py * C, h, start + a - 0.012, start + a + Math.PI / 2 + 0.012); c.stroke();
        }
      });
    }
  });
  const move = e => {
    const b = el.getBoundingClientRect(), s = o.tile;
    const x = Math.floor((e.clientX - b.left - (W - cols * s) / 2) / s), y = Math.floor((e.clientY - b.top - (H - rows * s) / 2) / s), i = y * cols + x;
    if (i !== over) { over = i; spin(i, e.movementX < 0 ? -1 : 1); }
  };
  el.addEventListener('pointermove', move);
  box.size();
  return {
    set(more) { const tile = o.tile; o = { ...o, ...more }; if (o.tile !== tile) deal(); run.refresh(); },
    destroy() { run.stop(); el.removeEventListener('pointermove', move); box.remove(); },
  };
}
