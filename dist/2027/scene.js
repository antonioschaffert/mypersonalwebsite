// New Year. The 6 in a neon 2026 is one long curled tube. Its end slips loose, Blue grabs it and pulls until it
// unrolls, and it springs back as a 7. Then the message types itself, with the mistake everyone makes in January.
(() => {
const $ = q => document.querySelector(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const stage = $('.ny'), cv = $('#scene'), c = cv.getContext('2d'), live = $('.live');
const CYAN = [55, 220, 245], AFTER = [[255, 140, 92], [255, 106, 122], [196, 132, 250], [255, 198, 59]], BG = '#0b0b0e';

/* ---------- Tubes. One digit is 1 tall and 0.62 wide. ---------- */
const N = 60;
const bez = (a, b, d, e) => Array.from({ length: 50 }, (_, i) => { const t = i / 49, u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t * t * t * e[k]); });
const arc = (x, y, rx, ry, a, b, round = 2) => Array.from({ length: 90 }, (_, i) => { const t = lerp(a, b, i / 89), k = 2 / round, C = Math.cos(t), S = Math.sin(t); return [x + rx * Math.sign(C) * Math.abs(C) ** k, y + ry * Math.sign(S) * Math.abs(S) ** k]; });
function even(pts, corner) {
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = at.at(-1), out = []; let j = 1;
  for (let i = 0; i < N; i++) { const d = len * i / (N - 1); while (j < pts.length - 1 && at[j] < d) j++; const t = clamp((d - at[j - 1]) / (at[j] - at[j - 1] || 1), 0, 1); out.push([lerp(pts[j - 1][0], pts[j][0], t), lerp(pts[j - 1][1], pts[j][1], t)]); }
  if (corner) { let best = 0; out.forEach((p, i) => { if (Math.hypot(p[0] - corner[0], p[1] - corner[1]) < Math.hypot(out[best][0] - corner[0], out[best][1] - corner[1])) best = i; }); out[best] = corner; }
  return out;
}
const TWO = even([...arc(.31, .28, .27, .28, Math.PI * 1.02, TAU), ...bez([.58, .28], [.58, .52], [.2, .7], [.03, 1]), [.6, 1]], [.03, 1]);
const ZERO = even(arc(.31, .5, .28, .5, -Math.PI / 2, Math.PI * 1.5, 2.35));
const SIX = even([...bez([.5, 0], [.26, .1], [.03, .36], [.03, .69]), ...arc(.31, .69, .28, .31, Math.PI, -Math.PI * .9)]);
const SEVEN = even([[.02, 0], [.6, 0], ...bez([.6, 0], [.42, .3], [.25, .62], [.21, 1])], [.6, 0]);

/* ---------- Layout ---------- */
let W, H, dpr, h, S, F, left, top, step, siding;
function size() {
  W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = W * dpr; cv.height = H * dpr;
  const small = W < 700, gap = small ? 1.42 : 1.16;                // room under the sign for a leap
  F = Math.round(H * (small ? .67 : .74));                         // the ground
  h = Math.min((F - 142) / (1 + gap), W * (small ? .77 : .82) / 2.99, 300);
  S = h / (small ? 112 : 142); step = .79 * h; left = W / 2 - 2.99 * h / 2; top = F - (1 + gap) * h;
  stage.style.setProperty('--words', F - (H - stage.clientHeight) + (W < 700 ? 30 : 34) + 'px');
  // Boards of the house. Drawn dark, so they only show where the sign lights them.
  siding = Object.assign(document.createElement('canvas'), { width: 1, height: Math.max(1, F) });
  const g = siding.getContext('2d'), b = clamp(h * .23, 26, 64);
  for (let y = F; y > -b; y -= b) { const s = g.createLinearGradient(0, y - b, 0, y); s.addColorStop(0, 'rgba(5,5,9,.62)'); s.addColorStop(.09, 'rgba(5,5,9,.22)'); s.addColorStop(.93, 'rgba(5,5,9,0)'); s.addColorStop(1, 'rgba(5,5,9,.8)'); g.fillStyle = s; g.fillRect(0, y - b, 1, b); }
}

/* ---------- The loose tube: a rope while it hangs, a spring once it lets go ---------- */
let peel = 0, rope, loose, bitten, grab, sprung, opening, sway, swing;
// Where the 6 comes undone: the right side of its loop.
const SEAM = SIX.reduce((best, p, i) => i > N * .35 && Math.hypot(p[0] - .59, p[1] - .73) < Math.hypot(SIX[best][0] - .59, SIX[best][1] - .73) ? i : best, N * .4 | 0);
const target = (shape, i) => [left + step * 3 + shape[i][0] * h, top + shape[i][1] * h];
const restLen = () => { let d = 0; for (let i = 1; i < N; i++) d += Math.hypot(SIX[i][0] - SIX[i - 1][0], SIX[i][1] - SIX[i - 1][1]); return d / (N - 1) * h; };
const pivot = () => [W / 2, top - h * 1.6];
const turnBy = ([x, y], a) => { const [px, py] = pivot(), C = Math.cos(a), s = Math.sin(a); return [px + (x - px) * C - (y - py) * s, py + (x - px) * s + (y - py) * C]; };
function resetRope(shape) { rope = SIX.map((_, i) => { const [x, y] = target(shape, i); return { x, y, ox: x, oy: y }; }); }
function ropeStep(dt) {
  if (sprung >= 0) {
    sprung += dt;
    rope.forEach((p, i) => {
      const [tx, ty] = target(SEVEN, i), on = clamp((sprung - i / N * .1) * 9, 0, 1), vx = (p.x - p.ox) / dt, vy = (p.y - p.oy) / dt;
      const nx = vx + (tx - p.x) * 330 * on * dt - vx * 13 * dt, ny = vy + (ty - p.y) * 330 * on * dt - vy * 13 * dt;
      p.ox = p.x; p.oy = p.y; p.x += nx * dt; p.y += ny * dt;
    });
    return;
  }
  const rest = restLen(), end = rope[N - 1], m = bitten ? turnBy(mouth(), -sway) : null;
  if (opening < 1 && loose < N - 1) {                                // the loop springs open, outward
    opening = Math.min(1, opening + dt / .5);
    const u = opening - 1, e = 1 + 2.3 * u ** 3 + 1.3 * u ** 2, [ax, ay] = target(SIX, loose);
    let x = ax, y = ay, a0 = Math.atan2(SIX[loose + 1][1] - SIX[loose][1], SIX[loose + 1][0] - SIX[loose][0]), a1 = a0;
    for (let i = loose + 1; i < N; i++) {
      a0 -= rest / (.295 * h); if (a1 < Math.PI / 2) a1 += rest / (.13 * h);
      const a = lerp(a0, a1, e), p = rope[i]; x += Math.cos(a) * rest; y += Math.sin(a) * rest;
      p.ox = lerp(x, p.x, .6); p.oy = lerp(y, p.y, .6); p.x = x; p.y = y;
    }
    return;
  }
  for (let i = 0; i < N; i++) {
    const p = rope[i];
    if (i <= loose) { [p.x, p.y] = target(SIX, i); p.ox = p.x; p.oy = p.y; continue; }
    const vx = (p.x - p.ox) * .992, vy = (p.y - p.oy) * .992;
    p.ox = p.x; p.oy = p.y; p.x += vx; p.y += vy + 9 * h * dt * dt;
  }
  if (loose >= N - 1) return;
  for (let k = 0; k < 22; k++) {
    if (m) { end.x = lerp(end.x, m[0], grab); end.y = lerp(end.y, m[1], grab); }
    for (let i = Math.max(0, loose - 4); i < N - 1; i++) {
      for (const [j, len, stiff] of [[i + 1, rest, 1], [i + 2, rest * 1.97, .7], [i + 4, rest * 3.75, .55], [i + 8, rest * 6.1, .2]]) {
        if (j >= N || j <= loose) continue;
        const a = rope[i], b = rope[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, off = (d - len) / d * stiff;
        if (stiff < 1 && d > len) continue;                          // glass bends, it never folds
        const wa = i <= loose ? 0 : .5, wb = j === N - 1 && m && grab > .9 ? 0 : 1 - wa;
        a.x += dx * off * wa; a.y += dy * off * wa; b.x -= dx * off * wb; b.y -= dy * off * wb;
      }
    }
  }
  if (m && grab > .9 && (peel -= dt) <= 0) {                         // pulled tight: peel off a little more
    const a = rope[loose], b = rope[loose + 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) > rest * 1.1 && loose > 4) { loose--; peel = .024; if (Math.random() < .3) spark(...turnBy([a.x, a.y], sway), 1, .5); }
  }
}

/* ---------- Blue. Same dog as the homepage, with three new tricks: bow, reach, tug. ---------- */
const VW = 204, G = 104, OX = 16, HOT = '#37dcf5', GOLD = '#ffc63b';
let X, J, vx, gait, amp, face, turn, w, want, perk, wag, wagTo, look, lookTo, blink, tilt;
function cap(p, x1, y1, r1, x2, y2, r2) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (d <= Math.abs(r1 - r2) + .01) { const b = r1 > r2, R = Math.max(r1, r2); p.moveTo((b ? x1 : x2) + R, b ? y1 : y2); p.arc(b ? x1 : x2, b ? y1 : y2, R, 0, TAU); return; }
  const a = Math.atan2(y2 - y1, x2 - x1), b = Math.acos((r1 - r2) / d);
  p.moveTo(x1 + r1 * Math.cos(a + b), y1 + r1 * Math.sin(a + b)); p.arc(x1, y1, r1, a + b, a - b + TAU); p.arc(x2, y2, r2, a - b, a + b); p.closePath();
}
const ik = (ax, ay, bx, by, l1, l2, dir) => { const d = clamp(Math.hypot(bx - ax, by - ay), 1, l1 + l2 - .05), a = Math.atan2(by - ay, bx - ax), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * dir; return [ax + Math.cos(a + k) * l1, ay + Math.sin(a + k) * l1]; };
const hindTo = (hip, paw) => { const hk = [paw[0] - 6, paw[1] - 10.5]; return [hip, ik(...hip, ...hk, 16, 15, -1), hk, paw]; };
const foreTo = (sh, paw, bend = 1) => { const wr = [paw[0] - 2.4, paw[1] - 7]; return [sh, ik(...sh, ...wr, 14, 13.5, bend), wr, paw]; };
const POSE = {
  sit: { R: [57, 86], C: [81, 65], N: [87, 53], H: [101, 33], T: [46, 93], ta: Math.PI + .02, ha: .1,
    front: [[85, 70], [85, 84], [87.5, 94], [91, 100.6]], frontF: [[89, 70], [90, 84], [93, 94], [97, 100.6]], hind: [[59, 88], [76, 86], [63, 98], [78, 100.6]], hindF: [[62, 88], [80, 87], [67, 98], [83, 100.6]] },
  bow: { R: [50, 60], C: [82, 85], N: [94, 82], H: [108, 72], T: [40, 52], ta: Math.PI + 1, ha: -.12,
    front: [[86, 89], [90, 97.5], [104, 100], [116, 100.8]], frontF: [[89, 89], [95, 97], [110, 99.6], [122, 100.6]], hind: hindTo([49, 64], [47, 100.6]), hindF: hindTo([54, 64], [53, 100.6]) },
  reach: { R: [58, 70], C: [79, 41], N: [86, 29], H: [98, 14], T: [47, 78], ta: Math.PI - .1, ha: -.5,
    front: [[82, 47], [95, 50], [104, 42], [109, 37]], frontF: [[85, 45], [99, 45], [107, 36], [111, 31]], hind: hindTo([56, 73], [54, 100.6]), hindF: hindTo([61, 73], [62, 100.6]) },
  tug: { R: [44, 77], C: [79, 72], N: [91, 63], H: [105, 50], T: [33, 74], ta: Math.PI + .5, ha: -.3,
    front: foreTo([83, 77], [104, 100.6]), frontF: foreTo([86, 77], [110, 100.6]), hind: hindTo([44, 81], [55, 100.6]), hindF: hindTo([49, 81], [62, 100.6]) },
};
const foot = ph => { ph = ((ph % 1) + 1) % 1; if (ph < .56) return [lerp(1, -1, ph / .56), 0]; const s = (ph - .56) / .44; return [lerp(-1, 1, s * s * (3 - 2 * s)), Math.sin(s * Math.PI)]; };
function walking(hind, ph, far, bob) {
  const [fx, fy] = foot(ph), A = 12 * amp, o = far ? 5 : 0;
  if (!hind) { const sh = [91 + o, 68 + bob], paw = [94 + o + fx * A, 100.6 - fy * 9 * amp], wr = [paw[0] - 2.4 - fy * 3 * amp, paw[1] - 7 + fy * amp * 1.5]; return [sh, ik(...sh, ...wr, 14, 13.5, 1), wr, paw]; }
  const hp = [50 + o, 66 + bob], paw = [49 + o + fx * A, 100.6 - fy * 8 * amp], hk = [paw[0] - 6 - fy * 2 * amp, paw[1] - 10.5]; return [hp, ik(...hp, ...hk, 16, 15, -1), hk, paw];
}
function rig() {
  const bob = Math.sin(gait * TAU * 2) * 1.3 * amp, sum = Object.values(w).reduce((a, b) => a + b, 0), over = Math.max(1, sum), rest = Math.max(0, 1 - sum);
  const st = { R: [51, 62 + bob], C: [89, 63 + bob * .6], N: [97, 53 + bob * .5], H: [113, 35 + bob * .9], T: [41, 55 + bob], ta: Math.PI + .42, ha: .1, hind: walking(true, gait + .5, false, bob), hindF: walking(true, gait, true, bob), front: walking(false, gait, false, bob), frontF: walking(false, gait + .5, true, bob) };
  const blend = (get) => { let v = get(st) * rest; for (const k in w) if (w[k] > .001) v += get(POSE[k]) * w[k] / over; return v; };
  const at = k => [blend(p => p[k][0]), blend(p => p[k][1])], leg = k => [0, 1, 2, 3].map(i => [blend(p => p[k][i][0]), blend(p => p[k][i][1])]);
  const r = { R: at('R'), C: at('C'), N: at('N'), H: at('H'), T: at('T'), ta: blend(p => p.ta), ha: blend(p => p.ha) + look + tilt - perk * .1 + Math.sin(gait * TAU * 2 + 1) * .035 * amp, hind: leg('hind'), hindF: leg('hindF'), front: leg('front'), frontF: leg('frontF') };
  r.H[1] -= perk * 3; if (w.bow > .01) { const s = Math.sin(clock * 21) * 2.2 * w.bow; r.R[0] += s; r.T[0] += s; }
  const C = Math.cos(r.ha), s = Math.sin(r.ha); r.P = (a, b) => [r.H[0] + a * C - b * s, r.H[1] + a * s + b * C];
  return r;
}
const place = ([x, y]) => [X + (VW / 2 + turn * (x + OX - VW / 2)) * S, F - J - (G - y) * S];
const mouth = () => place(rig().P(21, 6.5));
function dog() {
  const r = rig(), { R, C, N: K, H: Hd, T: Tb, P } = r, breath = Math.sin(clock * 1.9) * .35 * (1 - amp), calmTail = Math.max(w.sit, 0);
  const tail = [Tb], tr = [3, 4.4, 5.6, 5.8, 4.2, 1.2]; let ang = r.ta + wag * lerp(.5, .16, calmTail), q = Tb;
  for (let i = 0; i < 5; i++) { q = [q[0] + Math.cos(ang) * 7.6, Math.min(q[1] + Math.sin(ang) * 7.6, G - 5)]; tail.push(q); ang += lerp(.16, .02, calmTail) + wag * .13 + Math.sin(gait * TAU * 2 - i) * .05 * amp; }
  const legs = (p, L, hind, g) => { const k = hind ? [10.5, 6, 3.1, 3.2] : [7.5, 4.6, 3.2, 3.2]; for (let i = 0; i < 3; i++) cap(p, ...L[i], k[i] + g, ...L[i + 1], k[i + 1] + g); cap(p, ...L[3], 3.2 + g, L[3][0] + 3.4, L[3][1] + .5, 2.7 + g); };
  const body = g => { const p = new Path2D(); for (let i = 0; i < 5; i++) cap(p, ...tail[i], tr[i] + g, ...tail[i + 1], tr[i + 1] + g); cap(p, ...R, 13 + g, ...C, 15.2 + breath + g); cap(p, ...C, 13.5 + breath + g, ...K, 11.5 + g); cap(p, ...K, 11.5 + g, ...P(-2, 2), 8.2 + g); cap(p, ...P(0, 0), 10.4 + g, ...P(5, 1.6), 8.6 + g); cap(p, ...P(5, 2.4), 7.6 + g, ...P(19, 5), 4.5 + g); legs(p, r.hind, true, g); legs(p, r.front, false, g); return p; };
  const far = g => { const p = new Path2D(); legs(p, r.hindF, true, g); legs(p, r.frontF, false, g); return p; };
  c.save(); c.translate(X, F - J - G * S); c.scale(S, S); c.translate(VW / 2, 0); c.scale(Math.abs(turn) < .08 ? .08 * Math.sign(turn || 1) : turn, 1); c.translate(OX - VW / 2, 0); c.lineCap = c.lineJoin = 'round';
  c.fillStyle = BG; c.fill(far(2.6)); c.fill(body(3)); c.fillStyle = '#1a7886'; c.fill(far(.8)); c.fillStyle = BG; c.fill(far(-.8));
  c.save(); c.shadowColor = HOT; c.shadowBlur = 9 * S * dpr; c.fillStyle = HOT; c.fill(body(1)); c.restore(); c.fillStyle = BG; c.fill(body(-.9));
  const line = (col, wd, p) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(...p[0]); p.length === 3 ? c.quadraticCurveTo(...p[1], ...p[2]) : c.bezierCurveTo(...p[1], ...p[2], ...p[3]); c.stroke(); };
  c.save(); c.shadowColor = GOLD; c.shadowBlur = 5 * S * dpr;
  line(GOLD, 1.7, [[K[0] + 5, K[1] + 2], [K[0] + 7, K[1] + 9], [K[0] + 1, K[1] + 14]]); line(GOLD, 1.7, [[K[0] - 2, K[1] + 5], [K[0], K[1] + 12], [K[0] - 6, K[1] + 17]]);
  const q0 = r.hind[0]; line(GOLD, 1.7, [[q0[0] + 5, q0[1] - 9], [q0[0] + 13, q0[1] - 4], [q0[0] + 10, q0[1] + 7]]); line(GOLD, 1.6, [tail[1], tail[2], tail[3], tail[4]]);
  line(GOLD, 1.6, [P(20, 8.2), P(14, 9.4), P(9.5, 6.6)]); line(GOLD, 1.6, [P(3.4, -5.2), P(6.6, -7.6), P(9.4, -4.6)]); c.restore();
  if (blink) line(HOT, 1.5, [P(5, -1), P(7, .4), P(9, -1)]); else { c.fillStyle = HOT; c.beginPath(); c.arc(...P(7, -1.4), 1.65 + perk * .3, 0, TAU); c.fill(); }
  c.fillStyle = HOT; c.beginPath(); c.ellipse(...P(22, 2.4), 2.9, 2.3, r.ha + .2, 0, TAU); c.fill();
  const er = .12 - perk * .5 + Math.sin(gait * TAU * 2 + 2) * .16 * amp + clamp(J / h, 0, .3) * -1.6, ec = Math.cos(er), es = Math.sin(er), E = (a, b) => P(-3 + a * ec - b * es, -5 + a * es + b * ec);
  c.beginPath(); c.moveTo(...E(-1, -2)); c.bezierCurveTo(...E(-8, 1), ...E(-11, 13), ...E(-6, 17)); c.bezierCurveTo(...E(-1, 20), ...E(4, 11), ...E(4, 1)); c.fillStyle = BG; c.fill(); c.strokeStyle = HOT; c.lineWidth = 1.8; c.stroke(); line(GOLD, 1.5, [E(-3.6, 4), E(-6.4, 9), E(-4.4, 13)]);
  c.restore();
}

/* ---------- Light ---------- */
const sparks = [];
function spark(x, y, n, power = 1, col) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = h * power * (.4 + Math.random() * 2.2); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - h * power * .9, life: .5 + Math.random() * .9, age: 0, col: col || AFTER[Math.random() * 4 | 0] }); } }
const dice = (i, t) => { const n = Math.sin(Math.floor(t * 24) * 12.9898 + i * 78.2) * 43758.5; return n - Math.floor(n); };
let clock, cut, caught;
function light(i) {                                                   // how bright is digit i, and in which color
  if (cut === null) {
    let on = 1;
    if (i === 3 && phase === 'enter' && walked > .45) on = dice(3, clock) < .4 ? .25 : 1;
    if (i === 3 && loose < N - 1) on = dice(5, clock) < .1 ? .55 : .92;
    return [on, CYAN];
  }
  const age = clock - cut - caught[i];
  if (clock - cut < .1) return [1.25, [255, 255, 255]];
  return [age < 0 ? 0 : age < .5 ? (dice(i, clock) < .3 + age * 1.3 ? 1 : .1) : dice(i, clock) < .004 ? .6 : 1, AFTER[i]];
}
const rgb = (k, a) => `rgba(${k[0] | 0},${k[1] | 0},${k[2] | 0},${a})`;
function trace(p, closed) { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); if (closed) c.closePath(); }
// Rounds off what hangs loose, for drawing only.
function bend(p) {
  if (sprung >= 0 || loose >= N - 1) return p;
  for (let k = 0; k < 7; k++) { const q = p; p = q.map((a, i) => i < loose - 1 || i === N - 1 ? a : [0, 1].map(d => q[i - 1][d] * .25 + a[d] * .5 + q[i + 1][d] * .25)); }
  return p;
}
function draw() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.fillStyle = BG; c.fillRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round';
  const lights = [0, 1, 2, 3].map(light), tubes = [TWO, ZERO, TWO, null].map((d, k) => (d ? d.map(([x, y]) => [left + step * k + x * h, top + y * h]) : bend(rope.map(p => [p.x, p.y]))).map(p => turnBy(p, sway)));
  const t = Math.max(3, h * .04);
  // The wall, lit by the sign
  c.save(); c.beginPath(); c.rect(0, 0, W, F); c.clip(); c.globalCompositeOperation = 'lighter';
  lights.forEach(([on, k], i) => { if (!on) return; const x = left + step * i + .31 * h, y = top + h * .5, g = c.createRadialGradient(x, y, 0, x, y, h * 1.9); g.addColorStop(0, rgb(k, .2 * on)); g.addColorStop(.35, rgb(k, .09 * on)); g.addColorStop(1, rgb(k, 0)); c.fillStyle = g; c.fillRect(x - h * 2, 0, h * 4, F); });
  c.globalCompositeOperation = 'source-over'; c.drawImage(siding, 0, 0, W, F); c.restore();
  // Wet ground
  c.save(); c.beginPath(); c.rect(0, F, W, H - F); c.clip(); c.translate(0, F); c.scale(1, -.42); c.translate(0, -F); c.globalCompositeOperation = 'lighter';
  tubes.forEach((p, i) => { const [on, k] = lights[i]; if (!on) return; trace(p, i === 1); for (let g = 0; g < 9; g++) { const u = g / 8; c.strokeStyle = rgb(k, (.007 + .02 * (1 - u) ** 2) * on); c.lineWidth = t * (1.5 + 10 * u); c.stroke(); } }); c.restore();
  c.fillStyle = '#2b2a30'; c.fillRect(0, F, W, 1);
  // Wires, glass, light
  c.strokeStyle = '#24232b'; c.lineWidth = 1.5; for (const k of [0, 3]) { const [x, y] = turnBy([left + step * k + .31 * h, top - h * .03], sway); c.beginPath(); c.moveTo(left + step * k + .31 * h, 0); c.lineTo(x, y); c.stroke(); }
  tubes.forEach((p, i) => {
    const [on, k] = lights[i]; trace(p, i === 1); c.strokeStyle = '#272631'; c.lineWidth = t; c.stroke(); if (!on) return;
    c.globalCompositeOperation = 'lighter'; for (let g = 0; g < 18; g++) { const u = g / 17; c.strokeStyle = rgb(k, (.012 + .06 * (1 - u) ** 3) * on); c.lineWidth = t * (1.4 + 11 * u ** 1.5); c.stroke(); } c.globalCompositeOperation = 'source-over';
    c.strokeStyle = rgb(k, Math.min(1, on)); c.lineWidth = t; c.stroke(); c.strokeStyle = rgb(k.map(v => lerp(v, 255, .82)), Math.min(1, on)); c.lineWidth = t * .48; c.stroke();
  });
  dog();
  c.globalCompositeOperation = 'lighter'; for (const s of sparks) { const a = 1 - s.age / s.life; c.strokeStyle = rgb(s.col, a); c.lineWidth = 1 + a * 1.4; c.beginPath(); c.moveTo(s.x - s.vx * .022, s.y - s.vy * .022); c.lineTo(s.x, s.y); c.stroke(); } c.globalCompositeOperation = 'source-over';
}

/* ---------- The message ---------- */
const FIRST = 'Happy 2027.', SECOND = ' Stay curious.';
let keys, due, words;
function plan() {
  keys = []; let s = ''; const press = (n, wait) => { s = n; keys.push([s, wait]); };
  for (const ch of 'Happy 2026') press(s + ch, ch === ' ' ? .09 : .06 + Math.random() * .07);
  keys.at(-1)[1] = .95; press(s.slice(0, -1), .32); press(s + '7', .3); press(s + '.', .5);
  for (const ch of SECOND) press(s + ch, ch === ' ' ? .06 : .05 + Math.random() * .07);
}
function show(s, rest) { words = s; const a = document.createElement('span'), b = document.createElement('span'), k = document.createElement('i'); a.textContent = s.slice(0, FIRST.length); b.className = s.length > FIRST.length ? 'two' : ''; b.textContent = s.slice(FIRST.length + 1); k.className = rest ? 'caret rest' : 'caret'; live.replaceChildren(a, b, k); }

/* ---------- The story ---------- */
let phase, pt, x0, x1, walked, raf = 0, last = 0, hop = -1, bite, typed, done, pointer = null;
const go = name => { phase = name; pt = 0; };
const pose = (o = {}) => { want = { sit: 0, bow: 0, reach: 0, tug: 0, ...o }; };
function start() {
  size(); resetRope(SIX); loose = N - 1; bitten = false; grab = 0; sprung = -1; opening = 0; sway = swing = 0; clock = 0; cut = null; caught = [.42, .62, .5, .3]; sparks.length = 0;
  w = { sit: 0, bow: 0, reach: 0, tug: 0 }; pose(); X = -VW * S; J = 0; vx = 0; gait = 0; amp = 0; face = turn = 1; perk = 0; wag = 0; wagTo = .3; look = lookTo = tilt = 0; blink = false; hop = -1; walked = 0; typed = false; done = false;
  stage.classList.remove('is-done'); live.replaceChildren(); words = ''; plan(); go('enter');
  x0 = X; x1 = left + step * 3 + .58 * h - 190 * S;
  if (calm.matches) finish();
  cancelAnimationFrame(raf); last = performance.now(); if (calm.matches) draw(); else raf = requestAnimationFrame(frame);
}
function finish() { resetRope(SEVEN); sprung = 9; cut = -9; clock = 1; w.sit = 1; X = W / 2 - 100 * S; look = -.35; show(FIRST + SECOND, false); typed = done = true; go('rest'); stage.classList.add('is-done'); $('#again').hidden = true; }
const aim = ([x, y]) => { const [hx, hy] = place(rig().H); return clamp(Math.atan2(y - hy, Math.max(30 * S, (x - hx) * face)), -.62, .4); };
function act(dt) {
  pt += dt; clock += dt;
  const end = () => turnBy([rope[N - 1].x, rope[N - 1].y], sway);
  if (phase === 'enter') {
    const T = 2.5, u = clamp(pt / T, 0, 1), was = X; X = lerp(x0, x1, u < .82 ? u / .91 : 1 - (1 - u) ** 2 / (.18 * .91 * 2)); vx = (X - was) / dt; walked = u;
    if (u > .5) { lookTo = aim(end()); perk = Math.min(1, perk + dt * 5); }
    if (u >= 1) { vx = 0; spark(...end(), 16, .8, CYAN); loose = SEAM; opening = 0; go('notice'); }
  } else if (phase === 'notice') { lookTo = aim(end()); tilt = lerp(tilt, Math.sin(clamp((pt - .35) * 4, 0, Math.PI)) * .28, .3); wagTo = .5; if (pt > 1.15) { pose({ bow: 1 }); go('bow'); } }
  else if (phase === 'bow') { lookTo = aim(end()) * .6; tilt *= .8; wagTo = 1; if (pt > 1) { pose({ reach: 1 }); const [ex, ey] = end(); x0 = X; x1 = ex - (VW / 2 + 119.5 + OX - VW / 2) * S; bite = Math.max(.1 * h, F - ey - 94 * S); go('leap'); } }
  else if (phase === 'leap') {
    const u = clamp(pt / .56, 0, 1); lookTo = 0; X = lerp(x0, x1, 1 - (1 - Math.min(1, u * 2.2)) ** 2) - smooth(.5, 1, u) * .42 * h; J = Math.max(0, bite * 4 * u * (1 - u));
    if (u > .42) { bitten = true; grab = Math.min(1, grab + dt * 14); }
    if (u >= 1) { J = 0; x0 = X; pose({ tug: 1 }); go('tug'); }
  } else if (phase === 'tug') {
    const heave = smooth(.05, .4, pt) * .3 + smooth(.62, .95, pt) * .32 + smooth(1.2, 1.75, pt) * .46 - smooth(.42, .6, pt) * .05 - smooth(.98, 1.16, pt) * .05, was = X;
    X = x0 - heave * h * 1.2; vx = (X - was) / dt; tilt = Math.sin(pt * 34) * .05 * (vx < 0 ? 1 : .3); wagTo = .8; lookTo = 0;
    swing += (.055 * heave * (1 + Math.sin(pt * 34) * .1) - sway) * 60 * dt;
    if (pt > 1.8) { const [ex, ey] = mouth(); bitten = false; sprung = 0; cut = clock; swing -= .5; spark(ex, ey, 26, 1); spark(...turnBy([left + step * 3 + .3 * h, top + .5 * h], sway), 60, 1.5); pose({ sit: 1 }); vx = -1.5 * h; perk = 1; go('pop'); }
  } else if (phase === 'pop') {
    vx *= Math.exp(-dt * 5.5); X += vx * dt; J = Math.max(0, Math.sin(clamp(pt / .3, 0, 1) * Math.PI) * .09 * h); tilt *= .85; wagTo = pt < 1 ? 0 : .8; lookTo = pt < .5 ? .1 : aim([left + step * 2.8, top + h * .4]);
    if (pt > 1.9) { due = 0; go('type'); }
  } else if (phase === 'type') {
    due -= dt; while (due <= 0 && keys.length) { const [s, wait] = keys.shift(); show(s, false); due = wait; }
    const wrong = words === 'Happy 2026'; perk = lerp(perk, wrong ? 1 : .2, .12); tilt = lerp(tilt, wrong ? .2 : 0, .1); lookTo = words.length > 6 && words.length < 14 ? .4 : -.05; wagTo = wrong ? .1 : .7;
    if (!keys.length && due <= 0) { show(FIRST + SECOND, true); typed = done = true; hop = 0; stage.classList.add('is-done'); go('rest'); }
  } else { perk = lerp(perk, .25, .05); tilt *= .9; lookTo = pointer && clock - pointer[2] < 2.5 ? aim(pointer) : pt % 9 < 5 ? aim([left + step * 2.8, top + h * .4]) : 0; wagTo = hop >= 0 || pt < 2 ? 1 : .45; }
  if (hop >= 0) { hop += dt; const u = hop / .42; J = u < 1 ? Math.sin(u * Math.PI) * .2 * h : u < 1.9 ? Math.sin((u - 1) / .9 * Math.PI) * .09 * h : 0; if (u >= 1.9) hop = -1; }
  const sp = Math.abs(vx), trot = phase === 'enter' || phase === 'tug';
  amp += ((trot && sp > 8 ? clamp(.4 + sp / (h * 2.4), .4, 1.1) : 0) - amp) * Math.min(1, dt * 9); gait += (trot ? vx / (43 * S * Math.max(.5, amp)) : 0) * dt; if (phase !== 'enter' && phase !== 'tug' && phase !== 'pop') vx = 0;
  for (const k in w) w[k] += (want[k] - w[k]) * Math.min(1, dt * (phase === 'leap' ? 13 : phase === 'tug' ? 10 : 7));
  look += (lookTo - look) * Math.min(1, dt * 7); wag = Math.sin(clock * lerp(4, 17, wagTo)) * lerp(.12, .85, wagTo); turn += (face - turn) * Math.min(1, dt * 12); blink = phase === 'pop' && pt < .28 || clock % 4.3 < .13;
  swing += -sway * 34 * dt - swing * 2.1 * dt; sway += swing * dt;
  for (let i = sparks.length; i--;) { const s = sparks[i]; s.age += dt; s.vy += 5.5 * h * dt; s.vx *= 1 - dt * .9; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > F && s.vy > 0) { s.y = F; s.vy *= -.42; s.vx *= .7; } if (s.age > s.life) sparks.splice(i, 1); }
}
let owed = 0;
function frame(now) {
  raf = requestAnimationFrame(frame);
  owed += Math.min(.05, (now - last) / 1000); last = now;
  while (owed >= 1 / 120) { act(1 / 120); ropeStep(1 / 120); owed -= 1 / 120; }
  draw();
}
$('#again').addEventListener('click', start);
cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); pointer = [e.clientX - b.left, e.clientY - b.top, clock]; });
cv.addEventListener('pointerdown', e => { if (!done || calm.matches) return; const b = cv.getBoundingClientRect(); if (hop < 0) hop = 0; spark(e.clientX - b.left, e.clientY - b.top, 34, 1); });
let wide = innerWidth; addEventListener('resize', () => { if (innerWidth === wide && !calm.matches) return; wide = innerWidth; start(); });   // phones resize when the address bar hides
calm.addEventListener('change', () => { $('#again').hidden = false; start(); });
document.fonts.ready.then(start);
})();
