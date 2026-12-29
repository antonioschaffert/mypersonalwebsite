// Neon dogs, by Tony Schaffert. https://tonyschaffert.com/effects/neon-dogs/
// A background in one file. Nothing to install.
//
//   import neonDogs from './neon-dogs.js'
//   const fx = neonDogs(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { text: '2027', pace: 1, bounce: 1, pack: 6, glow: 1, from: '#36e4ff', middle: '#a26bff', to: '#ff5f9e', every: 5, at: null };

export default function neonDogs(el, options) {
  let o = { ...defaults, ...options }, W = 1, H = 1, dpr = 1, S = 1, F = 1, word = {}, cord = [], chars = [], ties = [], night, act = 'come', t = 0, clock = 0, slow = 1, slowTo = 1, tension = 0, tensionV = 0, pullTo = 0, hands = 0, loose = 1, step = 0, beat = 0, sparks = [], still = false, lean = 1, mouse = null, ready = false, run;
  const box = fill(el, size), c = box.canvas.getContext('2d'), layer = document.createElement('canvas'), l = layer.getContext('2d'), soft = document.createElement('canvas'), s = soft.getContext('2d'), haze = document.createElement('canvas'), z = haze.getContext('2d');
  const ruler = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, ease = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, rand = (a, b) => a + Math.random() * (b - a), hex = v => [1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16)), rgba = (k, a) => `rgba(${k.map(v => v | 0)},${a})`;
  const tint = u => { const [a, b, d] = [o.from, o.middle, o.to].map(hex), [p, q, k] = u < 0.5 ? [a, b, u * 2] : [b, d, u * 2 - 1]; return p.map((v, i) => lerp(v, q[i], k)); };
  const blue = dogs.make('blue'), hacker = dogs.make('hacker'), pullers = [blue, hacker], ORDER = ['corgi', 'poodle', 'frenchie', 'dalmatian', 'dachshund', 'chihuahua', 'husky'];
  const pack = ORDER.map((kind, i) => Object.assign(dogs.make(kind), { i, state: 'away', t: 0, vy: 0, from: i % 2 ? 1 : -1, on: 0, trick: 0 }));
  blue.turn(1, true); hacker.turn(-1, true);

  // The cord is one row of points. Some of them make up the letters; the ones between are left dark, like the painted-over parts of a real neon tube.
  function lay() {
    const known = [...String(o.text).normalize('NFD').toUpperCase()].filter(ch => TUBES[ch] || ch === ' ').slice(0, 9), text = known.some(ch => TUBES[ch]) ? known : [...'2027'], old = cord; let x = 0; cord = []; chars = []; ties = [];
    const put = (px, py, k) => cord.push({ gx: px, gy: py, k, x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, tx: 0, ty: 0 }), bridge = (a, b, n) => { for (let i = 1; i < n; i++) { const u = i / n; put(lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * 5, -1); } };
    let last = null;
    text.forEach((ch, k) => {
      const [w, path] = TUBES[ch] || [34, '']; chars.push({ ch, x: x + w / 2, w, up: 0, v: 0, lit: 0, flash: 0, start: cord.length });
      for (const d of path.split(/(?=M)/).filter(Boolean)) {
        ruler.setAttribute('d', d); const long = ruler.getTotalLength(), n = Math.max(3, Math.round(long / 4.2)), pts = Array.from({ length: n + 1 }, (_, i) => { const p = ruler.getPointAtLength(long * i / n); return [p.x + x, p.y]; });
        if (last) bridge(last, pts[0], Math.max(3, Math.round(Math.hypot(pts[0][0] - last[0], pts[0][1] - last[1]) / 7))); else for (let i = 0; i < 16; i++) put(0, 0, -2);
        const start = cord.length; pts.forEach(p => put(p[0], p[1], k)); last = pts.at(-1);
        for (const end of [start, cord.length - 1]) { let best = null, reach = 5; for (let i = chars[k].start; i < cord.length; i++) { const v = Math.hypot(cord[i].gx - cord[end].gx, cord[i].gy - cord[end].gy); if (cord[i].k === k && Math.abs(i - end) > 6 && v < reach) { reach = v; best = i; } } if (best !== null) ties.push([cord[end], cord[best]]); }
      }
      x += w + 24;
    });
    for (let i = 0; i < 16; i++) put(0, 0, -3); word.wide = Math.max(60, x - 24);
    if (old.length) cord.forEach((p, i) => { const q = old[Math.min(old.length - 1, Math.round(i / cord.length * old.length))]; p.x = q.x; p.y = q.y; });
    if (W > 1) size(W, H, dpr, true);
  }
  function size(w, h, ratio, keep) {
    W = w; H = h; dpr = ratio; const upright = W < H * 0.9; if (!word.wide) return;
    S = upright ? Math.min(W * 0.31 / 110, H * 0.155 / 110) : Math.min(W * 0.155 / 110, H * 0.235 / 110); F = Math.round(H * (upright ? 0.775 : 0.83));
    const base = F - (upright ? 138 : 112) * S, room = upright ? W * 0.78 : Math.min(W * 0.62, W - 330 * S), tall = Math.min(room / word.wide * 100, Math.max(40, base - H * (upright ? 0.2 : 0.32)), 230 * S);
    lean = upright ? 0.3 : 1; Object.assign(word, { tall, base, x: W / 2 - word.wide * tall / 200 }); chars.forEach(k => { k.px = word.x + k.x * tall / 100; });
    blue.home = upright ? Math.max(86 * S, W * 0.5 - 150 * S) : Math.max(124 * S, word.x - 72 * S); hacker.home = W - blue.home;
    for (const d of [...pullers, ...pack]) { d.S = S; d.floor = F + (d.i === undefined ? 0 : upright ? 22 * S : 9 * S); }
    if (!ready) { blue.x = -90 * S; hacker.x = W + 90 * S; pack.forEach(d => { d.x = d.from < 0 ? -120 * S : W + 120 * S; }); }
    for (const [cv, k] of [[layer, dpr], [soft, dpr / 3], [haze, dpr / 12]]) { cv.width = Math.ceil(W * k); cv.height = Math.ceil(H * k); }
    paintNight(); if (!keep || !ready) { goal(); cord.forEach(p => { p.x = p.tx; p.y = p.ty; p.vx = p.vy = 0; }); } ready = true; run?.refresh();
  }
  function paintNight() {
    night = Object.assign(document.createElement('canvas'), { width: box.canvas.width, height: box.canvas.height }); const g = night.getContext('2d'); g.scale(dpr, dpr);
    const sky = g.createLinearGradient(0, 0, 0, F); sky.addColorStop(0, '#04030b'); sky.addColorStop(0.6, '#0a0720'); sky.addColorStop(1, '#1a0f3a'); g.fillStyle = sky; g.fillRect(0, 0, W, F);
    const wet = g.createLinearGradient(0, F, 0, H); wet.addColorStop(0, '#120a2b'); wet.addColorStop(0.35, '#080516'); wet.addColorStop(1, '#030208'); g.fillStyle = wet; g.fillRect(0, F, W, H - F);
    let seed = 11; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647; for (let i = 0; i < W * F / 5200; i++) { const r = 0.4 + dice() ** 3 * 1.3, y = dice() ** 1.5 * F * 0.94; g.fillStyle = `rgba(${dice() < 0.3 ? '255,214,240' : '206,222,255'},${(0.15 + dice() * 0.6) * (1 - y / F * 0.7)})`; g.beginPath(); g.arc(dice() * W, y, r, 0, 7); g.fill(); }
    const edge = g.createLinearGradient(0, 0, W, 0); [0, 0.5, 1].forEach(u => edge.addColorStop(u, rgba(tint(u), 0.34))); g.fillStyle = edge; g.fillRect(0, F - 0.6, W, 1.2);
  }

  // Where every point wants to be: in a loose heap on the ground, or up in the number, stretched by how hard they pull.
  function goal() {
    const n = cord.length, k = word.tall / 100, wide = 1 + 0.1 * tension, high = 1 - 0.09 * tension, a = hold(blue), b = hold(hacker), mid = W / 2;
    cord.forEach((p, i) => {
      const u = i / (n - 1), fx = lerp(a[0], b[0], u) + Math.cos(i * 0.33) * 20 * S * Math.min(1, u * 8, (1 - u) * 8), fy = F + (4 + Math.sin(i * 0.33 + 0.4) * 6) * S; let gx, gy, up;
      if (p.k >= -1) { const ch = p.k >= 0 ? chars[p.k] : chars.reduce((m, q) => Math.abs(q.x - p.gx) < Math.abs(m.x - p.gx) ? q : m, chars[0]); up = ch.up; gx = mid + (word.x + p.gx * k - mid) * wide; gy = word.base - (100 - p.gy) * k * high; }
      else { const lead = p.k === -2, end = lead ? cord[16] : cord[n - 17], v = lead ? i / 16 : (n - 1 - i) / 16, from = lead ? a : b, ex = mid + (word.x + end.gx * k - mid) * wide, ey = word.base - (100 - end.gy) * k * high; up = (lead ? chars[0] : chars.at(-1)).up; gx = lerp(from[0], ex, v); gy = lerp(from[1], ey, v) + Math.sin(v * Math.PI) * (16 - 14 * clamp(tension, 0, 1)) * S; }
      const lift = Math.max(0, up); p.tx = lerp(fx, gx, lift); p.ty = lerp(fy, gy, up);
    });
  }
  // The end of the cord: on the ground, or in a dog's mouth
  function hold(d) { const m = d.mouth(), down = [d.home + d.face * 46 * S, F + 5 * S], h = d === hacker ? hands * loose : hands; return [lerp(down[0], m[0], h), lerp(down[1], m[1], h)]; }

  function move(dt) {
    goal(); const n = cord.length, K = 150, D = 4.4 / Math.max(0.3, o.bounce), J = 1900;
    for (let i = 0; i < n; i++) {
      const p = cord[i], a = cord[i - 1] || p, b = cord[i + 1] || p, dx = p.x - p.tx, dy = p.y - p.ty, floppy = p.k < 0 ? 0.45 : 1;
      p.ax = -K * floppy * dx - D * p.vx + J * (a.x - a.tx + b.x - b.tx - 2 * dx) + 5 * (a.vx + b.vx - 2 * p.vx); p.ay = -K * floppy * dy - D * p.vy + J * (a.y - a.ty + b.y - b.ty - 2 * dy) + 5 * (a.vy + b.vy - 2 * p.vy);
    }
    for (const p of cord) { p.vx += p.ax * dt; p.vy += p.ay * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > F + 14 * S) { p.y = F + 14 * S; p.vy *= -0.3; } }
    for (const [a, b] of ties) for (const v of ['x', 'y', 'vx', 'vy']) a[v] = b[v] = (a[v] + b[v]) / 2;
    if (hands > 0.5) { const m = blue.mouth(), q = hacker.mouth(); Object.assign(cord[0], { x: m[0], y: m[1] }); if (loose > 0.5) Object.assign(cord[n - 1], { x: q[0], y: q[1] }); }
  }
  const push = (x, y, power, r) => { for (const p of cord) { const u = ((p.x - x) / r) ** 2 + ((p.y - y) / (r * 1.6)) ** 2; if (u < 4) p.vy += power * Math.exp(-u); } };
  const top = x => { let y = 1e9; for (const p of cord) if (p.k >= 0 && Math.abs(p.x - x) < 11 * S) y = Math.min(y, p.y); return y < 1e8 ? y : null; };
  function burst(x, y, col, n = 16, v = 150) { if (sparks.length < 260) for (let i = 0; i < n; i++) { const a = rand(0, 6.283), q = v * S * rand(0.3, 1); sparks.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 60 * S, life: rand(0.6, 1.5), age: 0, col }); } }
  const heave = v => { tensionV += v; for (const d of pullers) { d.thud(-0.9 * v / 5); d.stretch(0.55 * v / 5); } };
  const go = name => { act = name; t = 0; step = 0; };

  // The story: they trot in, bow, pick up the cord, pull three times, and the third time the number springs up.
  function direct(dt) {
    t += dt; for (const d of pullers) Object.assign(d, { pose: {}, happy: 0.6, perk: 0.3, open: 0, eyes: 0, look: 0 }); slowTo = 1; let lift = 0, sag = 0; const reach = (d, x, v) => { const w = clamp((x - d.x) * 5, -v * S, v * S); d.vx += (w - d.vx) * Math.min(1, dt * 9); };
    if (o.at !== null) { hands = Math.min(1, hands + dt * 2); loose = 1; pullTo = 0.15 + 0.5 * o.at; lift = o.at; for (const d of pullers) { reach(d, d.home + d.face * -8 * S * o.at, 300); d.pose = { tug: ease(o.at * 3) }; d.happy = 1; } party(dt, o.at > 0.97); }
    else if (act === 'come') { hands = 0; loose = 1; pullTo = 0; for (const d of pullers) { reach(d, d.home, 330); d.perk = 1; d.open = 0.3; } if (t > 0.6 && Math.abs(blue.x - blue.home) < 3 * S && Math.abs(hacker.x - hacker.home) < 3 * S) go('bow'); if (t > 5) go('bow'); }
    else if (act === 'bow') { for (const d of pullers) { d.vx *= 0.8; d.happy = 1; d.pose = t < 0.95 ? { bow: 1 } : { pick: 1 }; d.eyes = t < 0.95 ? 2 : 0; } if (t > 1.2) hands = Math.min(1, hands + dt * 6); if (t > 1.5) go('pull'); }
    else if (act === 'pull') {
      hands = 1; const at = [0.25, 1.35, 2.55], n = at.filter(v => t > v).length; if (n > step) { step = n; heave([2.2, 3.4, 7][n - 1]); }
      const since = t - (at[step - 1] ?? 0), hard = step ? Math.exp(-since * 1.6) : 0; pullTo = [0, 0.3, 0.5, 0.75][step]; lift = [0, 0.2, 0.46, 1][step]; sag = step < 3 ? 1 - ease((since - 0.34) / 0.5) * 0.5 : 1; lift *= sag;
      for (const d of pullers) { d.pose = { tug: 0.55 + 0.45 * hard + step * 0.1 }; d.happy = 0.8; d.eyes = hard > 0.5 && step < 3 ? 1 : 0; d.look = -0.12 * hard; reach(d, d.home - d.face * (6 + step * 5 + hard * 9) * S * lean, 260); }
      if (step === 3) { slowTo = since < 1.5 ? 0.42 : 1; if (since > 1.7) go('party'); }
    }
    else if (act === 'party') {
      hands = 1; lift = 1; beat += dt; if (beat > 1.25) { beat = 0; heave(2.1); } pullTo = 0.32 + 0.3 * Math.sin(clock * 2.5); for (const d of pullers) { d.pose = { tug: 0.8 + 0.2 * Math.sin(clock * 5) }; d.happy = 1; d.eyes = beat < 0.4 ? 2 : 0; reach(d, d.home - d.face * (20 + 8 * Math.sin(clock * 2.5)) * S * lean, 200); } party(dt, true); if (t > 5 + o.every) { go('snap'); loose = 0; tensionV -= 6; heaveOff(); }
    }
    else if (act === 'snap') {                                             // Hacker lets go: the cord flies home, and Blue sits down, surprised
      slowTo = t < 0.9 ? 0.5 : 1; pullTo = 0; hacker.pose = t < 1.6 ? { dance: 1 } : { bow: 0.5 }; hacker.open = 0.9; hacker.happy = 1; hacker.vx *= 0.85; hacker.perk = 1; blue.pose = t < 1.5 ? { back: 1 } : { sit: 1 }; blue.eyes = t < 1.3 ? 1 : 0; reach(blue, blue.home - 26 * S * lean * Math.exp(-t), 260); hands = t > 0.8 ? Math.max(0, hands - dt * 3) : 1; party(dt, false); if (t > 3.2) { go('bow'); hands = 0; loose = 1; }
    }
    if (o.at === null && act !== 'party' && act !== 'snap' && !(act === 'pull' && step === 3 && t > 3.5)) party(dt, act === 'pull' && step === 3 && t > 3.1);
    chars.forEach((k, i) => {
      const late = act === 'pull' && step === 3 ? (t - 2.55) - i * 0.05 : 1, want = late > 0 ? lift : 0.34, down = act === 'snap' ? 60 : 105; k.v += (want - k.up) * down * dt - k.v * (act === 'snap' ? 7 : 7.5 / Math.max(0.3, o.bounce)) * dt; k.up = clamp(k.up + k.v * dt, -0.05, 1.32); const lit = k.up > 0.93 ? 1 : k.up < 0.6 ? 0 : k.on; if (lit && !k.on) { k.flash = 1; burst(k.px, word.base - word.tall * 0.5, tint(chars.length > 1 ? i / (chars.length - 1) : 0.3), 22, 210); } k.on = lit; k.lit += ((k.on ? 1 : 0) - k.lit) * (1 - Math.exp(-dt * (k.on ? 14 : 5))); k.flash *= Math.exp(-dt * 3.2);
    });
    tensionV += (pullTo - tension) * 130 * dt - tensionV * 3.6 / Math.max(0.3, o.bounce) * dt; tension = clamp(tension + tensionV * dt, -1, 1.35);
    for (const d of pullers) d.x += d.vx * dt;
  }
  const heaveOff = () => { blue.thud(3.4); blue.stretch(1.2); for (const p of cord) p.vx += rand(-120, 40) * S; };

  // The pack: run in, jump on the number, and use it as a trampoline. Whoever has no letter bounces on the floor.
  function party(dt, on) {
    const g = 860 * S, count = Math.min(pack.length, Math.round(o.pack)), fits = Math.max(1, Math.min(chars.length, Math.floor(word.wide * word.tall / 100 / (60 * S)))), seats = chars.filter(k => k.ch.trim()), rows = Math.min(fits, seats.length);
    pack.forEach((d, j) => {
      const mine = j < rows ? seats[Math.round((j + 0.5) / rows * seats.length - 0.5)] : null, spare = j - rows, away = d.from < 0 ? -130 * S : W + 130 * S, spot = mine ? mine.px : W / 2 + (spare - (Math.max(1, count - rows) - 1) / 2) * 92 * S, run = v => { d.vx += (v - d.vx) * Math.min(1, dt * 7); };
      d.t += dt; Object.assign(d, { pose: {}, happy: 0.8, perk: 0.4, open: 0, eyes: 0 }); const inn = on && j < count;
      if (d.state === 'away') { d.vx = 0; d.x = away; d.up = 0; if (inn && d.t > 0.2 + j * 0.32) { d.state = 'run'; d.t = 0; d.turn(-d.from, true); } if (!inn) d.t = 0; }
      else if (d.state === 'run') { const jump = mine ? spot + d.from * 105 * S : spot, left = (jump - d.x) * -d.from; d.turn(-d.from); run(-d.from * 330 * S); d.open = 0.4; if (!inn) d.state = 'leave'; else if (left <= 0) { if (mine) leapTo(d, spot, word.base - word.tall, 34); else { d.state = 'hop'; d.vy = 0; d.vx = 0; } } }
      else if (d.state === 'fly') {
        d.vy -= g * dt; d.up += d.vy * dt; d.pose = { tuck: 1 }; d.open = 0.9; d.eyes = d.vy > 0 ? 2 : 0; if (d.trick) d.roll = -d.trick * 6.283 * ease((d.t - 0.06) / (d.air * 0.86)); if (mine) d.vx += ((spot - d.x) * 3.2 - d.vx) * Math.min(1, dt * (d.first ? 0 : 4));
        const y = mine && inn ? top(d.x) : null, floor = d.floor - d.up; if (y !== null && d.vy < 0 && floor >= y - 1 && floor < y + 70 * S) { d.state = 'ride'; d.t = 0; d.roll = d.trick = 0; d.first = false; const hit = clamp(-d.vy / S / 330, 0.4, 1.4) * Math.sqrt(d.breed.size); push(d.x, y, 560 * S * hit, 34 * S); d.thud(3.6 * hit); if (Math.random() < 0.5) burst(d.x, y, tint(d.x / W), 6, 90); }
        else if (d.up <= 0) { d.up = 0; d.roll = d.trick = 0; d.thud(4); d.vy = 0; d.state = inn ? 'hop' : 'leave'; d.t = 0; if (mine && inn) d.state = 'run'; }
      }
      else if (d.state === 'ride') { const y = top(d.x) ?? word.base - word.tall; d.up += (d.floor - y - d.up) * Math.min(1, dt * 40); d.vx *= Math.exp(-dt * 9); d.eyes = 2; if (!inn) { d.state = 'fly'; d.vy = 120 * S; d.first = true; d.vx = rand(-60, 60) * S; d.air = 1; } else if (d.t > 0.2) { const h = rand(24, 46) * o.bounce; push(d.x, y, 150 * S, 34 * S); leapTo(d, spot + rand(-6, 6) * S, d.floor - d.up, Math.max(16, h)); d.first = false; if (Math.random() < 0.26) d.trick = Math.random() < 0.5 ? 1 : -1; if (Math.random() < 0.3) d.turn(-d.face); } }
      else if (d.state === 'hop') { d.vx += ((spot - d.x) * 4 - d.vx) * Math.min(1, dt * 6); if (d.up <= 0 && d.t > 0.24) { d.vy = Math.sqrt(2 * g * rand(14, 34) * S * o.bounce); d.up = 0.01; d.thud(-2.4); if (Math.random() < 0.25) d.turn(-d.face); } if (d.up > 0) { d.vy -= g * dt; d.up += d.vy * dt; if (d.up <= 0) { d.up = 0; d.t = 0; d.thud(3); if (!inn) d.state = 'leave'; } } else if (!inn) d.state = 'leave'; d.pose = d.up > 0 ? { tuck: 0.9 } : { dance: 0.5 }; d.open = 0.7; if (d.up > 0) d.vx *= 0.99; }
      else if (d.state === 'leave') { d.up = Math.max(0, d.up); d.roll = 0; d.turn(d.from); if (d.t > 0.5) run(d.from * 300 * S); else { d.vx *= 0.9; d.pose = { sit: 0.7 }; } if (inn) { d.state = 'run'; } else if ((d.x - away) * d.from > 0) { d.state = 'away'; d.t = 0; } }
      d.x += d.vx * dt;
    });
  }
  function leapTo(d, x, y, over) { const g = 860 * S, now = d.floor - d.up, peak = Math.min(now, y) - over * S, v = Math.sqrt(2 * g * (now - peak)), T = v / g + Math.sqrt(2 * (y - peak) / g); Object.assign(d, { state: 'fly', t: 0, vy: v, vx: (x - d.x) / T, air: T, first: true }); d.thud(-3); }

  const act1 = dt => { slow += (slowTo - slow) * Math.min(1, dt * 7); const h = dt * o.pace * slow; clock += h; const n = Math.max(1, Math.ceil(h / 0.0085)); direct(h); for (let i = 0; i < n; i++) move(h / n); for (const d of [...pullers, ...pack]) if (d.state !== 'away') d.step(h); sparks = sparks.filter(p => { p.age += h; p.vy += 210 * S * h; p.vx *= 1 - 1.4 * h; p.vy *= 1 - 1.4 * h; p.x += p.vx * h; p.y += p.vy * h; if (p.y > F) { p.y = F; p.vy *= -0.5; } return p.age < p.life; }); };

  function tube(ctx, from, to) { ctx.beginPath(); ctx.moveTo(cord[from].x, cord[from].y); for (let i = from + 1; i < to; i++) { const p = cord[i], q = cord[i + 1]; ctx.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2); } ctx.lineTo(cord[to].x, cord[to].y); }
  function drawCord() {
    const th = Math.max(2, Math.min(word.tall * 0.052, 7.5 * S)), n = cord.length; l.lineCap = l.lineJoin = 'round';
    tube(l, 0, n - 1); l.strokeStyle = '#07050f'; l.lineWidth = th * 0.9 + 2; l.stroke(); l.strokeStyle = 'rgba(150,136,214,.5)'; l.lineWidth = Math.max(1.2, th * 0.34); l.stroke();
    for (let i = 0; i < n;) {
      if (cord[i].k < 0) { i++; continue; } let j = i; while (j + 1 < n && cord[j + 1].k === cord[i].k) j++; const k = chars[cord[i].k], u = chars.length > 1 ? cord[i].k / (chars.length - 1) : 0.3, a = tint(clamp(u - 0.09, 0, 1)), b = tint(clamp(u + 0.09, 0, 1)), g = l.createLinearGradient(k.px - 40 * S, word.base - word.tall, k.px + 40 * S, word.base), on = k.lit, hot = (v, m) => v.map(q => lerp(q, 255, m));
      const paint = (wd, m, al) => { const g2 = l.createLinearGradient(k.px - 40 * S, word.base - word.tall, k.px + 40 * S, word.base); g2.addColorStop(0, rgba(hot(a, m), al)); g2.addColorStop(1, rgba(hot(b, m), al)); l.strokeStyle = g2; l.lineWidth = wd; l.stroke(); }; tube(l, i, j); l.strokeStyle = '#07050f'; l.lineWidth = th + 3; l.stroke();
      paint(th, 0, 0.35 + 0.65 * on); if (on > 0.02) { paint(th * 2.6, 0, 0.13 * on); paint(th * 0.5, 0.72 + k.flash * 0.28, on); } i = j + 1;
    }
  }
  function draw(time, dt) {
    if (!ready || W < 2) return;
    if (!dt) { if (!still) { still = true; settle(); } } else { still = false; act1(dt); }
    l.setTransform(dpr, 0, 0, dpr, 0, 0); l.clearRect(0, 0, W, H); const riders = pack.filter(d => d.state !== 'away' && (d.up > 40 * S || d.state === 'fly' || d.state === 'ride')), front = pack.filter(d => d.state !== 'away' && !riders.includes(d));
    for (const d of riders) d.draw(l); drawCord(); for (const d of pullers) d.draw(l); for (const d of front) d.draw(l);
    l.globalCompositeOperation = 'lighter'; for (const p of sparks) { const a = 1 - p.age / p.life; l.fillStyle = rgba(p.col, a); l.beginPath(); l.arc(p.x, p.y, Math.max(0.8, 1.7 * S) * (0.4 + a * 0.6), 0, 7); l.fill(); } l.globalCompositeOperation = 'source-over';
    // a small soft copy for the wet floor, and a smaller one for the glow
    s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, soft.width, soft.height); s.imageSmoothingQuality = 'medium'; s.drawImage(layer, 0, 0, soft.width, soft.height); z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, haze.width, haze.height); z.imageSmoothingQuality = 'medium'; z.drawImage(soft, 0, 0, haze.width, haze.height);
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.drawImage(night, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.imageSmoothingQuality = 'medium';
    c.globalCompositeOperation = 'lighter'; const lit = chars.reduce((v, k) => v + k.lit + k.flash, 0) / Math.max(1, chars.length), floorLight = c.createRadialGradient(W / 2, 0, 0, W / 2, 0, W * 0.5); floorLight.addColorStop(0, rgba(tint(0.5), 0.2 * lit * o.glow)); floorLight.addColorStop(1, rgba(tint(0.5), 0)); c.save(); c.translate(0, F); c.scale(1, 0.2); c.fillStyle = floorLight; c.fillRect(0, -W / 2, W, W); c.restore();
    c.save(); c.beginPath(); c.rect(0, F, W, H - F); c.clip(); c.translate(0, F); c.scale(1, -0.62); c.translate(0, -F); for (let i = -3; i <= 3; i++) { c.globalAlpha = 0.13 - Math.abs(i) * 0.022; c.drawImage(layer, i * 0.35, i * 2.2 * S, W, H); } c.restore();
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.drawImage(layer, 0, 0, W, H); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.34 * o.glow; c.drawImage(soft, 0, 0, W, H); c.globalAlpha = 0.72 * o.glow; c.drawImage(haze, 0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
  // One still picture for visitors who prefer less motion: the number is up, and everyone is on it.
  function settle() { const keep = o.every; o.every = 60; for (let i = 0; i < 620; i++) act1(1 / 60); o.every = keep; }
  const near = e => { const b = box.canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  const onMove = e => { const [x, y] = near(e); if (mouse && e.pointerType === 'mouse') { const vx = clamp(x - mouse[0], -40, 40), vy = clamp(y - mouse[1], -40, 40); for (const p of cord) { const d = Math.hypot(p.x - x, p.y - y) / (34 * S); if (d < 1.6) { p.vx += vx * 9 * Math.exp(-d * d * 2); p.vy += vy * 9 * Math.exp(-d * d * 2); } } } mouse = [x, y]; };
  const onClick = () => { if (still) return; if (act === 'party' || o.at !== null) { heave(7); for (const d of pack) if (d.state === 'ride' || d.state === 'hop') { leapTo(d, d.x, d.floor - d.up, 96); d.first = false; d.trick = Math.random() < 0.5 ? 1 : -1; } for (const k of chars) { k.flash = 1; k.v += 1.4; } } else if (act === 'come' || act === 'bow') { go('pull'); t = 0.1; hands = 1; } else if (act === 'pull' && step < 3) { t = 2.55; } };
  el.addEventListener('pointermove', onMove); el.addEventListener('click', onClick); lay(); run = loop(el, draw, 1);
  return {
    set(next) { const text = o.text; o = { ...o, ...next }; if (o.text !== text) { lay(); if (still) { goal(); cord.forEach(p => { p.x = p.tx; p.y = p.ty; }); } else if (act === 'party' || act === 'snap') { go('pull'); chars.forEach(k => { k.up = 0; }); } } else if (ready) paintNight(); run.refresh(); },
    replay() { go('pull'); chars.forEach(k => { k.v = -4; }); },
    destroy() { run.stop(); el.removeEventListener('pointermove', onMove); el.removeEventListener('click', onClick); box.remove(); },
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

// A small alphabet of single lines, on a grid where a capital is 100 tall: [width, path].
const O = 'M31 0C52 0 59 22 59 50C59 78 52 100 31 100C10 100 3 78 3 50C3 22 10 0 31 0', C = 'M58 20C50 5 41 0 31 0C10 0 3 22 3 50C3 78 10 100 31 100C41 100 50 95 58 80', P = 'M6 100V0H32C64 0 64 54 32 54H6';
const TUBES = {
  A: [62, 'M3 100L31 0L59 100M13 66H49'], B: [63, 'M6 47H32C60 47 60 0 32 0H6V100H34C70 100 70 47 34 47'], C: [61, C], D: [62, 'M6 0V100H26C50 100 59 78 59 50C59 22 50 0 26 0H6'],
  E: [58, 'M56 0H6V100H57M6 48H48'], F: [57, 'M56 0H6V100M6 48H46'], G: [62, 'M58 20C50 5 41 0 31 0C10 0 3 22 3 50C3 78 10 100 31 100C50 100 59 86 59 56H36'], H: [62, 'M6 0V100M56 0V100M6 48H56'],
  I: [12, 'M6 0V100'], J: [56, 'M50 0V70C50 90 42 100 26 100C12 100 4 90 3 74'], K: [60, 'M6 0V100M56 0L6 58M25 36L58 100'], L: [56, 'M6 0V100H54'],
  M: [76, 'M5 100V0L38 62L71 0V100'], N: [62, 'M6 100V0L56 100V0'], O: [62, O], P: [59, P], Q: [64, O + 'M38 74L61 106'], R: [61, P + 'M32 54L58 100'],
  S: [61, 'M56 18C50 5 42 0 31 0C14 0 5 10 5 24C5 40 16 45 31 49C46 53 58 59 58 75C58 90 47 100 31 100C17 100 8 94 3 80'], T: [62, 'M2 0H60M31 0V100'], U: [62, 'M6 0V66C6 90 15 100 31 100C47 100 56 90 56 66V0'],
  V: [62, 'M3 0L31 100L59 0'], W: [82, 'M3 0L22 100L41 22L60 100L79 0'], X: [62, 'M5 0L57 100M57 0L5 100'], Y: [62, 'M3 0L31 48L59 0M31 48V100'], Z: [62, 'M5 0H57L4 100H58'],
  0: [62, O], 1: [36, 'M8 18L30 0V100'], 2: [62, 'M3 27C4 10 15 0 31 0C47 0 58 11 58 28C58 52 20 70 3 100H60'], 3: [61, 'M6 14C13 3 22 0 30 0C46 0 54 10 54 24C54 40 42 47 24 47C46 47 58 56 58 74C58 90 46 100 30 100C16 100 8 94 3 82'],
  4: [62, 'M46 100V0L3 70H60'], 5: [61, 'M54 0H12L8 44C16 38 22 36 31 36C48 36 58 48 58 67C58 88 46 100 29 100C16 100 8 94 3 83'], 6: [62, 'M50 0C26 10 3 36 3 69C3 88 14 100 31 100C48 100 59 88 59 69C59 50 48 40 31 40C17 40 7 48 4 61'],
  7: [62, 'M2 0H60C42 30 25 62 21 100'], 8: [62, 'M31 47C14 47 7 36 7 24C7 9 16 0 31 0C46 0 55 9 55 24C55 36 48 47 31 47C12 47 3 58 3 73C3 90 14 100 31 100C48 100 59 90 59 73C59 58 50 47 31 47'], 9: [62, 'M12 100C36 90 59 64 59 31C59 12 48 0 31 0C14 0 3 12 3 31C3 50 14 60 31 60C45 60 55 52 58 39'],
  '.': [12, 'M6 95V100'], ',': [14, 'M9 94C10 104 7 110 3 114'], '!': [12, 'M6 0V68M6 95V100'], '?': [56, 'M4 20C8 6 17 0 28 0C44 0 53 10 53 24C53 44 28 46 28 70M28 95V100'], "'": [12, 'M6 0V20'], '"': [28, 'M6 0V20M22 0V20'],
  '-': [44, 'M4 50H40'], '+': [54, 'M27 27V75M3 51H51'], '=': [54, 'M3 40H51M3 62H51'], '/': [46, 'M3 104L43 -4'], ':': [12, 'M6 34V39M6 90V95'], '#': [66, 'M22 4L14 96M50 4L42 96M4 34H62M2 66H60'], '&': [68, 'M64 100L16 30C6 14 14 0 28 0C44 0 50 18 36 32C22 45 3 52 3 74C3 90 14 100 28 100C48 100 58 80 60 56'],
  '(': [26, 'M22 -4C0 26 0 74 22 104'], ')': [26, 'M4 -4C26 26 26 74 4 104'], '♥': [84, 'M42 98C16 74 3 54 3 30C3 12 13 2 24 2C33 2 39 8 42 20C45 8 51 2 60 2C71 2 81 12 81 30C81 54 68 74 42 98'],
};
TUBES['’'] = TUBES["'"]; TUBES['❤'] = TUBES['♥'];
// Accents, drawn over the middle of the letter below them.
const MARKS = { '\u0301': 'M-6 -14L9 -28', '\u0300': 'M6 -14L-9 -28', '\u0302': 'M-13 -14L0 -28L13 -14', '\u0303': 'M-16 -16C-9 -30 9 -8 16 -22', '\u0308': 'M-10 -20V-17M10 -20V-17', '\u0327': 'M0 100C12 106 8 120 -7 117' };

// Neon dogs of many breeds on one posable skeleton. Drawn facing right, about 100 units tall, with the ground at 104.
const dogs = (() => {
  const TAU = Math.PI * 2, G = 104, MID = 86, NIGHT = '#07050f';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
  // leg: how long the legs are. long: extra body. body, neck, limb: how thick. nose: length of the snout.
  const BREEDS = {
    blue: { line: ['#37dcf5'], mark: '#ffc63b', body: [13, 15.2], neck: 11.5, limb: 1, ear: 'flop', tail: 'plume' },
    hacker: { line: ['#78f5f5', '#4fb4f8', '#5b7bff', '#8f5bff', '#c24cf5', '#f04ce0', '#ff5f8a', '#ff8a4c'], mark: '#f3f1ff', collar: '#f2c63b', body: [12.2, 14.6], neck: 10.6, limb: 0.94, ear: 'fold', tail: 'curl' },
    dachshund: { line: ['#ff7a3c', '#ffb347'], mark: '#ffe2ad', collar: '#37dcf5', size: 0.84, leg: 0.42, long: 15, body: [11, 12.4], neck: 9, limb: 0.95, head: 0.94, nose: 1.25, ear: 'flop', earLong: 1.12, tail: 'whip' },
    poodle: { line: ['#ff5fb0', '#ff9ad5'], mark: '#ffd9ef', size: 0.88, leg: 1.08, long: -4, body: [9.5, 12], neck: 8, limb: 0.66, nose: 1.15, ear: 'puff', tail: 'pom', puffs: true },
    corgi: { line: ['#ffb02e', '#ffd766'], mark: '#fff3d1', collar: '#ff5f8a', size: 0.86, leg: 0.5, long: 6, body: [13.6, 14.8], neck: 11.4, limb: 1, nose: 0.92, ear: 'point', earLong: 1.2, tail: 'stub', bib: true },
    frenchie: { line: ['#9d6bff', '#c78bff'], mark: '#eadcff', collar: '#ffc63b', size: 0.8, leg: 0.6, long: -4, body: [13.4, 17.4], neck: 14.4, limb: 1.2, head: 1.24, nose: 0.24, ear: 'bat', earLong: 0.7, tail: 'stub', bib: true },
    dalmatian: { line: ['#dfeaff', '#ffffff'], mark: '#9fc0ff', collar: '#ff4d5e', size: 0.96, leg: 1.04, body: [11.4, 14], neck: 9.8, limb: 0.9, ear: 'flop', earLong: 0.82, tail: 'whip', spots: true },
    husky: { line: ['#4f86ff', '#7db4ff'], mark: '#e8f1ff', size: 0.98, body: [13.4, 15.8], neck: 12.4, limb: 1.05, ear: 'point', tail: 'curl', mask: true, bib: true },
    chihuahua: { line: ['#46f0a0', '#a8ff8a'], mark: '#e4ffd9', collar: '#f04ce0', size: 0.56, leg: 0.92, long: -5, body: [10, 12], neck: 8, limb: 0.72, head: 1.32, nose: 0.62, ear: 'bat', earLong: 1.2, tail: 'whip' },
  };
  const ik = (ax, ay, bx, by, l1, l2, dir) => { const d = clamp(Math.hypot(bx - ax, by - ay), 1, l1 + l2 - 0.05), a = Math.atan2(by - ay, bx - ax) + Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * dir; return [ax + Math.cos(a) * l1, ay + Math.sin(a) * l1]; };
  const hindTo = (hip, paw) => { const hk = [paw[0] - 6, paw[1] - 10.5]; return [hip, ik(...hip, ...hk, 16, 15, -1), hk, paw]; };
  const foreTo = (sh, paw) => { const wr = [paw[0] - 2.4, paw[1] - 7]; return [sh, ik(...sh, ...wr, 14, 13.5, 1), wr, paw]; };
  // Joints: rump, chest, neck, head, tail, then the angle of the tail and of the head, then four legs.
  const POSE = {
    sit: { R: [57, 86], C: [81, 65], N: [87, 53], H: [101, 33], T: [46, 92], ta: Math.PI + 0.1, ha: 0.1, hind: [[59, 88], [76, 86], [63, 98], [78, 100.6]], hindF: [[62, 88], [80, 87], [67, 98], [83, 100.6]], front: [[85, 70], [85, 84], [87.5, 94], [91, 100.6]], frontF: [[89, 70], [90, 84], [93, 94], [97, 100.6]] },
    bow: { R: [50, 60], C: [82, 85], N: [94, 82], H: [108, 72], T: [40, 52], ta: Math.PI + 1, ha: -0.12, front: [[86, 89], [90, 97.5], [104, 100], [116, 100.8]], frontF: [[89, 89], [95, 97], [110, 99.6], [122, 100.6]], hind: hindTo([49, 64], [47, 100.6]), hindF: hindTo([54, 64], [53, 100.6]) },
    tug: { R: [42, 79], C: [77, 70], N: [90, 60], H: [104, 47], T: [31, 75], ta: Math.PI + 0.5, ha: -0.16, front: foreTo([81, 76], [106, 100.6]), frontF: foreTo([84, 76], [113, 100.6]), hind: hindTo([42, 83], [56, 100.6]), hindF: hindTo([47, 83], [64, 100.6]) },
    pick: { R: [51, 62], C: [88, 69], N: [99, 72], H: [111, 83], T: [41, 55], ta: Math.PI + 0.7, ha: 0.42, front: foreTo([90, 75], [96, 100.6]), frontF: foreTo([94, 75], [102, 100.6]), hind: hindTo([50, 66], [47, 100.6]), hindF: hindTo([55, 66], [54, 100.6]) },
    dance: { R: [70, 70], C: [79, 40], N: [81, 27], H: [92, 11], T: [59, 78], ta: Math.PI + 0.1, ha: -0.05, front: [[81, 46], [93, 52], [102, 45], [107, 39]], frontF: [[84, 44], [97, 48], [105, 40], [110, 34]], hind: hindTo([68, 73], [65, 100.6]), hindF: hindTo([73, 73], [76, 100.6]) },
    back: { R: [50, 90], C: [84, 91], N: [96, 91], H: [110, 90], T: [39, 96], ta: Math.PI + 0.02, ha: -0.16, hind: [[51, 86], [62, 73], [53, 62], [57, 53]], hindF: [[56, 86], [69, 75], [62, 63], [67, 55]], front: [[85, 85], [93, 74], [86, 64], [91, 59]], frontF: [[90, 85], [101, 76], [95, 66], [100, 61]] },
    tuck: { R: [58, 66], C: [85, 60], N: [94, 52], H: [106, 40], T: [48, 64], ta: Math.PI + 0.9, ha: 0.05, front: [[88, 66], [99, 71], [97, 80], [105, 83]], frontF: [[91, 66], [104, 69], [103, 77], [111, 79]], hind: [[57, 71], [69, 78], [56, 84], [58, 92]], hindF: [[61, 71], [74, 77], [62, 84], [65, 91]] },
  };
  const NAMES = Object.keys(POSE), LEGS = ['hind', 'hindF', 'front', 'frontF'];
  const foot = ph => { ph = ((ph % 1) + 1) % 1; if (ph < 0.56) return [lerp(1, -1, ph / 0.56), 0]; const s = (ph - 0.56) / 0.44; return [lerp(-1, 1, s * s * (3 - 2 * s)), Math.sin(s * Math.PI)]; };
  const leap = ph => { ph = ((ph % 1) + 1) % 1; if (ph < 0.34) return [lerp(0.7, -0.85, ph / 0.34), 0]; const s = (ph - 0.34) / 0.66; return [lerp(-0.85, 0.7, s * s * (3 - 2 * s)) - Math.sin(s * TAU) * 0.32, Math.sin(s * Math.PI)]; };
  // A tube around a line that can be thicker at one end
  const cap = (p, x1, y1, r1, x2, y2, r2) => {
    r1 = Math.max(0.05, r1); r2 = Math.max(0.05, r2);
    const d = Math.hypot(x2 - x1, y2 - y1);
    if (d <= Math.abs(r1 - r2) + 0.01) { const b = r1 > r2, r = Math.max(r1, r2, 0.1); p.moveTo((b ? x1 : x2) + r, b ? y1 : y2); p.arc(b ? x1 : x2, b ? y1 : y2, r, 0, TAU); return; }
    const a = Math.atan2(y2 - y1, x2 - x1), b = Math.acos((r1 - r2) / d);
    p.moveTo(x1 + r1 * Math.cos(a + b), y1 + r1 * Math.sin(a + b)); p.arc(x1, y1, r1, a + b, a - b + TAU); p.arc(x2, y2, r2, a - b, a + b); p.closePath();
  };
  // Curly fur: a ring of small balls around a big one
  const puff = (p, x, y, r, g) => { cap(p, x, y, r + g, x, y, r + g); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + r, q = Math.max(0.05, r * 0.42 + g); p.moveTo(x + Math.cos(a) * r * 0.86 + q, y + Math.sin(a) * r * 0.86); p.arc(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86, q, 0, TAU); } };
  const TAILS = { plume: [[3, 4.4, 5.6, 5.8, 4.2, 1.2], 7.6, 0, 0.15], curl: [[3.2, 4.7, 5.6, 5.6, 4.8, 3.2, 1.3], 6.6, 0.55, 0.48], whip: [[2.9, 2.6, 2.3, 2, 1.7, 1.3], 6.8, 0.5, 0.12], stub: [[4.6, 4], 4.5, 0.5, 0], pom: [[2.6, 2.4, 2.2], 8, 0.9, 0.1] };

  return {
    kinds: Object.keys(BREEDS),
    make(kind) {
      const b = { size: 1, leg: 1, long: 0, limb: 1, head: 1, nose: 1, earLong: 1, ...BREEDS[kind] }, w = Object.fromEntries(NAMES.map(n => [n, 0]));
      let clock = Math.random() * 9, gait = 0, amp = 0, run = 0, wagAt = 0, wag = 0, ear = 0, earv = 0, headY = null, sqv = 0, longv = 0;
      // Set these from outside. x: middle of the dog, floor: the ground, up: how high above it, all on the page. S: one unit in pixels.
      const d = { kind, breed: b, x: 0, up: 0, floor: 0, S: 1, vx: 0, face: 1, yaw: 0, roll: 0, sq: 0, long: 0, pose: {}, happy: 0.4, perk: 0.2, open: 0, eyes: 0, look: 0 };
      const now = { open: 0, look: 0, perk: 0.2 };
      const side = () => Math.cos(d.yaw) < 0 ? -1 : 1, turned = () => side() * Math.max(0.2, Math.abs(Math.cos(d.yaw))), wide = () => 1 - d.sq * 0.62 + d.long, tall = () => 1 + d.sq - d.long * 0.35, unit = () => d.S * b.size;
      const leg = (hind, far, bob, flex, c) => {
        const o = far ? 5 : 0, [ax, ay] = foot(hind ? gait + (far ? 0 : 0.5) : gait + (far ? 0.5 : 0)), [bx, by] = leap(gait + (hind ? 0 : 0.52) + (far ? 0.09 : 0)), fx = lerp(ax * 12 * amp, bx * 27, run), fy = lerp(ay * 9 * amp, by * (hind ? 13 : 17), run);
        if (!hind) { const sh = [91 + o - flex * 3, 68 + bob + c], paw = [94 + o + fx, 100.6 - fy], wr = [paw[0] - 2.4 - fy * 0.3, paw[1] - 7 + fy * 0.16]; return [sh, ik(...sh, ...wr, 14, 13.5, 1), wr, paw]; }
        const hip = [50 + o + flex * 5, 66 + bob - c], paw = [49 + o + fx + run * 3, 100.6 - fy], hk = [paw[0] - 6 - fy * 0.25, paw[1] - 10.5]; return [hip, ik(...hip, ...hk, 16, 15, -1), hk, paw];
      };
      const rig = () => {
        const a = gait * TAU, bob = Math.sin(a * 2) * 1.3 * amp * (1 - run) - Math.max(0, Math.sin(a + 2.4)) * 6 * run, flex = Math.cos(a) * run, c = Math.sin(a) * 4.5 * run;
        const st = { R: [51 + flex * 5, 62 + bob - c], C: [89 - flex * 3, 63 + bob * 0.6 + c], N: [97 + run * 3, 53 + bob * 0.5 + c * 0.8 + run * 3], H: [113 + run * 5, 35 + bob * 0.9 + c * 0.5 + run * 10], T: [41 + flex * 5, 55 + bob - c], ta: Math.PI + 0.42 - run * 0.3, ha: 0.1 - run * 0.06, hind: leg(true, false, bob, flex, c), hindF: leg(true, true, bob, flex, c), front: leg(false, false, bob, flex, c), frontF: leg(false, true, bob, flex, c) };
        const on = NAMES.filter(k => w[k] > 0.001), sum = on.reduce((s, k) => s + w[k], 0), over = Math.max(1, sum), rest = Math.max(0, 1 - sum), mix = get => on.reduce((v, k) => v + get(POSE[k]) * w[k] / over, get(st) * rest);
        const r = { ta: mix(p => p.ta), ha: mix(p => p.ha) }; for (const k of ['R', 'C', 'N', 'H', 'T']) r[k] = [mix(p => p[k][0]), mix(p => p[k][1])]; for (const k of LEGS) r[k] = [0, 1, 2, 3].map(i => [mix(p => p[k][i][0]), mix(p => p[k][i][1])]);
        const nudge = (k, dx, dy) => { for (const [i, m] of [[3, 1], [2, 0.85], [1, 0.3]]) { r[k][i][0] += dx * m; r[k][i][1] += dy * m; } };
        if (w.bow > 0.01) { const s = Math.sin(clock * 21) * 2.2 * w.bow; r.R[0] += s; r.T[0] += s; }
        if (w.back > 0.01) LEGS.forEach((k, i) => nudge(k, Math.cos(clock * 11 + i * 1.7) * 5 * w.back, Math.sin(clock * 11 + i * 1.7) * 4 * w.back));
        if (w.dance > 0.01) for (const [k, p] of [['front', 0], ['frontF', 2.6]]) nudge(k, Math.cos(clock * 11 + p) * 4 * w.dance, Math.sin(clock * 11 + p) * 9 * w.dance);
        if (w.tuck > 0.01) LEGS.forEach((k, i) => nudge(k, Math.cos(clock * 9 + i * 1.6) * 3 * w.tuck, Math.sin(clock * 9 + i * 1.6) * 3 * w.tuck));
        // from the usual dog to this breed: shorter or longer legs, and a shorter or longer body
        const sink = y => (1 - b.leg) * clamp(G - 14 - y, 0, 38), dc = sink(r.C[1]), dr = sink(r.R[1]);
        for (const k of LEGS) { const s = k[0] === 'h' ? -b.long : b.long; for (const p of r[k]) { p[0] += s; p[1] = G - (G - p[1]) * b.leg; } }
        r.R[0] -= b.long; r.T[0] -= b.long; r.R[1] += dr; r.T[1] += dr; for (const k of ['C', 'N', 'H']) { r[k][0] += b.long; r[k][1] += dc; }
        r.H[0] = lerp(r.N[0], r.H[0], 0.8 + b.nose * 0.2); r.H[1] = Math.min(r.H[1], G - 9 * b.head) - now.perk * 3 * (1 - w.back);
        r.flip = 1 - 2 * w.back; r.ha += now.look * (1 - w.back) - now.perk * 0.1 + Math.sin(a * 2 + 1) * 0.035 * amp;
        const C = Math.cos(r.ha), s = Math.sin(r.ha); r.P = (u, v) => { u = (u > 6 ? 6 + (u - 6) * b.nose : u) * b.head; v *= b.head * r.flip; return [r.H[0] + u * C - v * s, r.H[1] + u * s + v * C]; };
        return r;
      };
      const place = ([x, y]) => { const a = d.roll * side(), C = Math.cos(a), s = Math.sin(a), u = (x - MID) * turned() * wide(), v = (y - G) * tall() + 42, k = unit(); return [d.x + (u * C - v * s) * k, d.floor - d.up + (u * s + v * C - 42) * k]; };
      return Object.assign(d, {
        unit, mouth: () => place(rig().P(19, 9)), head: () => place(rig().H),
        turn(face, now) { d.face = face; if (now) d.yaw = face < 0 ? Math.PI : 0; },
        thud(v) { sqv -= v; }, stretch(v) { longv += v; },
        step(dt) {
          const ease = k => 1 - Math.exp(-k * dt), speed = Math.abs(d.vx) / unit(), going = d.up <= 1 && speed > 8;
          clock += dt; d.yaw += ((d.face < 0 ? Math.PI : 0) - d.yaw) * Math.min(1, dt * 11);
          amp += ((going ? clamp(0.4 + speed / 340, 0.4, 1.1) : 0) - amp) * ease(10); run += ((going ? clamp((speed - 190) / 130, 0, 1) : 0) - run) * ease(9);
          if (going) gait += d.vx * side() / unit() / lerp(43 * Math.max(0.5, amp), 128, run) / Math.max(0.6, b.leg) * dt;
          for (const n of NAMES) w[n] += (clamp(d.pose[n] || 0, 0, 1) - w[n]) * ease(9);
          for (const n of ['open', 'look', 'perk']) now[n] += (d[n] - now[n]) * ease(n === 'open' ? 22 : 8);
          wagAt += lerp(4, 19, d.happy) * dt; wag = Math.sin(wagAt) * lerp(0.03, 0.44, d.happy);
          sqv += -d.sq * 380 * dt - sqv * 7 * dt; d.sq = clamp(d.sq + sqv * dt, -0.42, 0.42); longv += (run * 0.05 - d.long) * 300 * dt - longv * 8 * dt; d.long = clamp(d.long + longv * dt, -0.18, 0.34);
          const y = place(rig().H)[1], v = headY === null || !dt ? 0 : (headY - y) / dt / unit() / 150; headY = y; earv += (clamp(v * 0.42 - run * 0.7, -1.3, 0.6) - ear) * 190 * dt - earv * 7 * dt; ear = clamp(ear + earv * dt, -1.4, 0.7);
        },
        draw(c) {
          const r = rig(), { R, C, N, T, P } = r, o = now.open, f = r.flip, k = unit(), low = w.back, sat = clamp(w.sit + low, 0, 1), blink = d.eyes || +(clock % 4.3 < 0.14);
          const [tr, step, lift, bend] = TAILS[b.tail], tail = [T]; let ang = r.ta + lift * (1 - low) + wag * lerp(1, 0.5, sat), q = T;
          for (let i = 1; i < tr.length; i++) { const y = q[1] + Math.sin(ang) * step; q = [q[0] + Math.cos(ang) * step, d.up > 1 || d.roll ? y : Math.min(y, G - 5)]; tail.push(q); ang += bend * (1 - run * 0.6) * (1 - low) + wag * 0.15 - ear * 0.14 + Math.sin(gait * TAU * 2 - i) * 0.05 * amp; }
          const legs = (p, L, hind, g) => { const m = (hind ? [10.5, 6, 3.1, 3.2] : [7.5, 4.6, 3.2, 3.2]).map(v => v * b.limb), h = Math.min(1, b.leg + 0.25); for (let i = 0; i < 3; i++) cap(p, ...L[i], m[i] * h + g, ...L[i + 1], m[i + 1] + g); cap(p, ...L[3], m[3] + g, L[3][0] + 3.4, L[3][1] + 0.5 * f, m[3] * 0.85 + g); if (b.puffs) puff(p, L[3][0] - 1.5, L[3][1] - 6 * f, 5, g); };
          const breath = Math.sin(clock * 2.1) * 0.35 * (1 - amp), h = b.head;
          const near = g => {
            const p = new Path2D(); for (let i = 1; i < tail.length; i++) cap(p, ...tail[i - 1], tr[i - 1] + g, ...tail[i], tr[i] + g);
            cap(p, ...R, b.body[0] + g, ...C, b.body[1] + breath + g); cap(p, ...C, b.body[1] * 0.89 + breath + g, ...N, b.neck + g); cap(p, ...N, b.neck + g, ...P(-2, 2), 8.2 * h + g);
            cap(p, ...P(0, 0), 10.3 * h + g, ...P(5, 1.6), 8.6 * h + g); cap(p, ...P(5, 2.4 - o), (7.4 - o * 0.8) * h + g, ...P(19, 5 - o * 1.8), (4.4 - o * 0.7) * h * (b.nose < 0.5 ? 1.35 : 1) + g); cap(p, ...P(3, 4.5), 6 * h + g, ...P(16 - o * 2.5, 7 + o * 8), 2.7 * h + g);
            if (b.puffs) { puff(p, R[0], R[1], 12, g); puff(p, C[0], C[1], 15, g); puff(p, ...P(-2, -8), 8, g); puff(p, ...tail.at(-1), 6.5, g); }
            legs(p, r.hind, true, g); legs(p, r.front, false, g); return p;
          };
          const farLegs = g => { const p = new Path2D(); legs(p, r.hindF, true, g); legs(p, r.frontF, false, g); return p; };
          c.save(); c.translate(d.x, d.floor - d.up); c.scale(k, k); c.translate(0, -42); c.rotate(d.roll * side()); c.translate(0, 42); c.scale(turned() * wide(), tall()); c.translate(-MID, -G); c.lineCap = c.lineJoin = 'round';
          const ink = c.createLinearGradient(30 - b.long, 0, r.H[0] + 20, 0); b.line.forEach((v, i) => ink.addColorStop(b.line.length < 2 ? 0 : i / (b.line.length - 1), v));
          const thin = Math.min(1.7, Math.max(1, 0.85 / k)), out = 1.05 * thin, line = (col, wd, p) => { c.strokeStyle = col; c.lineWidth = wd * thin; c.beginPath(); c.moveTo(...p[0]); p.length === 2 ? c.lineTo(...p[1]) : p.length === 3 ? c.quadraticCurveTo(...p[1], ...p[2]) : c.bezierCurveTo(...p[1], ...p[2], ...p[3]); c.stroke(); };
          // Upright ears. fold: 0 stands up, 1 tips over.
          const upright = (x, y, turn, fold, wd, long, round) => {
            const C2 = Math.cos(turn), s2 = Math.sin(turn), E = (u, v) => P(x + u * C2 - v * s2, y + u * s2 + v * C2), p = new Path2D(), top = lerp(-17, -11.4, fold) * long;
            p.moveTo(...E(-5.4, 3)); if (round) { p.bezierCurveTo(...E(-8.4, -8 * long), ...E(-6, top - 2), ...E(-0.6, top)); p.bezierCurveTo(...E(5, top + 1), ...E(6, -5), ...E(5.4, 2.4)); } else { p.quadraticCurveTo(...E(-5.6, -6), ...E(lerp(-1.4, -2.6, fold), top)); if (fold > 0.05) p.lineTo(...E(lerp(-1.4, 3.4, fold), lerp(-17, -10.2, fold))); p.quadraticCurveTo(...E(4.6, -5), ...E(5, 2.4)); }
            c.fillStyle = NIGHT; c.fill(p); c.strokeStyle = ink; c.lineWidth = wd * thin; c.stroke(p); if (fold <= 0.05) return;
            const t = new Path2D(); t.moveTo(...E(lerp(-1.4, -3, fold), lerp(-17, -11.2, fold))); t.quadraticCurveTo(...E(lerp(0, 3, fold), lerp(-18, -13.4, fold)), ...E(lerp(-1.4, 8.6, fold), lerp(-17, -4.6, fold))); t.quadraticCurveTo(...E(lerp(0, 3.6, fold), lerp(-14, -5.2, fold)), ...E(lerp(-1.4, -3, fold), lerp(-17, -11.2, fold))); c.fill(t); c.stroke(t);
          };
          const flap = -0.14 - low * 1.3 + ear * 0.75 + Math.sin(gait * TAU * 2 + 2) * 0.08 * amp, stands = ['fold', 'point', 'bat'].includes(b.ear), bat = b.ear === 'bat';
          c.fillStyle = NIGHT; c.fill(farLegs(2.6)); c.fill(near(3)); c.globalAlpha = 0.5; if (stands) upright(3.4, -7.6, flap + 0.2, 0, 1.7, b.earLong, bat);
          c.fillStyle = ink; c.fill(farLegs(0.8 * thin)); c.globalAlpha = 1; c.fillStyle = NIGHT; c.fill(farLegs(-0.8 * thin)); c.fillStyle = ink; c.fill(near(out)); c.fillStyle = NIGHT; const inside = near(-out); c.fill(inside); c.globalAlpha = 0.1; c.fillStyle = ink; c.fill(inside); c.globalAlpha = 1;
          if (b.spots) { c.save(); c.clip(inside); c.fillStyle = b.line[0]; c.globalAlpha = 0.85; c.beginPath(); for (const [t, off, s] of [[-0.12, -5, 3.4], [0.1, 6, 2.8], [0.26, -6, 4], [0.45, 4, 3.2], [0.62, -7, 3], [0.8, 5, 3.7], [1.02, -4, 3], [1.1, 9, 2.6]]) { const x = lerp(R[0], C[0], t), y = lerp(R[1], C[1], t) + off * f; c.moveTo(x + s, y); c.ellipse(x, y, s, s * 0.8, t * 9, 0, TAU); } for (const [p, s] of [[r.hind[1], 2.4], [r.front[1], 2], [r.hind[0], 2.8], [P(-1, -5), 2]]) { c.moveTo(p[0] + s, p[1]); c.arc(...p, s, 0, TAU); } c.fill(); c.restore(); }
          const hip = r.hind[0], M = b.mark, big = Math.min(1, b.leg + 0.3);
          if (!b.puffs) line(M, 1.6, [[hip[0] + 5, hip[1] - 9 * big * f], [hip[0] + 13 * big, hip[1] - 4 * big * f], [hip[0] + 10 * big, hip[1] + 7 * big * f]]);
          if (tail.length > 4 && b.tail !== 'whip') line(M, 1.6, [tail[1], tail[2], tail[3], tail[4]]);
          line(M, 1.6, [P(20, 8 - o * 1.2), P(14, 9.4 - o * 1.8), P(9.5, 6.6 + o * 1.4)]); if (o > 0.35) line('#ff6a8a', 3.2, [P(10.5, 8.4), P(14, 9.5 + o * 3), P(15, 11 + o * 5)]);
          c.globalAlpha = 1 - low; if (b.bib) line(M, 1.6, [[N[0] + b.neck * 0.7, N[1] + 5], [C[0] + b.body[1] * 0.35, C[1] + 1], [C[0] + 1, C[1] + b.body[1] * 0.75]]); else if (!b.puffs) { line(M, 1.6, [[N[0] + 5, N[1] + 2], [N[0] + 7, N[1] + 9], [N[0] + 1, N[1] + 14]]); if (kind === 'blue') line(M, 1.6, [[N[0] - 2, N[1] + 5], [N[0], N[1] + 12], [N[0] - 6, N[1] + 17]]); } c.globalAlpha = 1;
          if (b.mask) line(M, 1.5, [P(3, -9), P(4, -1), P(11, 0), P(18, 1.6)]);
          if (b.collar) { const [hx, hy] = P(-2, 2), L = Math.hypot(hx - N[0], hy - N[1]) || 1, u = [(hx - N[0]) / L, (hy - N[1]) / L], m = [N[0] + u[0] * L * 0.34, N[1] + u[1] * L * 0.34], n = [-u[1] * f, u[0] * f], e = b.neck * 0.9, z = [m[0] + n[0] * e, m[1] + n[1] * e]; line(b.collar, 3, [[m[0] - n[0] * e, m[1] - n[1] * e], [m[0] - u[0] * 3, m[1] - u[1] * 3], z]); c.beginPath(); c.arc(z[0] + 1.5, z[1] + 4.6 * f, 3.8, 0, TAU); c.fillStyle = b.collar; c.fill(); }
          const eye = kind === 'blue' ? b.line[0] : '#fff'; if (blink === 1) line(eye, 1.7, [P(5, -0.6), P(7, 0.6), P(9, -0.6)]); else if (blink === 2) line(eye, 1.8, [P(4.8, 0), P(7.2, -3.6), P(9.6, 0)]); else { c.fillStyle = eye; c.beginPath(); c.ellipse(...P(7, -1.5), 1.6 * thin * (b.head > 1.1 ? 1.35 : 1), (2 + now.perk * 0.4) * thin * (b.head > 1.1 ? 1.35 : 1), r.ha, 0, TAU); c.fill(); }
          c.fillStyle = eye; c.beginPath(); c.ellipse(...P(b.nose < 0.5 ? 26 : 22, 2.4 - o * 1.8), 2.8 * h, 2.2 * h, r.ha + 0.2, 0, TAU); c.fill();
          if (stands) upright(-3.4, -6.4, flap, b.ear === 'fold' ? clamp(1.15 - now.perk * 1.1 - Math.max(0, -ear) * 0.9, 0, 1) : 0, 2, b.earLong, bat);
          else {
            const a = 0.12 - now.perk * 0.4 + Math.sin(gait * TAU * 2 + 2) * 0.16 * amp + ear + low * 0.5, C2 = Math.cos(a), s2 = Math.sin(a), l = b.earLong, E = (u, v) => P(-3 + u * C2 - v * l * s2, -5 + u * s2 + v * l * C2), p = new Path2D();
            if (b.ear === 'puff') { const ring = g => { const p = new Path2D(); puff(p, ...E(-3, 9), 6.4, g); return p; }; c.fillStyle = ink; c.fill(ring(out)); c.fillStyle = NIGHT; c.fill(ring(-out)); }
            else { p.moveTo(...E(-1, -2)); p.bezierCurveTo(...E(-8, 1), ...E(-11, 13), ...E(-6, 17)); p.bezierCurveTo(...E(-1, 20), ...E(4, 11), ...E(4, 1)); c.fillStyle = NIGHT; c.fill(p); if (b.spots) { c.globalAlpha = 0.8; c.fillStyle = b.line[0]; c.fill(p); c.globalAlpha = 1; } c.strokeStyle = ink; c.lineWidth = 1.9 * thin; c.stroke(p); if (!b.spots) line(M, 1.5, [E(-3.6, 4), E(-6.4, 9), E(-4.4, 13)]); }
          }
          c.restore();
        },
      });
    },
  };
})();
