//= loop fill alphabet dogs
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
