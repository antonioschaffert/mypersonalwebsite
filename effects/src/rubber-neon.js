//= loop fill letters grab alphabet
export const defaults = { from: '#ffb13b', to: '#b06bff', glow: 1, thickness: 1, stretch: 1, bounce: 1, hands: true, every: 0 };

export default function rubberNeon(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, h = 1, still = false, dirty = true, clock = 0, next = 0, held = null, tug = null;
  const CAP = 0.74, GAP = 22, { show, chars, restore } = letters(el), before = el.style.webkitTextFillColor;
  const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  el.style.webkitTextFillColor = 'transparent';
  // Every letter is a set of tubes, and every tube a row of points on springs. x, y: how far each point is from home.
  const signs = chars.map((s, i) => {
    const [base, ...marks] = s.textContent.toUpperCase().normalize('NFD'), [w, path] = TUBES[base] || [40, ''];
    const lines = [...path.split(/(?=M)/), ...marks.map(m => MARKS[m]).filter(Boolean)].filter(Boolean);
    const tubes = lines.map((d, n) => {
      ruler.setAttribute('d', d);
      const long = ruler.getTotalLength(), count = Math.max(4, Math.min(120, Math.round(long / 2.7))), shift = n >= path.split(/(?=M)/).filter(Boolean).length ? w / 2 : 0;
      const home = Array.from({ length: count }, (_, k) => { const p = ruler.getPointAtLength(long * k / (count - 1)); return [(p.x + shift + GAP / 2) / 100, p.y / 100]; });
      const ring = count > 8 && Math.hypot(home[0][0] - home[count - 1][0], home[0][1] - home[count - 1][1]) < 0.01;
      return { home, ring, rest: long / 100 / (count - 1), q: home.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0 })) };
    });
    // Where two tubes of one letter touch, or a tube comes back to itself, they are joined.
    const joins = [], close = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (const { home, ring, q } of tubes) if (!ring) for (const end of [0, home.length - 1]) { let best = [0.05]; home.forEach((p, k) => { const d = close(p, home[end]); if (Math.abs(k - end) > 8 && d < best[0]) best = [d, q[end], q[k]]; }); if (best[1]) joins.push(best.slice(1)); }
    tubes.forEach((a, n) => tubes.slice(n + 1).forEach(b => {
      let best = [0.06];
      a.home.forEach((p, i) => b.home.forEach((r, j) => { const d = close(p, r); if (d < best[0]) best = [d, a.q[i], b.q[j]]; }));
      if (best[1]) joins.push(best.slice(1));
    }));
    s.style.width = `${((w + GAP) / 100 * CAP).toFixed(3)}em`;
    return { tubes, joins, x: 0, y: 0, on: 0, at: 0.15 + i * Math.min(0.13, 1.1 / chars.length), awake: true };
  });

  const box = fill(el, (w, hh, dpr) => { W = w; H = hh; c.setTransform(dpr, 0, 0, dpr, 0, 0); measure(); run?.refresh(); }, { css: 'left:-1.3em;top:-1.3em;width:calc(100% + 2.6em);height:calc(100% + 2.6em);z-index:0' });
  const c = box.canvas.getContext('2d');
  function measure() {
    show.style.fontSize = '';                                                // a word too long for its space shrinks until it fits
    const room = Math.min(el.clientWidth, (el.parentElement?.clientWidth ?? 1e9) * 0.94);
    if (show.offsetWidth > room + 1) show.style.fontSize = `${(room / show.offsetWidth).toFixed(3)}em`;
    const a = box.canvas.getBoundingClientRect(), b = show.getBoundingClientRect(), k = a.width / W || 1, em = parseFloat(getComputedStyle(show).fontSize);
    h = em * CAP; dirty = true;
    chars.forEach((s, i) => { signs[i].x = (b.left - a.left) / k + s.offsetLeft; signs[i].y = (b.top - a.top) / k + s.offsetTop + (s.offsetHeight - h) / 2; });
  }

  // The color walks around the wheel the short way, so the middle letters stay bright.
  const wheel = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), hi = Math.max(r, g, b), d = hi - Math.min(r, g, b), l = hi - d / 2; return [d ? (hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 % 360 : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
  let colors = [];
  function dye() { const a = wheel(o.from), b = wheel(o.to), turn = ((b[0] - a[0] + 540) % 360) - 180; colors = signs.map((_, i) => { const t = signs.length > 1 ? i / (signs.length - 1) : 0; return [a[0] + turn * t, (a[1] + (b[1] - a[1]) * t) * 100, (a[2] + (b[2] - a[2]) * t) * 100]; }); dirty = true; }
  const ink = ([a, s, l], alpha, white = 0) => `hsla(${a.toFixed(1)},${s.toFixed(1)}%,${(l + (100 - l) * white).toFixed(1)}%,${alpha})`;

  const kick = (sign, power) => { sign.awake = true; sign.tubes.forEach(({ home, q }) => q.forEach((p, k) => { p.vx += (home[k][0] - 0.35) * h * power; p.vy += (home[k][1] - 0.5) * h * power * 1.3; })); };
  // Rubber: it follows the hand at first, then gets harder and harder to pull.
  const reach = () => { const far = Math.hypot(held.x, held.y) || 1, most = 1.5 * h * o.stretch, r = most * Math.tanh(far / most) / far; return [held.x * r, held.y * r]; };
  function step(dt) {
    signs.forEach((sign, i) => {
      if (!sign.awake) return;
      const mine = held?.sign === sign ? held : null, [gx, gy] = mine ? reach() : [0, 0];
      let busy = mine ? 1 : 0;
      for (const { home, ring, q } of sign.tubes) {
        const n = q.length;
        for (let k = 0; k < n; k++) {
          const p = q[k], a = q[k ? k - 1 : ring ? n - 2 : 0], b = q[k < n - 1 ? k + 1 : ring ? 1 : n - 1], far = mine ? (home[k][0] - mine.at[0]) ** 2 + (home[k][1] - mine.at[1]) ** 2 : 0, K = (620 - 380 * home[k][1]) * (mine ? 3 : 1), lean = mine ? 0.5 * Math.exp(-far * 4) + 0.5 * Math.exp(-far * 38) : 0, D = 4.4 / Math.max(0.15, o.bounce);
          p.ax = -K * (p.x - gx * lean) - D * p.vx + 13000 * (a.x + b.x - 2 * p.x) + 34 * (a.vx + b.vx - 2 * p.vx);
          p.ay = -K * (p.y - gy * lean) - D * p.vy + 13000 * (a.y + b.y - 2 * p.y) + 34 * (a.vy + b.vy - 2 * p.vy);
        }
        for (const p of q) { p.vx += p.ax * dt; p.vy += p.ay * dt; p.x += p.vx * dt; p.y += p.vy * dt; busy = Math.max(busy, Math.abs(p.x) + Math.abs(p.y) + (Math.abs(p.vx) + Math.abs(p.vy)) * 0.05); }
        if (ring) Object.assign(q[n - 1], q[0]);
      }
      for (const [a, b] of sign.joins) for (const key of ['x', 'y', 'vx', 'vy']) a[key] = b[key] = (a[key] + b[key]) / 2;
      if (mine) { const { p } = mine; p.x += (gx - p.x) * 0.3; p.y += (gy - p.y) * 0.3; p.vx = p.vy = 0; if (mine.ring) Object.assign(mine.ring, p); }
      if (busy < 0.06) { sign.awake = false; sign.tubes.forEach(({ q }) => q.forEach(p => { p.x = p.y = p.vx = p.vy = 0; })); }
    });
  }

  function take(sign, tube, k) {
    const last = tube.q.length - 1;
    held = { sign, p: tube.q[k], ring: tube.ring && (k === 0 || k === last) ? tube.q[last - k] : null, at: tube.home[k], home: [sign.x + tube.home[k][0] * h, sign.y + tube.home[k][1] * h], x: 0, y: 0 };
    sign.awake = true;
  }
  function letGo() {
    if (!held) return;
    const at = signs.indexOf(held.sign), { x, y } = held.p;                    // the neighbors feel it too
    signs.forEach((s, i) => { const d = Math.abs(i - at); if (d && d < 4 && s.y === held.sign.y) { s.awake = true; s.tubes.forEach(({ home, q }) => q.forEach((p, k) => { p.vx += x * (3.4 / d) * (0.4 + home[k][1]); p.vy += y * (2.2 / d); })); } });
    held = null;
  }
  // An unseen hand: takes one letter, pulls, lets go.
  function pull(i = Math.random() * signs.length | 0) {
    const sign = signs[i], tube = sign?.tubes[0];
    if (!tube || held) return;
    take(sign, tube, tube.q.length * (0.12 + Math.random() * 0.76) | 0);
    const a = Math.atan2(held.home[1] - sign.y - h / 2, (held.home[0] - sign.x - 0.4 * h) * 0.8) + (Math.random() - 0.5) * 0.7, far = h * (0.8 + Math.random() * 0.5);
    tug = { at: clock, x: Math.cos(a) * far, y: Math.sin(a) * far };
  }

  function draw() {
    c.clearRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round';
    const t = Math.max(1.6, h * 0.05 * o.thickness);
    signs.forEach((sign, i) => {
      const on = sign.on, color = colors[i], path = new Path2D(), thin = [];
      for (const { home, ring, rest, q } of sign.tubes) {
        const at = k => [sign.x + home[k][0] * h + q[k].x, sign.y + home[k][1] * h + q[k].y], n = q.length;
        let p = at(0), was = p, most = 1;
        const runs = [];
        path.moveTo(...p);
        for (let k = 1; k < n; k++) { const r = at(k), far = Math.hypot(r[0] - p[0], r[1] - p[1]) / (rest * h); path.quadraticCurveTo(p[0], p[1], (p[0] + r[0]) / 2, (p[1] + r[1]) / 2); most = Math.max(most, far); runs.push([was, p, was = [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2], far]); p = r; }
        path.lineTo(...p); if (ring) path.closePath();
        runs.push([was, p, p, 1]);
        if (most > 1.12) thin.push(runs);
      }
      c.strokeStyle = 'rgba(150,145,170,.2)'; c.lineWidth = t; c.stroke(path);
      if (on <= 0) return;
      c.globalCompositeOperation = 'lighter';
      for (let g = 0; g < 12; g++) { const u = g / 11; c.strokeStyle = ink(color, ((0.014 + 0.085 * (1 - u) ** 3) * on * o.glow).toFixed(4)); c.lineWidth = t * (1.4 + 11 * u ** 1.5); c.stroke(path); }
      c.globalCompositeOperation = 'source-over';
      for (const [white, width] of [[0, 1], [0.84, 0.46]]) {
        c.strokeStyle = ink(color, Math.min(1, on), white);
        if (!thin.length) { c.lineWidth = t * width; c.stroke(path); continue; }
        // A stretched tube gets thinner where it is stretched.
        for (const { home, q, rest } of sign.tubes) {
          const n = q.length, at = k => [sign.x + home[k][0] * h + q[k].x, sign.y + home[k][1] * h + q[k].y];
          let w = [];
          for (let k = 1; k < n; k++) { const a = at(k - 1), b = at(k); w.push(Math.min(1.08, Math.max(0.34, (rest * h / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)) ** 0.8))); }
          for (let r = 0; r < 4; r++) w = w.map((v, k) => (w[Math.max(0, k - 1)] + 2 * v + w[Math.min(w.length - 1, k + 1)]) / 4);
          for (let k = 1; k < n; k++) { c.lineWidth = t * width * w[k - 1]; c.beginPath(); c.moveTo(...at(k - 1)); c.lineTo(...at(k)); c.stroke(); }
        }
      }
    });
  }

  let begun = false;
  const run = loop(el, (t, dt) => {
    clock = t; still = !dt;
    if (still) { signs.forEach(s => { s.on = 1; s.tubes.forEach(({ q }) => q.forEach(p => { p.x = p.y = p.vx = p.vy = 0; })); }); return draw(); }
    if (!begun) { begun = true; next = 1.9 + (o.every || 0) * 0.3; }
    signs.forEach(s => {
      if (t > s.at && !s.lit) { s.lit = true; kick(s, 7); }                    // each letter jumps as it catches
      const age = t - s.at, on = !s.lit ? 0 : age < 0.09 ? 0.7 : age < 0.15 ? 0.15 : 1 + 0.5 * Math.exp(-(age - 0.15) * 5);
      if (Math.abs(on - s.on) > 0.004) { s.on = on; dirty = true; }
    });
    if (t > next) { pull(next < 3 ? Math.floor(signs.length * 0.6) : undefined); next = o.every ? t + o.every : Infinity; }
    if (tug) { const u = Math.min(1, (t - tug.at) / 0.42), e = u * u * (3 - 2 * u); if (held) { held.x = tug.x * e; held.y = tug.y * e; } if (u === 1) { tug = null; letGo(); } }
    const count = Math.max(1, Math.round(dt * 240)), moving = signs.some(s => s.awake);
    for (let k = 0; k < count; k++) step(dt / count);
    if (moving || dirty) draw();
    dirty = false;
  });

  const nearest = (x, y, far) => {
    let best = null;
    for (const sign of signs) for (const tube of sign.tubes) tube.home.forEach((p, k) => { const d = Math.hypot(sign.x + p[0] * h + tube.q[k].x - x, sign.y + p[1] * h + tube.q[k].y - y); if (d < far) { far = d; best = [sign, tube, k]; } });
    return best;
  };
  const local = (x, y) => { const b = box.canvas.getBoundingClientRect(), k = b.width / W || 1; return [(x - b.left) / k, (y - b.top) / k]; };
  const hands = grab(el, {
    find(x, y, now) {
      if (still || !o.hands) return null;
      const hit = nearest(...local(x, y), Math.max(22, h * 0.3));
      if (hit && now) { tug = null; next = Infinity; take(...hit); }
      return hit;
    },
    hold(x, y) { if (!held) return; const p = local(x, y); held.x = p[0] - held.home[0]; held.y = p[1] - held.home[1]; },
    drop() { letGo(); if (o.every) next = clock + o.every; },
    // Brushing past without pressing strums the tubes a little.
    pass(x, y, dx, dy) {
      if (still) return;
      const [px, py] = local(x, y), near = h * 0.22;
      for (const s of signs) for (const { home, q } of s.tubes) q.forEach((p, k) => { const d = Math.hypot(s.x + home[k][0] * h - px, s.y + home[k][1] * h - py); if (d < near) { s.awake = true; const f = (1 - d / near) * 9; p.vx += Math.max(-40, Math.min(40, dx)) * f; p.vy += Math.max(-40, Math.min(40, dy)) * f; } });
    },
  });
  dye(); box.size();
  document.fonts?.ready.then(() => { measure(); run.refresh(); });
  return {
    set(more) { o = { ...o, ...more }; dye(); run.refresh(); },
    replay() { held = tug = null; begun = false; signs.forEach(s => { s.lit = false; s.on = 0; }); dirty = true; run.restart(); },
    destroy() { run.stop(); hands.remove(); box.remove(); restore(); el.style.webkitTextFillColor = before; },
  };
}
