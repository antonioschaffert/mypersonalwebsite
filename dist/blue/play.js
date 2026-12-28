// Blue's yard. Type a word and Blue does the trick, or throw the ball: Blue runs, leaps, brings it back, and will not
// always let go. No libraries. Distances are in "dog units" (Blue is about 100 tall); S turns them into pixels.
(() => {
const $ = q => document.querySelector(q);
const calm = matchMedia('(prefers-reduced-motion: reduce)'), coarse = matchMedia('(pointer: coarse)');
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, rand = (a, b) => a + Math.random() * (b - a);
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const stage = $('.yard'), cv = $('#scene'), c = cv.getContext('2d'), say = $('#say'), note = $('#note');
const BG = '#0b0b0e', HOT = '#37dcf5', GOLD = '#ffc63b', CYAN = [55, 220, 245], CORAL = [255, 118, 88], SUN = [255, 198, 59], PINK = [255, 106, 122], VIOLET = [176, 122, 255], PARTY = [CORAL, SUN, PINK, VIOLET, CYAN];
const rgb = (k, a) => `rgba(${k[0] | 0},${k[1] | 0},${k[2] | 0},${a})`;

/* ---------- Layout, and the fence. The fence is painted dark, so it only shows where something lights it. ---------- */
let sharp = 2, W, H, dpr, S, F, top, h, fence, dogCv, dc, wall, wc, halo, hc;
const COARSE = 6, SOFT = 4;                                             // wide, soft light is drawn small and stretched: it looks the same and costs far less
function size() {
  W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(devicePixelRatio || 1, sharp); cv.width = W * dpr; cv.height = H * dpr;
  const head = H - stage.clientHeight, gap = W < 700 ? 20 : 38;
  F = Math.round(H - $('.desk').offsetHeight - gap * 2); S = Math.min((F - head) * .37 / 100, W * .62 / 170, 2.7); top = F - 122 * S;
  h = Math.min(W * .86 / 2.99, (top - head) * .84, 128 * S); stage.style.setProperty('--desk', F - head + gap + 'px');
  fence = Object.assign(document.createElement('canvas'), { width: W * dpr, height: F * dpr });
  const g = fence.getContext('2d'), bw = 31 * S, n = Math.ceil(W / bw) + 1, off = (W - n * bw) / 2; let seed = 7; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  g.scale(dpr, dpr); g.fillStyle = BG; g.fillRect(0, 0, W, F);
  for (let i = 0; i < W * top / 9000; i++) { g.fillStyle = `rgba(214,220,255,${.12 + dice() * .4})`; const r = .5 + dice() * .7; g.fillRect(dice() * W, dice() * (top - 20), r * 1.6, r * 1.6); }
  for (let i = 0; i < n; i++) {
    const x = off + i * bw + 1.2, w = bw - 2.4, t = top + (dice() - .5) * 5 * S, k = 6 * S, tilt = (dice() - .5) * 1.6 * S;
    g.beginPath(); g.moveTo(x, F); g.lineTo(x + tilt, t + k); g.lineTo(x + k + tilt, t); g.lineTo(x + w - k + tilt, t); g.lineTo(x + w + tilt, t + k); g.lineTo(x + w, F); g.closePath();
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fill(); g.globalCompositeOperation = 'source-over';
    const s = g.createLinearGradient(x, 0, x + w, 0); s.addColorStop(0, 'rgba(5,5,9,.72)'); s.addColorStop(.1, 'rgba(5,5,9,.2)'); s.addColorStop(.5, 'rgba(5,5,9,.06)'); s.addColorStop(.9, 'rgba(5,5,9,.26)'); s.addColorStop(1, 'rgba(5,5,9,.8)'); g.fillStyle = s; g.fill();
    g.save(); g.clip(); g.lineWidth = Math.max(1, .5 * S);                                                                     // grain, and the odd knot
    for (let l = 0; l < 3; l++) { const gx = x + w * (.2 + dice() * .6), b = (dice() - .5) * 7 * S; g.strokeStyle = `rgba(5,5,9,${.16 + dice() * .22})`; g.beginPath(); g.moveTo(gx, t); g.bezierCurveTo(gx + b, t + (F - t) * .35, gx - b, t + (F - t) * .7, gx + b * .4, F); g.stroke(); }
    if (dice() < .3) { const ky = lerp(t, F, .2 + dice() * .5), kx = x + w * (.35 + dice() * .3); for (const [r, a] of [[4.4, .3], [2.6, .55]]) { g.fillStyle = `rgba(5,5,9,${a})`; g.beginPath(); g.ellipse(kx, ky, r * S * .62, r * S, 0, 0, TAU); g.fill(); } }
    g.restore();
  }
  dogCv = Object.assign(document.createElement('canvas'), { width: 240 * S * dpr, height: 230 * S * dpr }); dc = dogCv.getContext('2d');
  wall = Object.assign(document.createElement('canvas'), { width: Math.ceil(W / COARSE), height: Math.ceil(F / COARSE) }); wc = wall.getContext('2d'); halo = Object.assign(document.createElement('canvas'), { width: Math.ceil(W / SOFT), height: Math.ceil(H / SOFT) }); hc = halo.getContext('2d');
}

/* ---------- Blue: a posed skeleton. A pose is a set of joints; every trick is a way of moving between them. ---------- */
const G = 104, MID = 86;                                                // the ground, and the middle of the body
const ik = (ax, ay, bx, by, l1, l2, dir) => { const d = clamp(Math.hypot(bx - ax, by - ay), 1, l1 + l2 - .05), a = Math.atan2(by - ay, bx - ax), k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * dir; return [ax + Math.cos(a + k) * l1, ay + Math.sin(a + k) * l1]; };
const hindTo = (hip, paw) => { const hk = [paw[0] - 6, paw[1] - 10.5]; return [hip, ik(...hip, ...hk, 16, 15, -1), hk, paw]; };
const foreTo = (sh, paw, bend = 1) => { const wr = [paw[0] - 2.4, paw[1] - 7]; return [sh, ik(...sh, ...wr, 14, 13.5, bend), wr, paw]; };
const SITLEGS = { hind: [[59, 88], [76, 86], [63, 98], [78, 100.6]], hindF: [[62, 88], [80, 87], [67, 98], [83, 100.6]] }, SITFORE = { front: [[85, 70], [85, 84], [87.5, 94], [91, 100.6]], frontF: [[89, 70], [90, 84], [93, 94], [97, 100.6]] };
const LOW = { hind: [[47, 90], [62, 87], [52, 99], [70, 101]], hindF: [[50, 91], [66, 89], [58, 99], [75, 101]], front: [[88, 94], [92, 99], [108, 101], [124, 101]], frontF: [[91, 94], [96, 98], [114, 100], [131, 100.6]] };
const POSE = {
  sit: { R: [57, 86], C: [81, 65], N: [87, 53], H: [101, 33], T: [46, 93], ta: Math.PI + .02, ha: .1, ...SITLEGS, ...SITFORE },
  paw: { R: [56, 86], C: [79, 64], N: [84, 51], H: [97, 31], T: [45, 93], ta: Math.PI + .02, ha: .02, ...SITLEGS, front: [[84, 68], [97, 71], [106, 62], [111, 55]], frontF: SITFORE.frontF },
  scratch: { R: [56, 86], C: [80, 68], N: [86, 58], H: [98, 41], T: [45, 93], ta: Math.PI + .02, ha: .3, hind: [[59, 87], [73, 77], [80, 64], [88, 57]], hindF: SITLEGS.hindF, ...SITFORE },
  bow: { R: [50, 60], C: [82, 85], N: [94, 82], H: [108, 72], T: [40, 52], ta: Math.PI + 1, ha: -.12, front: [[86, 89], [90, 97.5], [104, 100], [116, 100.8]], frontF: [[89, 89], [95, 97], [110, 99.6], [122, 100.6]], hind: hindTo([49, 64], [47, 100.6]), hindF: hindTo([54, 64], [53, 100.6]) },
  reach: { R: [58, 70], C: [79, 41], N: [86, 29], H: [98, 14], T: [47, 78], ta: Math.PI - .1, ha: -.5, front: [[82, 47], [95, 50], [104, 42], [109, 37]], frontF: [[85, 45], [99, 45], [107, 36], [111, 31]], hind: hindTo([56, 73], [54, 100.6]), hindF: hindTo([61, 73], [62, 100.6]) },
  dance: { R: [70, 70], C: [79, 40], N: [81, 27], H: [92, 11], T: [59, 78], ta: Math.PI - .2, ha: -.05, front: [[81, 46], [93, 52], [102, 45], [107, 39]], frontF: [[84, 44], [97, 48], [105, 40], [110, 34]], hind: hindTo([68, 73], [65, 100.6]), hindF: hindTo([73, 73], [76, 100.6]) },
  tug: { R: [44, 77], C: [79, 72], N: [91, 63], H: [105, 50], T: [33, 74], ta: Math.PI + .5, ha: -.05, front: foreTo([83, 77], [104, 100.6]), frontF: foreTo([86, 77], [110, 100.6]), hind: hindTo([44, 81], [55, 100.6]), hindF: hindTo([49, 81], [62, 100.6]) },
  pick: { R: [51, 62], C: [88, 69], N: [99, 72], H: [111, 83], T: [41, 55], ta: Math.PI + .7, ha: .42, front: foreTo([90, 75], [96, 100.6]), frontF: foreTo([94, 75], [102, 100.6]), hind: hindTo([50, 66], [47, 100.6]), hindF: hindTo([55, 66], [54, 100.6]) },
  dig: { R: [48, 58], C: [83, 78], N: [95, 82], H: [107, 85], T: [38, 50], ta: Math.PI + 1, ha: .34, front: foreTo([87, 84], [104, 99]), frontF: foreTo([90, 84], [110, 99]), hind: hindTo([47, 63], [43, 100.6]), hindF: hindTo([52, 63], [50, 100.6]) },
  down: { R: [45, 88], C: [82, 89], N: [91, 78], H: [103, 62], T: [35, 95], ta: Math.PI + .02, ha: .08, ...LOW },
  sleep: { R: [45, 88], C: [84, 92], N: [94, 88], H: [108, 85.5], T: [35, 95], ta: Math.PI + .02, ha: .06, ...LOW },
  back: { R: [50, 90], C: [84, 91], N: [96, 91], H: [110, 90], T: [39, 96], ta: Math.PI + .02, ha: -.16, hind: [[51, 86], [62, 73], [53, 62], [57, 53]], hindF: [[56, 86], [69, 75], [62, 63], [67, 55]], front: [[85, 85], [93, 74], [86, 64], [91, 59]], frontF: [[90, 85], [101, 76], [95, 66], [100, 61]] },
  tuck: { R: [60, 66], C: [85, 61], N: [92, 55], H: [102, 46], T: [51, 68], ta: Math.PI + .9, ha: .5, front: [[86, 67], [95, 75], [86, 81], [91, 86]], frontF: [[89, 67], [99, 74], [91, 81], [96, 85]], hind: [[60, 71], [74, 75], [64, 83], [71, 88]], hindF: [[64, 71], [78, 76], [69, 83], [76, 87]] },
};
const foot = ph => { ph = ((ph % 1) + 1) % 1; if (ph < .56) return [lerp(1, -1, ph / .56), 0]; const s = (ph - .56) / .44; return [lerp(-1, 1, s * s * (3 - 2 * s)), Math.sin(s * Math.PI)]; };
const stride = ph => { ph = ((ph % 1) + 1) % 1; if (ph < .34) return [lerp(.7, -.85, ph / .34), 0]; const s = (ph - .34) / .66; return [lerp(-.85, .7, s * s * (3 - 2 * s)) - Math.sin(s * TAU) * .32, Math.sin(s * Math.PI)]; };
let X, J, vx, vJ, yaw, yawTo, rot, face, gait, amp, run, w, sq, sqv, long, longv, ear, earv, headY, look, tilt, perk, wag, wagAt, open, pant, eyes, shiver, clock;
function leg(hind, ph, far, bob, b) {                                   // walking and galloping, mixed by speed
  const o = far ? 5 : 0, [ax, ay] = foot(hind ? ph + (far ? 0 : .5) : ph + (far ? .5 : 0)), [bx, by] = stride(ph + (hind ? 0 : .52) + (far ? .09 : 0));
  const fx = lerp(ax * 12 * amp, bx * 27, run), fy = lerp(ay * 9 * amp, by * (hind ? 13 : 17), run);
  if (!hind) { const sh = [91 + o - b.flex * 3, 68 + bob + b.c], paw = [94 + o + fx, 100.6 - fy], wr = [paw[0] - 2.4 - fy * .3, paw[1] - 7 + fy * .16]; return [sh, ik(...sh, ...wr, 14, 13.5, 1), wr, paw]; }
  const hp = [50 + o + b.flex * 5, 66 + bob + b.r], paw = [49 + o + fx + run * 3, 100.6 - fy], hk = [paw[0] - 6 - fy * .25, paw[1] - 10.5]; return [hp, ik(...hp, ...hk, 16, 15, -1), hk, paw];
}
const JOINTS = ['R', 'C', 'N', 'H', 'T'], LEGS = ['hind', 'hindF', 'front', 'frontF'];
function rig() {
  const a2 = gait * TAU, bob = Math.sin(a2 * 2) * 1.3 * amp * (1 - run) - Math.max(0, Math.sin(a2 + 2.4)) * 6 * run, b = { flex: Math.cos(a2) * run, c: Math.sin(a2) * 4.5 * run, r: -Math.sin(a2) * 4.5 * run };
  const st = { R: [51 + b.flex * 5, 62 + bob + b.r], C: [89 - b.flex * 3, 63 + bob * .6 + b.c], N: [97 + run * 3, 53 + bob * .5 + b.c * .8 + run * 3], H: [113 + run * 5, 35 + bob * .9 + b.c * .5 + run * 10], T: [41 + b.flex * 5, 55 + bob + b.r], ta: Math.PI + .42, ha: .1 - run * .06, hind: leg(true, gait, false, bob, b), hindF: leg(true, gait, true, bob, b), front: leg(false, gait, false, bob, b), frontF: leg(false, gait, true, bob, b) };
  const keys = Object.keys(w).filter(k => w[k] > .001), sum = keys.reduce((s, k) => s + w[k], 0), over = Math.max(1, sum), rest = Math.max(0, 1 - sum), mix = get => keys.reduce((v, k) => v + get(POSE[k]) * w[k] / over, get(st) * rest);
  const r = { ta: mix(p => p.ta), ha: mix(p => p.ha) }; for (const k of JOINTS) r[k] = [0, 1].map(d => mix(p => p[k][d])); for (const k of LEGS) r[k] = [0, 1, 2, 3].map(i => [0, 1].map(d => mix(p => p[k][i][d])));
  const nudge = (k, dx, dy) => { r[k][3][0] += dx; r[k][3][1] += dy; r[k][2][0] += dx * .85; r[k][2][1] += dy * .85; r[k][1][0] += dx * .3; r[k][1][1] += dy * .3; }, T = clock;
  r.flip = 1 - 2 * w.back; r.ha += look * (1 - w.back) + tilt - perk * .1 + Math.sin(a2 * 2 + 1) * .035 * amp; r.H[1] -= perk * 3 * (1 - w.back);
  if (w.bow > .01) { const s = Math.sin(T * 21) * 2.2 * w.bow; r.R[0] += s; r.T[0] += s; }
  if (w.dig > .01) for (const [k, p] of [['front', 0], ['frontF', Math.PI]]) { const u = T * 27 + p; nudge(k, (Math.cos(u) * 13 - 7) * w.dig, Math.min(0, -Math.sin(u) * 11) * w.dig); r.R[0] += Math.sin(T * 27) * .5; }
  if (w.back > .01) for (const [i, k] of LEGS.entries()) { const u = T * 11 + i * 1.7; nudge(k, Math.cos(u) * 5 * w.back, Math.sin(u) * 4 * w.back); }
  if (w.scratch > .01) nudge('hind', Math.sin(T * 38) * 4 * w.scratch, Math.cos(T * 38) * 5 * w.scratch);
  if (w.dance > .01) for (const [k, p] of [['front', 0], ['frontF', 2.6]]) nudge(k, Math.cos(T * 12.5 + p) * 4 * w.dance, Math.sin(T * 12.5 + p) * 9 * w.dance);
  if (w.paw > .01 && doing.wave) nudge('front', Math.sin(T * 13) * 4, Math.cos(T * 13) * 5 - 6);
  if (shiver > .01) { const s = Math.sin(T * 52) * shiver; r.H[0] += s * 2.4; r.C[1] += s * 1.6; r.R[1] -= s * 1.6; r.ha += Math.sin(T * 52 + 1) * .3 * shiver; }
  const C = Math.cos(r.ha), s = Math.sin(r.ha); r.P = (a, b2) => { const f = b2 * r.flip; return [r.H[0] + a * C - f * s, r.H[1] + a * s + f * C]; };
  return r;
}
// Squash and stretch: `sq` is up and down (keeping about the same volume), `long` is nose to tail.
const wide = () => 1 - sq * .62 + long, tall = () => 1 + sq - long * .35, side = () => Math.cos(yaw) < 0 ? -1 : 1, turned = () => side() * Math.max(.2, Math.abs(Math.cos(yaw)));
const place = ([x, y]) => { const a = rot * side(), C = Math.cos(a), s = Math.sin(a), lx = (x - MID) * turned() * wide(), ly = (y - G) * tall() + 42; return [X + (lx * C - ly * s) * S, F - J * S + (lx * s + ly * C - 42) * S]; };
const mouth = () => place(rig().P(20, 10));
function cap(p, x1, y1, r1, x2, y2, r2) {
  const d = Math.hypot(x2 - x1, y2 - y1);
  if (d <= Math.abs(r1 - r2) + .01) { const b = r1 > r2, R = Math.max(r1, r2); p.moveTo((b ? x1 : x2) + R, b ? y1 : y2); p.arc(b ? x1 : x2, b ? y1 : y2, R, 0, TAU); return; }
  const a = Math.atan2(y2 - y1, x2 - x1), b = Math.acos((r1 - r2) / d);
  p.moveTo(x1 + r1 * Math.cos(a + b), y1 + r1 * Math.sin(a + b)); p.arc(x1, y1, r1, a + b, a - b + TAU); p.arc(x2, y2, r2, a - b, a + b); p.closePath();
}
function paintDog() {
  const c = dc, r = rig(), { R, C, N: K, T: Tb, P } = r, low = clamp(w.down + w.sleep + w.back, 0, 1), still = clamp(w.sit + w.paw + w.scratch + low, 0, 1), o = open, f = r.flip;
  const breath = Math.sin(clock * (w.sleep > .5 ? 1.5 : pant > .2 ? 11 : 1.9)) * (w.sleep > .5 ? 1.1 : pant > .2 ? .6 : .35) * (1 - amp);
  const tail = [Tb], tr = [3, 4.4, 5.6, 5.8, 4.2, 1.2]; let ang = r.ta + wag * lerp(.5, .16, still), q = Tb;
  for (let i = 0; i < 5; i++) { q = [q[0] + Math.cos(ang) * 7.6, J > 1 || rot ? q[1] + Math.sin(ang) * 7.6 : Math.min(q[1] + Math.sin(ang) * 7.6, G - 5)]; tail.push(q); ang += lerp(.16, .02, still) + wag * .13 - ear * .16 + Math.sin(gait * TAU * 2 - i) * .05 * amp; }
  const legs = (p, L, hind, g) => { const k = hind ? [10.5, 6, 3.1, 3.2] : [7.5, 4.6, 3.2, 3.2]; for (let i = 0; i < 3; i++) cap(p, ...L[i], k[i] + g, ...L[i + 1], k[i + 1] + g); cap(p, ...L[3], 3.2 + g, L[3][0] + 3.4, L[3][1] + .5 * f, 2.7 + g); };
  const rr = lerp(13, 14.5, low), rc = lerp(15.2, 11.5, low), rk = lerp(11.5, 9.5, low);
  const body = g => {
    const p = new Path2D(); for (let i = 0; i < 5; i++) cap(p, ...tail[i], tr[i] + g, ...tail[i + 1], tr[i + 1] + g);
    cap(p, ...R, rr + g, ...C, rc + breath + g); cap(p, ...C, lerp(13.5, 11, low) + breath + g, ...K, rk + g); cap(p, ...K, rk + g, ...P(-2, 2), 8.2 + g);
    cap(p, ...P(0, 0), 10.4 + g, ...P(5, 1.6), 8.6 + g); cap(p, ...P(5, 2.4 - o), 7.6 - o * .8 + g, ...P(19, 5 - o * 1.8), 4.5 - o * .7 + g); cap(p, ...P(3, 4.5), 6 + g, ...P(16 - o * 2.5, 7 + o * 8), 2.8 + g);
    legs(p, r.hind, true, g); legs(p, r.front, false, g); return p;
  };
  const far = g => { const p = new Path2D(); legs(p, r.hindF, true, g); legs(p, r.frontF, false, g); return p; };
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, dogCv.width, dogCv.height); c.scale(S * dpr, S * dpr); c.translate(120, 160); c.translate(0, -42); c.rotate(rot * side()); c.translate(0, 42); c.scale(turned() * wide(), tall()); c.translate(-MID, -G); c.lineCap = c.lineJoin = 'round';
  c.fillStyle = BG; c.fill(far(2.6)); c.fill(body(3)); c.fillStyle = '#1a7886'; c.fill(far(.8)); c.fillStyle = BG; c.fill(far(-.8));
  c.save(); c.shadowColor = HOT; c.shadowBlur = 9 * S * dpr; c.fillStyle = HOT; c.fill(body(1)); c.restore(); c.fillStyle = BG; c.fill(body(-.9));
  const line = (col, wd, p) => { c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); c.moveTo(...p[0]); p.length === 3 ? c.quadraticCurveTo(...p[1], ...p[2]) : c.bezierCurveTo(...p[1], ...p[2], ...p[3]); c.stroke(); };
  if (pant > .05 && !carrying()) { const l = pant * (5 + Math.sin(clock * 17) * 1.4); c.save(); c.shadowColor = '#ff6a7a'; c.shadowBlur = 5 * S * dpr; line('#ff6a7a', 3.4, [P(10.5, 8.4), P(15.5, 9 + o * 3), P(16.5, 10.5 + o * 3 + l)]); c.restore(); }
  c.save(); c.shadowColor = GOLD; c.shadowBlur = 5 * S * dpr; c.strokeStyle = GOLD; c.lineWidth = 1.65;
  const q0 = r.hind[0], gold = new Path2D(), sweep = (a, b, d) => { gold.moveTo(...a); gold.quadraticCurveTo(...b, ...d); };             // all in one stroke: one glow to work out, not eight
  sweep([q0[0] + 5, q0[1] - 9 * f], [q0[0] + 13, q0[1] - 4 * f], [q0[0] + 10, q0[1] + 7 * f]); gold.moveTo(...tail[1]); gold.bezierCurveTo(...tail[2], ...tail[3], ...tail[4]); sweep(P(20, 8.2 - o * 1.2), P(14, 9.4 - o * 1.8), P(9.5, 6.6 + o * 1.4)); sweep(P(3.4, -5.2), P(6.6, -7.6 - perk * .8), P(9.4, -4.6));
  if (low < .02) { sweep([K[0] + 5, K[1] + 2], [K[0] + 7, K[1] + 9], [K[0] + 1, K[1] + 14]); sweep([K[0] - 2, K[1] + 5], [K[0], K[1] + 12], [K[0] - 6, K[1] + 17]); c.stroke(gold); }
  else { c.stroke(gold); c.shadowBlur = 0; c.globalAlpha = 1 - low; line(GOLD, 1.7, [[K[0] + 5, K[1] + 2], [K[0] + 7, K[1] + 9], [K[0] + 1, K[1] + 14]]); line(GOLD, 1.7, [[K[0] - 2, K[1] + 5], [K[0], K[1] + 12], [K[0] - 6, K[1] + 17]]); } c.restore();
  if (eyes === 1) line(HOT, 1.5, [P(5, -1), P(7, .4), P(9, -1)]); else if (eyes === 2) line(HOT, 1.7, [P(4.6, -.4), P(7, -3.4), P(9.4, -.4)]); else { c.fillStyle = HOT; c.beginPath(); c.arc(...P(7, -1.4), 1.65 + perk * .35, 0, TAU); c.fill(); }
  c.fillStyle = HOT; c.beginPath(); c.ellipse(...P(22, 2.4 - o * 1.8), 2.9, 2.3, r.ha + .2, 0, TAU); c.fill();
  const er = .12 - perk * .5 + Math.sin(gait * TAU * 2 + 2) * .16 * amp + ear + w.back * .5, ec = Math.cos(er), es = Math.sin(er), E = (a, b) => P(-3 + a * ec - b * es, -5 + a * es + b * ec);
  c.beginPath(); c.moveTo(...E(-1, -2)); c.bezierCurveTo(...E(-8, 1), ...E(-11, 13), ...E(-6, 17)); c.bezierCurveTo(...E(-1, 20), ...E(4, 11), ...E(4, 1)); c.fillStyle = BG; c.fill(); c.strokeStyle = HOT; c.lineWidth = 1.8; c.stroke(); line(GOLD, 1.5, [E(-3.6, 4), E(-6.4, 9), E(-4.4, 13)]);
}

/* ---------- Things: the rubber ball, bones, sparks, neon words, one squirrel ---------- */
let ball, bone, squirrel, hand = null, party = 0, pet = 0;
const sparks = [], words = [], flashes = [];
const thing = kind => ({ kind, r: kind === 'ball' ? 7.5 : 5, x: W / 2, y: F - 7.5 * S, vx: 0, vy: 0, a: 0, by: null, grip: 0, sq: 0, sqv: 0, thrown: false, trail: [], from: null, back: 0 });
const carrying = () => ball && ball.by === 'mouth' || bone && bone.by === 'mouth';
function spark(x, y, n, power = 1, col, up = .9) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 140 * S * power * (.4 + Math.random() * 2.2); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140 * S * power * up, life: rand(.4, 1.2), age: 0, col: Array.isArray(col?.[0]) ? col[Math.random() * col.length | 0] : col || PARTY[Math.random() * 4 | 0] }); } }
function fly(o, dt) {                                                   // falls, bounces, rolls. Returns how hard it hit the ground.
  const f = F - o.r * S, edge = 120 * S; let hit = 0;
  o.vy += 1500 * S * dt; o.x += o.vx * dt; o.y += o.vy * dt;
  if (o.y >= f) { hit = o.vy; o.y = f; if (o.vy > 95 * S) { o.vy *= o.kind === 'ball' ? -.74 : -.42; o.vx *= .88; } else { hit = 0; o.vy = 0; o.vx *= Math.exp(-dt * 1.5); } }
  if (o.x < -edge) { o.x = -edge; o.vx = Math.abs(o.vx) * .4; } else if (o.x > W + edge) { o.x = W + edge; o.vx = -Math.abs(o.vx) * .4; }
  return hit;
}
function moveThing(o, dt) {
  if (o.by === 'hand') {                                                // in your hand it hangs on a spring, so it lags and swings
    o.vx += ((hand.x - o.x) * 620 - o.vx * 30) * dt; o.vy += ((hand.y - o.y) * 620 - o.vy * 30) * dt; o.x += o.vx * dt; o.y = Math.min(F - o.r * S, o.y + o.vy * dt);
  } else if (o.by === 'mouth') { const [x, y] = mouth(); o.grip = Math.min(1, o.grip + dt * 13); const nx = lerp(o.x, x, o.grip), ny = lerp(o.y, y, o.grip); o.vx = (nx - o.x) / dt; o.vy = (ny - o.y) / dt; o.x = nx; o.y = ny; }
  else { const hit = fly(o, dt); if (hit > 0) { o.sqv -= clamp(hit / S / 90, 0, 9); if (o.kind === 'ball' && hit > 420 * S) spark(o.x, F, 5, .5, CORAL); } }
  o.a += (o.by ? 0 : o.vx / (o.r * S)) * dt; o.sqv += -o.sq * 700 * dt - o.sqv * 9 * dt; o.sq = clamp(o.sq + o.sqv * dt, -.42, .42); o.back *= Math.exp(-dt * 9);
  o.trail.push([o.x, o.y]); if (o.trail.length > 26) o.trail.shift();
}
// Neon words Blue "says". Every letter is a little tube that pops out on a spring.
const curve = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
const GLYPH = {
  W: [.95, [[0, 0], [.22, 1], [.47, .28], [.72, 1], [.95, 0]]], O: [.78, curve(30, t => [.39 + .39 * Math.sin(t * TAU), .5 - .5 * Math.cos(t * TAU)])], F: [.6, [[.6, 0], [.04, 0], [.04, 1]], [[.04, .48], [.48, .48]]], z: [.8, [[0, 0], [.8, 0], [0, 1], [.8, 1]]],
  '?': [.62, curve(24, t => { const a = lerp(Math.PI * 1.05, Math.PI * 2.55, t); return [.31 + .31 * Math.cos(a), .3 + .3 * Math.sin(a)]; }).concat([[.31, .74]]), [[.31, .97], [.31, 1]]], '!': [.1, [[.05, 0], [.05, .7]], [[.05, .97], [.05, 1]]],
  h: [1, curve(40, t => { const a = t * TAU; return [.5 + .5 * Math.sin(a) ** 3, .46 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 32]; })],
};
function word(s, x, y, o = {}) { words.push({ s, x, y, t: 0, vx: 0, vy: -26, z: 24, life: 1.25, col: CORAL, lean: 0, ...o }); if (words.length > 14) words.shift(); }
const path = (g, paths) => { g.beginPath(); for (const p of paths) p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); };
function tube(paths, col, on, wd) { path(c, paths); c.strokeStyle = rgb(col, .16 * on); c.lineWidth = wd * 1.9; c.stroke(); c.strokeStyle = rgb(col, on); c.lineWidth = wd; c.stroke(); c.strokeStyle = rgb(col.map(v => lerp(v, 255, .82)), on); c.lineWidth = wd * .45; c.stroke(); }
function haloTube(paths, col, on, wd) { path(hc, paths); for (let g = 1; g < 7; g++) { const u = g / 6; hc.strokeStyle = rgb(col, (.02 + .11 * (1 - u) ** 2) * on); hc.lineWidth = wd * (1.5 + 8 * u ** 1.4); hc.stroke(); } }
const lit = o => o.t > o.life - .3 ? (Math.sin(o.t * 97) > -.2 ? clamp((o.life - o.t) / .3, 0, 1) : .1) : 1;
const paintWord = o => wordTubes(o, (paths, on, wd) => tube(paths, o.col, on, wd));
function wordTubes(o, each) {
  const chars = [...o.s], full = chars.reduce((s, k) => s + GLYPH[k][0] + .26, -.26), z = o.z * S; let at = -full / 2;
  chars.forEach((k, i) => {
    const [gw, ...paths] = GLYPH[k], t = Math.max(0, o.t - i * .035), pop = 1 - Math.exp(-t * 8) * Math.cos(t * 27), a = Math.exp(-t * 3.4) * Math.sin(t * 24 + i * 1.3) * .24 + o.lean, C = Math.cos(a), s = Math.sin(a), cx = (at + gw / 2) * z, tall2 = pop * (1 + Math.exp(-t * 5) * Math.sin(t * 30) * .3);
    each(paths.map(p => p.map(([x, y]) => { const lx = (x - gw / 2) * z * pop, ly = (y - .5) * z * tall2; return [o.x + cx * Math.min(1, pop) + lx * C - ly * s, o.y + lx * s + ly * C]; })), lit(o), Math.max(1.6, z * .085)); at += gw + .26;
  });
}
function paintBall(o) {
  const r = o.r * S;
  if (o.trail.length > 4 && !o.by) { c.globalCompositeOperation = 'lighter'; for (let i = 1; i < o.trail.length; i++) { const u = i / o.trail.length, [x0, y0] = o.trail[i - 1], [x1, y1] = o.trail[i]; if (Math.hypot(x1 - x0, y1 - y0) < .8) continue; c.strokeStyle = rgb(CORAL, .34 * u * u); c.lineWidth = r * 1.7 * u; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } c.globalCompositeOperation = 'source-over'; }
  const tugged = o.from, end = tugged ? [o.x, o.y] : null, L = tugged ? Math.hypot(end[0] - o.from[0], end[1] - o.from[1]) : 0;
  if (tugged && L > r * .5) {                                           // rubber between a hand and a mouth: fat ends, thin middle
    const a = Math.atan2(end[1] - o.from[1], end[0] - o.from[0]), k = L / r, big = r / (1 + k * .045), thin = Math.max(1.6, r / (1 + k * .5)), strain = clamp(k / 24, 0, 1), col = CORAL.map(v => lerp(v, 255, strain * .5));
    c.save(); c.translate(...o.from); c.rotate(a); const shape = () => { c.beginPath(); c.arc(0, 0, big, Math.PI * .4, Math.PI * 1.6); c.bezierCurveTo(L * .22, -thin, L * .4, -thin, L * .5, -thin); c.bezierCurveTo(L * .6, -thin, L * .78, -thin, L + big * Math.cos(Math.PI * .6), -big * Math.sin(Math.PI * .6)); c.arc(L, 0, big, -Math.PI * .6, Math.PI * .6); c.bezierCurveTo(L * .78, thin, L * .6, thin, L * .5, thin); c.bezierCurveTo(L * .4, thin, L * .22, thin, big * Math.cos(Math.PI * .4), big * Math.sin(Math.PI * .4)); c.closePath(); };
    shape(); c.fillStyle = BG; c.fill(); c.fillStyle = rgb(col, .3 + strain * .4); c.fill(); c.shadowColor = rgb(CORAL, 1); c.shadowBlur = 9 * S * dpr; c.strokeStyle = rgb(col, 1); c.lineWidth = 2 * S; c.stroke(); c.restore(); return;
  }
  const sp = Math.hypot(o.vx, o.vy) / S, st = o.by === 'mouth' ? 0 : clamp(sp / 3600, 0, .3), va = Math.atan2(o.vy, o.vx), gr = o.y > F - o.r * S - 2 ? 1 : 0;
  c.save(); c.translate(o.x, o.y + gr * r); c.scale(1 - o.sq * .75, 1 + o.sq); c.translate(0, -gr * r); c.rotate(va); c.scale(1 + st, 1 - st * .6); c.rotate(-va);
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fillStyle = BG; c.fill(); const inner = c.createRadialGradient(-r * .3, -r * .35, 0, 0, 0, r); inner.addColorStop(0, rgb([255, 190, 165], .85)); inner.addColorStop(.5, rgb(CORAL, .55)); inner.addColorStop(1, rgb(CORAL, .3)); c.fillStyle = inner; c.fill();
  c.save(); c.shadowColor = rgb(CORAL, 1); c.shadowBlur = 8 * S * dpr; c.strokeStyle = rgb([255, 150, 125], 1); c.lineWidth = 1.9 * S; c.stroke(); c.restore();
  c.rotate(o.a); c.strokeStyle = 'rgba(255,236,226,.92)'; c.lineWidth = 1.25 * S; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 1.25, 0, r * .92, s > 0 ? Math.PI * .73 : -Math.PI * .27, s > 0 ? Math.PI * 1.27 : Math.PI * .27); c.stroke(); }
  c.restore();
}
function paintBone(o) {
  c.save(); c.translate(o.x, o.y); c.rotate(o.by ? .12 * side() : o.a * .5); c.scale(S, S);
  const p = g => { const q = new Path2D(); cap(q, -8, 0, 2.6 + g, 8, 0, 2.6 + g); for (const [x, y] of [[-10, -2.8], [-10, 2.8], [10, -2.8], [10, 2.8]]) { q.moveTo(x + 3.6 + g, y); q.arc(x, y, 3.6 + g, 0, TAU); } return q; };
  c.shadowColor = GOLD; c.shadowBlur = 10 * S * dpr; c.fillStyle = GOLD; c.fill(p(.8)); c.shadowBlur = 0; c.fillStyle = '#2a2210'; c.fill(p(-.8)); c.restore();
}
function paintSquirrel(o) {
  const u = o.x / S * .09, hop = Math.abs(Math.sin(u)) * 5, s = .92;
  c.save(); c.translate(o.x, top - hop * S + 1); c.scale(S * o.dir * s, S * s); c.rotate(Math.cos(u) * .2 * (o.dir)); c.lineCap = 'round';
  const p = g => { const q = new Path2D(); cap(q, -6, -7, 5 + g, 5, -9, 3.8 + g); cap(q, 5, -9, 3.6 + g, 10, -13, 3.7 + g); cap(q, 10, -13, 3.4 + g, 14, -12, 1.9 + g); cap(q, 8.5, -17, 1.6 + g, 8, -19.4, .9 + g); cap(q, 4, -6, 2 + g, 7 + Math.sin(u * 2) * 4, -.5, 1.2 + g); cap(q, -6, -5, 3 + g, -7 - Math.sin(u * 2) * 5, -.5, 1.3 + g);
    let a = [-9, -7]; const t = [[-15, -8, 4], [-20, -14, 5.4], [-19, -22, 5.6], [-13, -26, 4.6], [-9, -23, 2]]; let r = 2.6; for (const [x, y, r2] of t) { const b = [x, y + Math.sin(clock * 20 + x) * .8]; cap(q, ...a, r + g, ...b, r2 + g); a = b; r = r2; } return q; };
  c.shadowColor = '#ff8c5c'; c.shadowBlur = 7 * S * dpr; c.fillStyle = '#ff8c5c'; c.fill(p(.7)); c.shadowBlur = 0; c.fillStyle = BG; c.fill(p(-.7)); c.fillStyle = '#ffd9c4'; c.beginPath(); c.arc(11, -13.6, .9, 0, TAU); c.fill(); c.restore();
}

/* ---------- 2027. Each number is one rubber tube: every point is on a spring and tugs at its neighbors. ---------- */
const N = 60, AFTER = [[255, 140, 92], [255, 106, 122], [196, 132, 250], [255, 198, 59]];
const bez = (a, b, d, e) => curve(50, t => { const u = 1 - t; return [0, 1].map(k => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * d[k] + t * t * t * e[k]); });
const arc = (x, y, rx, ry, a, b, round = 2) => curve(90, u => { const t = lerp(a, b, u), k = 2 / round, C = Math.cos(t), s = Math.sin(t); return [x + rx * Math.sign(C) * Math.abs(C) ** k, y + ry * Math.sign(s) * Math.abs(s) ** k]; });
function even(pts, corner) {
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const out = []; let j = 1; for (let i = 0; i < N; i++) { const d = at.at(-1) * i / (N - 1); while (j < pts.length - 1 && at[j] < d) j++; const t = clamp((d - at[j - 1]) / (at[j] - at[j - 1] || 1), 0, 1); out.push([lerp(pts[j - 1][0], pts[j][0], t), lerp(pts[j - 1][1], pts[j][1], t)]); }
  if (corner) out[closest(out, corner)] = corner; return out;
}
const closest = (pts, [x, y]) => pts.reduce((best, p, i) => Math.hypot(p[0] - x, p[1] - y) < Math.hypot(pts[best][0] - x, pts[best][1] - y) ? i : best, 0);
const TWO = even([...arc(.31, .28, .27, .28, Math.PI * 1.02, TAU), ...bez([.58, .28], [.58, .52], [.2, .7], [.03, 1]), [.6, 1]], [.03, 1]);
const SHAPES = [TWO, even(arc(.31, .5, .28, .5, -Math.PI / 2, Math.PI * 1.5, 2.35)), TWO, even([[.02, 0], [.6, 0], ...bez([.6, 0], [.42, .3], [.25, .62], [.21, 1])], [.6, 0])];
const KNOT = [closest(TWO, [.03, 1]), closest(SHAPES[1], [.03, .5]), closest(TWO, [.03, 1]), 0];     // where the leash is tied
const TIPS = [[0, KNOT[0], N - 1], [], [0, KNOT[2], N - 1], [0, closest(SHAPES[3], [.6, 0]), N - 1]];       // corners and ends: a pull near one takes hold of it
const NATURAL = SHAPES.map(d => d.slice(1).map((p, k) => Math.hypot(p[0] - d[k][0], p[1] - d[k][1])));
const ROPE = SUN; let nums = [], leash = null, numHand = null;
const slot = i => [W / 2 - 2.99 * h / 2 + .79 * h * i, top - h - 2 * S];
const waiting = i => [W + 9 * S - SHAPES[i][KNOT[i]][0] * h, F - h - 3 * S];
const number = (i, [x, y], state) => ({ i, x, y, state, t: 0, lit: 0, tug: 0, pts: SHAPES[i].map(() => ({ x: 0, y: 0, vx: 0, vy: 0 })) });
const inPlace = () => { nums = [0, 1, 2, 3].map(i => Object.assign(number(i, slot(i), 'home'), { lit: 1, t: 9 })); leash = null; };
const pointOf = (n, k) => [n.x + SHAPES[n.i][k][0] * h + n.pts[k].x, n.y + SHAPES[n.i][k][1] * h + n.pts[k].y];
function stepNumber(n, dt) {
  const home = SHAPES[n.i], d = n.pts, ring = n.i === 1, was = [n.x, n.y]; n.t += dt;
  if (n.state === 'fly') {                                              // off the leash, up onto the fence
    const T = .66, u = clamp(n.t / T, 0, 1), [sx, sy] = slot(n.i); n.x = lerp(n.from[0], sx, u * (2 - u) * .5 + u * .5); n.y = lerp(n.from[1], sy, u) - 4 * 46 * S * u * (1 - u);
    if (u >= 1) { n.state = 'home'; n.t = 0; n.lit = 1; d.forEach((q, k) => { q.vy += (1 - home[k][1]) * h * 11; q.vx += (home[k][0] - .31) * h * 5; }); spark(sx + .31 * h, top, 26, 1, AFTER[n.i]); flashes.push({ x: sx + .31 * h, y: sy + h / 2, col: AFTER[n.i], t: .1 }); for (const m of nums) if (m !== n && m.state === 'home') m.pts.forEach((q, k) => { q.vy -= (1 - home[k][1]) * h * 2.4; }); }
  }
  const mx = n.x - was[0], my = n.y - was[1], K0 = n.state === 'tied' ? 46 : n.state === 'fly' ? 250 : 0, fresh = n.state === 'home' ? smooth(.5, 0, n.t) : 0;
  for (const q of d) { q.x -= mx * .55; q.y -= my * .55; }
  d.forEach((q, k) => { const a = d[k ? k - 1 : ring ? N - 2 : 0], b = d[k < N - 1 ? k + 1 : ring ? 1 : N - 1], K = K0 || lerp(210, 640, home[k][1]) - fresh * 60, D = n.state === 'tied' ? 13 : 4.6; q.ax = -K * q.x - D * q.vx + 5200 * (a.x + b.x - 2 * q.x) + 26 * (a.vx + b.vx - 2 * q.vx); q.ay = -K * q.y - D * q.vy + 5200 * (a.y + b.y - 2 * q.y) + 26 * (a.vy + b.vy - 2 * q.vy); });
  d.forEach(q => { q.vx += q.ax * dt; q.vy += q.ay * dt; q.x += q.vx * dt; q.y += q.vy * dt; });
  const pull = (k, x, y, e) => { const q = d[k]; q.x = lerp(q.x, x - n.x - home[k][0] * h, e); q.y = lerp(q.y, y - n.y - home[k][1] * h, e); q.vx = q.vy = 0; };
  if (n.state === 'tied' && leash) pull(KNOT[n.i], ...leash.to, .5);
  if (numHand && numHand.n === n) { const hx = n.x + home[numHand.k][0] * h, hy = n.y + home[numHand.k][1] * h, l = Math.hypot(numHand.x - hx, numHand.y - hy) || 1, r = 1.2 * h * (1 - Math.exp(-l / (1.2 * h))) / l; pull(numHand.k, hx + (numHand.x - hx) * r, hy + (numHand.y - hy) * r, .3); }
  if (ring) { const z = d[N - 1], m = numHand && numHand.n === n && numHand.k === N - 1 ? z : d[0]; Object.assign(m === z ? d[0] : z, { x: m.x, y: m.y, vx: m.vx, vy: m.vy }); }
  if (n.state === 'home') for (const o of [ball, bone]) if (o && !o.by && o.y < top + 9 * S && Math.hypot(o.vx, o.vy) > 120 * S) d.forEach((q, k) => { const [x, y] = pointOf(n, k), l = Math.hypot(x - o.x, y - o.y); if (l < 15 * S) { q.vx += o.vx * .09; q.vy += o.vy * .09; } });
}
function glass(n) { const strain = n.state === 'tied' ? leash?.strain || 0 : 0; return [n.lit ? AFTER[n.i] : CYAN.map(v => lerp(v, 255, strain * .6)), n.state === 'home' && n.t < .4 && n.t > .06 ? (Math.sin(n.t * 90) > -.3 ? 1.15 : .35) : 1]; }
function haloNumber(n) { const [col, on] = glass(n), wd = Math.max(3, h * .042); hc.beginPath(); SHAPES[n.i].forEach((_, k) => { const [x, y] = pointOf(n, k); k ? hc.lineTo(x, y) : hc.moveTo(x, y); }); if (n.i === 1) hc.closePath(); for (let g = 4; g < 14; g++) { const u = g / 13; hc.strokeStyle = rgb(col, (.014 + .075 * (1 - u) ** 3) * on); hc.lineWidth = wd * (1.4 + 10 * u ** 1.5); hc.stroke(); } }
function paintNumber(n) {
  const p = SHAPES[n.i].map((_, k) => pointOf(n, k)), wd = Math.max(3, h * .042), [col, on] = glass(n);
  const thin = NATURAL[n.i].map((f, k) => clamp(f * h / (Math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]) || 1), .32, 1.12)); let far = 0; for (const v of thin) far = Math.max(far, Math.abs(v - 1)); let r = thin; if (far > .05) for (let i = 0; i < 3; i++) r = r.map((v, k) => (r[Math.max(0, k - 1)] + 2 * v + r[Math.min(r.length - 1, k + 1)]) / 4);
  c.beginPath(); p.forEach(([x, y], k) => k ? c.lineTo(x, y) : c.moveTo(x, y)); if (n.i === 1) c.closePath();
  c.globalCompositeOperation = 'lighter'; for (const [a, z] of [[.1, 1.45], [.08, 1.9], [.06, 2.5]]) { c.strokeStyle = rgb(col, a * on); c.lineWidth = wd * z; c.stroke(); } c.globalCompositeOperation = 'source-over';
  for (const [k, z] of [[col, 1], [col.map(v => lerp(v, 255, .82)), .48]]) { c.strokeStyle = rgb(k.map(v => lerp(12, v, Math.min(1, on))), 1); if (far <= .05) { c.lineWidth = wd * z; c.stroke(); } else for (let j = 1; j < N; j++) { c.lineWidth = wd * z * r[j - 1]; c.beginPath(); c.moveTo(...p[j - 1]); c.lineTo(...p[j]); c.stroke(); } if (far > .05) { c.beginPath(); p.forEach(([x, y], q) => q ? c.lineTo(x, y) : c.moveTo(x, y)); } }
}
function leashLine() { const { from, to, strain, slack } = leash, L = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1, nx = -(to[1] - from[1]) / L, ny = (to[0] - from[0]) / L; return curve(26, t => { const z = Math.sin(clock * 118) * Math.sin(t * TAU) * strain * 2.2 * S; return [lerp(from[0], to[0], t) + nx * z, lerp(from[1], to[1], t) + ny * z + Math.sin(t * Math.PI) * slack * 26 * S]; }); }
function paintLeash() { const { to, strain } = leash; tube([leashLine()], ROPE.map(v => lerp(v, 255, strain * .5)), 1, lerp(2.5, 1.35, strain) * S); c.beginPath(); c.arc(...to, 3.4 * S, 0, TAU); c.strokeStyle = rgb(ROPE, 1); c.lineWidth = 1.6 * S; c.stroke(); }
function glowAt(x, y, R, k, a, mid) { const g = hc.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, rgb(k, a)); if (mid) g.addColorStop(.3, rgb(k, mid)); g.addColorStop(1, rgb(k, 0)); hc.fillStyle = g; hc.fillRect(x - R, y - R, R * 2, R * 2); }

/* ---------- The picture ---------- */
function draw() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.globalCompositeOperation = 'source-over'; c.fillStyle = BG; c.fillRect(0, 0, W, H); c.lineCap = c.lineJoin = 'round'; paintDog();
  const lamps = [[X + side() * 6 * S, F - (J + 52) * S, 150, CYAN, .12], [W / 2, F, 420, CYAN, .035]];
  if (ball && !debut) lamps.push([ball.x, ball.y, 175, CORAL, .3 + clamp(Math.abs(ball.sq), 0, .3)]); if (bone) lamps.push([bone.x, bone.y, 120, SUN, .24]); if (squirrel) lamps.push([squirrel.x, top - 10 * S, 80, CORAL, .2]);
  for (const n of nums) { const [x, y] = [n.x + n.pts[30].x + .31 * h, n.y + h * .55 + n.pts[30].y]; if (x < W + 60 * S) lamps.push([x, y, h / S * 1.5, n.lit ? AFTER[n.i] : CYAN, n.state === 'home' ? .2 : .26]); }
  for (const o of words) lamps.push([o.x, o.y, o.z * 4.5, o.col, .2 * lit(o)]); for (const f of flashes) lamps.push([f.x, f.y, 420, f.col, .34 * (1 - f.t / .7) ** 2]);
  if (party > .01) for (let i = 0; i < 4; i++) lamps.push([W / 2 + Math.sin(clock * 1.7 + i * 1.9) * W * .42, F - (75 + Math.sin(clock * 2.3 + i * 2.6) * 45) * S, 130, PARTY[(i + Math.floor(clock * 2)) % 5], .3 * party]);
  wc.setTransform(1 / COARSE, 0, 0, 1 / COARSE, 0, 0); wc.globalCompositeOperation = 'source-over'; wc.fillStyle = BG; wc.fillRect(0, 0, W + COARSE, F + COARSE); wc.globalCompositeOperation = 'lighter';
  for (const [x, y, r, k, a] of lamps) { const R = r * S, g = wc.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, rgb(k, a)); g.addColorStop(.35, rgb(k, a * .45)); g.addColorStop(1, rgb(k, 0)); wc.fillStyle = g; wc.fillRect(x - R, y - R, R * 2, R * 2); }
  c.drawImage(wall, 0, 0, wall.width * COARSE, wall.height * COARSE); c.fillStyle = BG; c.fillRect(0, F, W, H - F); c.drawImage(fence, 0, 0, W, F);
  // Soft light in the air: around the numbers, the words, the ball and each burst
  hc.setTransform(1 / SOFT, 0, 0, 1 / SOFT, 0, 0); hc.clearRect(0, 0, W + SOFT, H + SOFT); hc.globalCompositeOperation = 'lighter'; hc.lineCap = hc.lineJoin = 'round';
  for (const f of flashes) glowAt(f.x, f.y, 150 * S, f.col, .3 * (1 - f.t / .7) ** 2); if (ball) { glowAt(ball.x, ball.y, ball.r * S * 5, CORAL, .4, .16); if (ball.y > F - 40 * S) glowAt(ball.x, F + (F - ball.y) * .5, ball.r * S * 3, CORAL, .14, .05); } for (const n of nums) haloNumber(n); for (const o of words) wordTubes(o, (paths, on, wd) => haloTube(paths, o.col, on, wd)); if (leash) haloTube([leashLine()], ROPE, 1, 2 * S);
  c.globalCompositeOperation = 'lighter'; c.drawImage(halo, 0, 0, halo.width * SOFT, halo.height * SOFT); c.globalCompositeOperation = 'source-over';
  // Wet ground: everything bright, upside down and fading
  const dx = X - 120 * S, dy = F - J * S - 160 * S, dw = 240 * S, dh = 230 * S;
  c.save(); c.beginPath(); c.rect(0, F, W, H - F); c.clip(); c.translate(0, F); c.scale(1, -.5); c.translate(0, -F); c.globalAlpha = .34; c.drawImage(dogCv, dx, dy, dw, dh); c.globalAlpha = .5; if (ball) paintBall(ball); if (bone) paintBone(bone); c.globalAlpha = .35; for (const o of words) paintWord(o); c.restore();
  const fade = c.createLinearGradient(0, F, 0, Math.min(H, F + 40 * S)); fade.addColorStop(0, 'rgba(11,11,14,.1)'); fade.addColorStop(1, 'rgba(11,11,14,1)'); c.fillStyle = fade; c.fillRect(0, F, W, H - F); c.fillStyle = '#2b2a30'; c.fillRect(0, F, W, 1);
  for (const n of nums) paintNumber(n); if (squirrel) paintSquirrel(squirrel);
  if (ball && !carrying()) paintBall(ball); if (doing.name === 'dig' || hole.t > 0) { c.fillStyle = `rgba(4,4,7,${clamp(hole.t, 0, 1)})`; c.beginPath(); c.ellipse(hole.x, F + 1, 17 * S * clamp(hole.d, 0, 1), 3.4 * S, 0, 0, TAU); c.fill(); }
  if (leash) paintLeash(); c.drawImage(dogCv, dx, dy, dw, dh); if (bone) paintBone(bone); if (ball && carrying()) paintBall(ball); for (const o of words) paintWord(o);
  c.globalCompositeOperation = 'lighter'; for (const s of sparks) { const a = 1 - s.age / s.life; c.strokeStyle = rgb(s.col, a); c.lineWidth = 1 + a * 1.4; c.beginPath(); const l = s.soft ? .055 : .022; c.moveTo(s.x - s.vx * l, s.y - s.vy * l); c.lineTo(s.x, s.y); c.stroke(); } c.globalCompositeOperation = 'source-over';
}

/* ---------- What Blue is doing ---------- */
const WALK = 150, TROT = 300, RUN = 660, GRAV = 1750;
let doing, D, next = null, landed = false, pointer = null, touched = false, hole = { x: 0, t: 0, d: 0 };
const go = (name, data = {}) => { doing = { name, t: 0, n: 0, ...data }; };
const jump = height => { vJ = Math.sqrt(2 * GRAV * height); J = Math.max(J, .01); };
const aim = (x, y) => { const [hx, hy] = place(rig().H); return clamp(Math.atan2(y - hy, Math.max(30 * S, (x - hx) * side())), -.7, .45); };
const toward = x => { const d = Math.sign(x - X) || 1; if (Math.abs(x - X) > 14 * S) D.face = d; return d; };
const every = (at, dt) => doing.t >= at && doing.t - dt < at;           // true once, when the clock passes `at`
function bark(loud = 1) { for (const o of words) if (o.s[0] === 'W') o.life = Math.min(o.life, o.t + .16); sqv += 2.6; open = 1; doing.bark = .17; const [x, y] = place(rig().P(30, -2)), d = side(); word(loud > 1 ? 'WOOF!' : 'WOOF', clamp(x + d * 34 * S, 52 * S * loud, W - 52 * S * loud), y - 24 * S, { vx: d * 24, vy: -34, z: 22 * loud, lean: d * .06, col: loud > 1 ? PINK : CORAL }); }
function meet(o) {                                                      // looks ahead: where and when can Blue reach it in the air?
  const p = { ...o }, dt = 1 / 120; let slow = 0;
  for (let t = 0; t < 3; t += dt) {
    fly(p, dt); const up = (F - p.y) / S, d = Math.sign(p.x - X) || 1, gx = p.x - d * 36 * S, tp = Math.sqrt(2 * Math.max(2, up - 88) / GRAV);
    if (up > 92 && up < 172 && p.x > 30 * S && p.x < W - 30 * S && t > tp + .12 && Math.abs(gx - X) / S / RUN + .2 < t) return { t, x: gx, up: up - 88, d };
    slow = p.vy === 0 ? slow + dt : 0; if (slow > .1) break;
  }
  return null;
}
function take(o) {
  o.grip = .2; sqv += 1.5; perk = 1; const [x, y] = mouth(); spark(x, y, 14, .8, o.kind === 'bone' ? SUN : CORAL);
  if (o.by === 'hand') { go('tug', { grip: 1 }); return; }
  o.by = 'mouth'; o.thrown = false;
}
const free = o => { o.by = null; o.from = null; o.grip = 0; };
const DO = {
  idle(t, dt) {
    const near = pointer && clock - pointer.at < 2.5;
    D.wag = .38; D.look = near ? aim(pointer.x, pointer.y) : t % 7 < 3 && ball && !ball.by ? aim(ball.x, ball.y) : 0; if (near && t > .4) toward(pointer.x);
    if (hand && ball.by === 'hand') return go('watch'); if (bone && !bone.by) return go('chase', { o: bone }); if (ball.by === 'mouth') return go('carry'); if (ball.thrown && !ball.by) return go('chase', { o: ball });
    if (t > .5 && t < 9 && (X < 90 * S || X > W - 90 * S)) { D.goal = [X < W / 2 ? 118 * S : W - 118 * S, WALK]; return; }
    if (near && t > 12) doing.t = 4;
    if (t > 19) return go('nap'); if (t > 1.4) D.pose.sit = 1;
    if (every(8, dt)) go(Math.random() < .5 ? 'itch' : 'yawn');
  },
  watch(t) {                                                            // you are holding the ball
    if (!hand || ball.by !== 'hand') return go('idle');
    toward(ball.x); D.perk = 1; D.wag = 1; D.look = aim(ball.x, ball.y); const up = (F - ball.y) / S, far = (ball.x - X) / S * side();
    if (Math.abs(ball.x - X) > 90 * S) D.goal = [ball.x - side() * 62 * S, Math.abs(ball.x - X) > 260 * S ? RUN * .7 : TROT]; else if (Math.abs(far) < 26) D.goal = [ball.x - side() * 60 * S, WALK, side()];
    if (up < 70) D.pose.bow = .6; const still = Math.hypot(ball.vx, ball.vy) < 260 * S;
    if (t > .7 && still && far > 8 && far < 95 && up < 190 && J <= 0) { const high = Math.max(6, up - 88), T = Math.sqrt(2 * high / GRAV); jump(high); vx = clamp((ball.x - side() * 36 * S - X) / S / T, -420, 420); go('leap', { o: ball, T }); }
    else if (J <= 0 && t > .5 && t % 1.3 < dt0) jump(9);
  },
  chase(t, dt) {
    const o = doing.o; if (o.by === 'hand') return go('watch'); if (o.by === 'mouth' || o === bone && !bone) return go('idle');
    D.perk = 1; D.wag = .6; if (t < .12) { D.look = aim(o.x, o.y); toward(o.x); return; }
    if (!doing.plan || (doing.plan.t -= dt) < -.05) doing.plan = meet(o); const p = doing.plan;
    if (p) {                                                            // get under it, then jump so the mouth and the ball meet
      const T = Math.sqrt(2 * Math.max(2, p.up) / GRAV); D.look = aim(o.x, o.y) * (1 - run); D.goal = [p.x, RUN]; if (Math.abs(p.x - X) < 30 * S) { D.face = p.d; if (p.t < T + .14) D.sq = -.2; }
      if (p.t <= T && J <= 0) { jump(Math.max(2, p.up)); vx = clamp((p.x - X) / S / T, -RUN, RUN); D.face = p.d; go('leap', { o, T: p.t }); }
      return;
    }
    const d = doing.d = Math.abs(o.x - X) > 30 * S ? Math.sign(o.x - X) : doing.d || side(), gx = o.x - d * 41 * S, off = Math.abs(gx - X) / S; D.goal = [gx, off < 60 ? TROT : RUN]; if (off < 45) D.face = d;
    if (off < 34 && o.y > F - 26 * S) D.pose.pick = 1;
    const [mx, my] = mouth(); if (w.pick > .72 && Math.hypot(mx - o.x, my - o.y) < 19 * S) { take(o); go(o.kind === 'bone' ? 'eat' : 'carry'); }
  },
  leap(t) {
    const o = doing.o; D.pose.reach = 1; D.perk = 1; D.open = t < doing.T ? .9 : .3; D.float = true; D.wag = .2;
    if (!doing.got && t >= doing.T - .03) { const [x, y] = mouth(), d = Math.hypot(x - o.x, y - o.y); if (d < (o.by === 'hand' ? 40 : 30) * S) { doing.got = true; take(o); if (doing.name === 'tug') return; } }
    if (J <= 0 && t > .1) go(!doing.got ? o.by === 'hand' ? 'watch' : 'chase' : o.kind === 'bone' ? 'eat' : 'carry', { o });
  },
  carry(t) {                                                            // brings it back to the middle
    if (ball.by !== 'mouth') return go('idle'); doing.d ??= X < W / 2 ? 1 : -1; const gx = W / 2 - doing.d * 41 * S; D.goal = [gx, TROT]; D.wag = .9; D.perk = .5; D.look = -.12;
    if (Math.abs(gx - X) < 8 * S && Math.abs(vx) < 60) { D.face = doing.d; if (t > .5) go('give'); }
  },
  give(t, dt) {
    if (t < .32) { D.pose.pick = 1; D.open = t > .24 ? .8 : .3; } if (every(.32, dt)) { free(ball); ball.vx = side() * 60 * S; ball.vy = -90 * S; }
    if (t > .32) { D.goal = [doing.back ??= X - side() * 46 * S, WALK * 1.4, side()]; D.look = aim(ball.x, ball.y); } if (t > .95) go('ask');
  },
  ask(t, dt) {                                                          // "again!"
    if (ball.by || ball.thrown || bone) return go('idle'); toward(ball.x); D.look = aim(pointer && clock - pointer.at < 1.5 ? pointer.x : ball.x, pointer && clock - pointer.at < 1.5 ? pointer.y : ball.y); D.wag = 1; D.perk = .8; D.pose.bow = t < 2.2 ? 1 : 0; if (every(.55, dt) || every(2.5, dt)) bark(); if (t > 3.2) go('idle');
  },
  tug(t, dt) {
    if (!hand) return; const m = mouth(), dx = (hand.x - m[0]) / S, dy = (Math.min(hand.y, F - 5 * S) - m[1]) / S, L = Math.hypot(dx, dy) || 1, up = clamp(-dy / L, 0, 1) * smooth(12, 50, L), d = Math.sign(dx) || 1, strain = clamp((L - 14) / 110, 0, 1), heave = Math.max(0, Math.sin(t * 6.2)) ** 2;
    ball.from = m; ball.x = hand.x; ball.y = Math.min(hand.y, F - 5 * S); ball.vx = ball.vy = 0; if (Math.abs(hand.x - X) > 24 * S) D.face = d;
    const pull = (380 + 520 * heave) * (1 - up * .7); vx += (d * L * 8.5 * Math.abs(dx) / L - d * pull * smooth(0, 14, L)) * dt; vx *= Math.exp(-dt * 4.2);
    const lift = L * up * 24 - GRAV; if (lift > 0 || J > 0) { vJ += lift * dt; vJ *= Math.exp(-dt * 3); J += vJ * dt; if (J <= 0) { J = 0; if (vJ < -80) sqv += vJ / 90; vJ = 0; } }
    D.pose.tug = 1 - up; D.pose.reach = up; D.look = clamp(Math.atan2(dy, Math.abs(dx) + 1), -.6, .5) * (1 - up) + .1; D.tilt = Math.sin(t * 40) * .1 * (.25 + heave) * strain; D.long = strain * .2; D.sq = -.06 * strain; D.wag = 1; D.open = .35; D.eyes = strain > .75 ? 1 : 0; D.hold = true; D.step = vx * d < -30 && J <= 0;
    if (Math.abs(vx) > 90 && !D.step && J <= 0 && Math.random() < .3) spark(X + side() * 20 * S, F, 1, .5, CYAN);
    doing.grip += (L > 105 ? -(L / 105) * .85 : .25) * dt - (J > 14 ? dt * 1.5 : 0); doing.grip = Math.min(1, doing.grip); ball.strain = strain;
    if (doing.grip <= 0 || L > 260) { const [x, y] = m; spark(x, y, 22, 1, CORAL); ball.by = 'hand'; ball.x = x; ball.y = y; ball.from = null; sqv -= 3; vx = -d * 260; vJ = 0; if (J <= 0) jump(8); tell('You got it. Blue wants a rematch.'); go('fall', { lost: true }); }
  },
  fall(t) {                                                             // whoever lets go, Blue ends up on the floor
    const T = doing.over ? .62 : 0; if (t < T) { rot = -TAU * smooth(0, 1, t / T); D.pose.tuck = 1; D.hold = true; D.slide = true; return; } rot = 0;
    D.pose.sit = 1; D.slide = true; D.perk = 1; D.tilt = Math.sin((t - T) * 14) * .16 * Math.exp(-(t - T) * 3); D.wag = t - T > .5 ? .9 : 0; if (t > T + .85) go(doing.then || (doing.lost ? 'watch' : 'proud'));
  },
  proud(t) { D.shiver = t < .75 ? 1 : 0; D.wag = 1; D.eyes = 2; D.perk = .3; if (t > 1) go('carry'); },
  eat(t, dt) {
    D.pose.sit = 1; D.wag = 1; D.eyes = t > .5 ? 2 : 0; D.look = -.1; if (t > .45) D.open = .28 + .28 * Math.sin(t * 21);
    if (bone && t > .5 && Math.random() < .14) spark(...mouth(), 2, .35, SUN); if (every(1.5, dt)) { bone = null; spark(...mouth(), 16, .6, SUN); } if (t > 1.5) { D.open = .5; D.pant = 1; } if (t > 2.4) go('idle');
  },
  itch(t) { D.pose.scratch = 1; D.tilt = -.12; D.eyes = 2; if (t > 1.7) go('idle', { t: 9 }); },
  yawn(t) { D.pose.bow = smooth(0, .3, t); D.open = smooth(.35, .8, t) * smooth(1.7, 1.3, t); D.eyes = t > .4 && t < 1.5 ? 1 : 0; D.look = -.25 * smooth(.3, .8, t); D.wag = .2; D.still = true; D.long = .06; if (t > 1.9) go('idle', { t: 9 }); },
  nap(t, dt) { const near = pointer && clock - pointer.at < .3; D.pose[t < 5 ? 'down' : 'sleep'] = 1; D.wag = .12; D.eyes = t > 5.4 ? 1 : 0; if (t > 6 && t % 1.5 < dt) { const [x, y] = place(rig().P(16, -10)); word('z', x, y, { z: rand(7, 11), vx: side() * 9, vy: -24, life: 2.4, col: CYAN, lean: .15 }); } if (busy() || near && t < 5) go('idle'); else if (near && pet > .2) go('pet'); },
  pet(t) { D.pose[pet > .85 ? 'scratch' : 'sit'] = 1; D.eyes = 2; D.wag = 1; D.look = -.22; D.pant = 1; D.open = .42; D.tilt = Math.sin(clock * 5) * .07; if (t > .5 && Math.random() < .035) { const [x, y] = place(rig().P(-4, -18)); word('h', x + rand(-16, 16) * S, y, { z: rand(7, 12), vx: rand(-12, 12), vy: -34, life: 1.5, col: PINK }); } if (pet < .06) go('idle'); },

  /* tricks */
  sit(t) { D.pose.sit = 1; D.perk = .6; D.wag = .6; D.look = -.08; if (t > (doing.stay ? 7 : 3.2)) go('idle', { t: 1.5 }); if (doing.stay) { D.shiver = ball.thrown ? .16 : 0; D.look = ball.thrown ? aim(ball.x, ball.y) : -.08; } },
  down(t) { D.pose.down = 1; D.wag = .5; if (t > 3.6) go('idle'); },
  roll(t, dt) {
    D.still = true; D.wag = .6; const on = t > .42 && t < 2.15; D.pose[on ? 'back' : t < 2.55 ? 'down' : 'none'] = 1; if (on && t > .75) { D.eyes = 2; D.open = .5; D.pant = 1; D.tilt = Math.sin(t * 11) * .08; } D.slide = true; if (every(.42, dt)) { sqv += 2.4; vx = side() * 150; } if (every(2.15, dt)) { sqv += 2.8; vx = -side() * 150; }
    if (t > 2.6) D.shiver = t < 3.2 ? 1 : 0; if (every(2.7, dt)) spark(...place([84, 60]), 16, .8, CYAN); if (t > 3.35) go('idle', { t: 1.5 });
  },
  spin(t, dt) {                                                         // after the tail, three times around
    const T = 1.75; if (t < T) { const u = t / T; yaw = doing.from ??= yaw; yaw += TAU * 4 * (u * u * (3 - 2 * u)); D.free = true; amp = 1; gait += dt * 5; D.tilt = .28; D.look = .2; D.wag = 1; D.sq = -.05; if (Math.random() < .25) spark(X + rand(-30, 30) * S, F, 1, .6, CYAN); return; }
    if (!doing.end) { doing.end = true; yaw %= TAU; yawTo = yaw; sqv -= 2; } const e = Math.exp(-(t - T) * 1.6); D.tilt = Math.sin((t - T) * 8) * .34 * e; vx = Math.cos((t - T) * 8) * 60 * e; D.step = true; D.slide = true; D.eyes = t < T + .9 ? 1 : 0; if (t > T + 1.7) go('idle');
  },
  speak(t, dt) { D.wag = .9; D.perk = .8; D.look = -.2; for (const [at, loud] of [[.2, 1], [.72, 1], [1.35, 1.5]]) if (every(at, dt)) { bark(loud); if (loud > 1) jump(10); } if (t > 2.4) go('idle'); },
  flip(t, dt) {
    if (t < .32) { D.pose.bow = .35; D.sq = -.26; D.look = -.3; D.still = true; return; } if (every(.32, dt)) { jump(112); sqv += 5; vx = -side() * 40; spark(X, F, 14, .8, CYAN); } D.float = true;
    if (!doing.done) { const T = 2 * Math.sqrt(2 * 112 / GRAV), u = clamp((t - .32) / T, 0, 1); rot = -TAU * smooth(.08, .9, u); D.pose.tuck = smooth(.02, .2, u) * smooth(1, .8, u); D.pose.reach = u < .12 ? .6 : 0; if (Math.random() < .5) spark(...place([44, 60]), 1, .4, PARTY); if (J <= 0 && u > .3) { doing.done = t; rot = 0; sqv -= 4; spark(X, F, 30, 1.1); } return; }
    const e = t - doing.done; rot = 0; D.pose.sit = e > .25 ? 1 : 0; D.perk = 1; D.wag = 1; D.eyes = 2; D.open = .4; D.pant = 1; if (e > 2) go('idle', { t: 1.5 });
  },
  hop(t, dt) { D.wag = 1; D.perk = 1; D.float = true; for (const [at, up] of [[.2, 34], [.75, 46], [1.35, 22]]) { if (t > at - .12 && t < at) D.sq = -.2; if (every(at, dt)) jump(up); } if (t > 1.9) go('idle'); },
  paw(t, dt) { D.pose.paw = 1; D.wag = .7; D.perk = .5; D.eyes = t > .5 && t < 1.8 ? 2 : 0; if (every(.42, dt) && !doing.wave) spark(...place([113, 52]), 20, .7); if (t > 2.3) go('idle', { t: 1.5 }); },
  dance(t, dt) {
    const beat = .48, k = Math.floor(t / beat); party = lerp(party, 1, dt * 5); D.pose.dance = 1; D.eyes = 2; D.open = .45; D.pant = 1; D.wag = 1; D.tilt = Math.sin(t / beat * Math.PI) * .16; D.slide = true; vx = Math.cos(t / beat * Math.PI / 2) * 74; if (k !== doing.n) { doing.n = k; jump(8); sqv += 1.6; if (k % 4 === 0) { face *= -1; yawTo += Math.PI; } spark(X, F, 5, .6); } D.free = 'yaw';
    if (t > 5.3) go('idle');
  },
  dig(t, dt) {
    const T = 1.9; if (t < T) { D.pose.dig = 1; D.wag = 1; D.still = true; D.look = Math.sin(t * 9) * .08; hole.x = X + side() * 14 * S; hole.t = 1.6; hole.d = t < dt * 2 ? .1 : Math.min(1, hole.d + dt * .7); if (t > .3 && Math.random() < .55) { const d = -side(); sparks.push({ x: hole.x, y: F, vx: d * rand(120, 420) * S, vy: -rand(150, 420) * S, life: rand(.5, 1.1), age: 0, col: Math.random() < .7 ? [168, 122, 84] : SUN }); } return; }
    if (!bone) { bone = thing('bone'); bone.x = hole.x; bone.y = F - 8 * S; bone.vx = side() * 70 * S; bone.vy = -690 * S; spark(hole.x, F, 34, 1, SUN); sqv += 2; } go('chase', { o: bone });
  },
  treat(t, dt) { D.perk = 1; D.wag = 1; D.look = -.6; if (every(.45, dt)) { bone = thing('bone'); bone.x = clamp(X + side() * 130 * S, 60 * S, W - 60 * S); bone.y = -20 * S; bone.vy = 150 * S; go('chase', { o: bone }); } },
  beg(t) { D.pose.beg = 1; D.perk = 1; D.wag = .8; if (t > 2.6) go('idle'); },
  bow(t) { D.pose.bow = 1; D.wag = 1; D.look = -.1; if (t > 2) go('idle'); },
  sleep(t, dt) { doing.name = 'nap'; doing.t = 3.8; },
  zoom(t, dt) {
    doing.n ||= 1; const legs = 5, far = 60 * S, gx = doing.to ??= X < W / 2 ? W - far : far; D.perk = .8; D.wag = .8; D.open = .5; D.pant = 1;
    if (doing.n <= legs) { D.goal = [gx, RUN * 1.18]; if (Math.abs(gx - X) < 70 * S) { doing.n++; doing.to = gx > W / 2 ? far : W - far; if (doing.n > legs) doing.stop = t; } return; }
    D.goal = [W / 2, TROT]; if (Math.abs(W / 2 - X) < 20 * S || t - doing.stop > 2.5) go('puff');
  },
  puff(t) { D.pose.sit = 1; D.open = .55; D.pant = 1; D.eyes = 2; D.wag = .8; if (t > 2.4) go('idle', { t: 1.5 }); },
  squirrel(t, dt) {
    if (t < dt * 1.5) { const d = X < W / 2 ? 1 : -1; squirrel = { x: d > 0 ? -30 * S : W + 30 * S, dir: d }; } D.perk = 1;
    if (squirrel) { D.look = aim(squirrel.x, top); if (t < .75) { toward(squirrel.x); D.still = true; if (every(.45, dt)) { word('!', ...place(rig().P(0, -30)), { z: 20, life: .7, col: SUN }); jump(7); } return; } D.goal = [clamp(squirrel.x - squirrel.dir * 24 * S, 70 * S, W - 70 * S), RUN]; D.wag = .7; if (t % .7 < dt && t > 1) bark(); return; }
    doing.gone ??= t; const e = t - doing.gone; D.tilt = Math.sin(clamp(e - .4, 0, 1.6) * TAU / 1.6) * .24; D.look = -.3; D.wag = .15; if (every(doing.gone + .2, dt)) bark(1.5); if (e > 2.2) go('idle');
  },
  bath(t) {                                                             // Blue has other plans
    const d = doing.d ??= X < W / 2 ? -1 : 1, out = d < 0 ? -110 * S : W + 110 * S, peek = d < 0 ? -26 * S : W + 26 * S; D.wag = .1;
    if (t < 1.7) D.goal = [out, RUN * 1.1]; else if (t < 4.4) { D.goal = [peek, WALK * .6, -d]; D.face = -d; D.perk = 1; D.look = t > 3 ? -.1 : .1; D.tilt = t > 3.2 ? .16 : 0; } else { D.goal = [W / 2, WALK]; if (Math.abs(X - W / 2) < 40 * S) go('idle'); }
  },
  fireworks(t, dt) {
    D.pose.sit = 1; D.wag = .8; D.perk = .7; if (t % .62 < dt && t > .3 && t < 5) { const x = rand(.12, .88) * W, y = rand(.16, .8) * top, col = PARTY[doing.n++ % 5], n = 74; doing.x = x; doing.y = y; flashes.push({ x, y, col, t: 0 }); for (let i = 0; i < n; i++) { const a = i / n * TAU, v = (i % 3 ? 330 : 190) * S * rand(.92, 1.06); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(.8, 1.4), age: 0, soft: true, col: i % 3 ? col : [255, 240, 225] }); } }
    if (doing.x) { toward(doing.x); D.look = aim(doing.x, doing.y); } if (t > 6.2) { go('idle', { t: 1.5 }); throwIn(); }
  },
  haul(t, dt) {                                                         // backs in from the right with 2027 on a leash, one number at a time
    const step = doing.step ||= 'leave', drift = clamp((W / S - 275) / 7, 0, 46), base = i => W - (92 + i * drift) * S, i = doing.n; D.wag = .7;
    if (step === 'leave') { if (t < dt * 1.5) for (const n of nums) n.pts.forEach(q => { q.vy -= 500 * S; }); if (nums.length && t > .16) { for (const n of nums) spark(n.x + .31 * h, n.y + h / 2, 14, .9, AFTER[n.i]); nums = []; } D.goal = [W + 125 * S, RUN]; D.perk = .7; if (X > W + 105 * S) { doing.step = 'in'; doing.t = 0; vx = 0; yaw = yawTo = 0; face = 1; } return; }
    D.face = 1; D.hold = true; D.open = .3; const last = i === 3, T = last ? 3.1 : i ? .92 : 1.35, pull = last ? Math.min(118, base(3) / S - 62) : 58, u = t;
    if (step === 'in' || step === 'set') {                               // walk back until the leash is tight
      D.pose.tug = .45; D.goal = [base(i), step === 'in' ? 170 : 210, 1]; D.look = .05; leash = { from: mouth(), to: [W + 10 * S, F - 30 * S], strain: 0, slack: step === 'set' ? smooth(.45, .1, t) : 0 };
      if (Math.abs(X - base(i)) < 7 * S) { nums.push(number(i, waiting(i), 'tied')); doing.step = 'pull'; doing.t = 0; doing.x = X; } return;
    }
    if (step === 'pull') {
      const heave = last ? smooth(0, .4, u) * .5 - smooth(.5, .74, u) * .24 + smooth(.86, 1.24, u) * .56 - smooth(1.36, 1.62, u) * .26 + smooth(1.74, 2.9, u) * .44 : smooth(0, T * .4, u) * .5 - smooth(T * .42, T * .56, u) * .16 + smooth(T * .58, T * .96, u) * .66, strain = clamp(heave, 0, 1), was = X, n = nums.at(-1);
      X = doing.x - heave * pull * S; vx = (X - was) / S / dt; D.step = true; D.pose.tug = 1; D.long = strain * .22; D.sq = -.1 * strain; D.tilt = Math.sin(t * 42) * .09 * strain ** 2; D.look = -.04; D.eyes = strain > .8 && last ? 1 : 0; D.wag = .9;
      const m = mouth(), k = SHAPES[i][KNOT[i]], hx = (doing.nx ?? n.x) + k[0] * h, hy = n.y + k[1] * h, e = heave * pull * S * .62; n.x = doing.nx ??= n.x; n.x -= heave * h * (last ? .5 : .42); leash = { from: m, to: [hx - e, lerp(hy, m[1], .45 * strain)], strain, slack: smooth(.12, 0, strain) * .4 };
      if (strain > .5 && Math.random() < .3 * strain) spark(X - 34 * S, F, 1, .6, CYAN); if (last && strain > .85 && Math.random() < .3) spark(...leash.to, 1, .5, [255, 255, 255]);
      if (t >= T) {                                                     // it comes loose
        n.state = 'fly'; n.t = 0; n.from = [n.x, n.y]; spark(W - 4 * S, F - 40 * S, last ? 46 : 18, last ? 1.5 : 1, last ? PARTY : CYAN); sqv += 4; longv -= 3; perk = 1; vx = -90;
        if (last) { leash = null; doing.nx = undefined; for (const o of nums) if (o !== n) o.pts.forEach(q => { q.vy -= 90 * S; }); vx = -250; jump(14); happy(); go('fall', { over: true, then: 'fireworks' }); } else { doing.n++; doing.step = 'set'; doing.t = 0; doing.nx = undefined; leash = null; }
      }
    }
  },
  good(t, dt) { D.eyes = 2; D.wag = 1; D.pant = 1; D.open = .45; D.float = true; if (every(.15, dt)) jump(20); if (every(.6, dt)) jump(13); if (t > 1.1) D.pose.sit = 1; if (t < 1.6 && t % .16 < dt) { const [x, y] = place([rand(70, 118), 24]); word('h', x, y, { z: rand(8, 15), vx: rand(-22, 22), vy: rand(-62, -34), life: 1.5, col: PINK }); } if (t > 2.7) go('idle', { t: 1.5 }); },
  sorry(t) { D.pose.down = t < 2.4 ? 1 : 0; D.pose.sleep = t < 1.8 ? .8 : 0; D.wag = 0; D.sad = 1; D.look = .1; if (t > 2.6) go('good', { t: .1 }); },
  what(t, dt) { D.perk = 1; D.wag = .25; D.tilt = t < .75 ? -.3 : t < 1.5 ? .3 : 0; if (every(.15, dt)) word('?', ...place(rig().P(-2, -34)), { z: 24, life: 1.5, col: SUN, vy: -12 }); if (every(1.65, dt)) jump(12); if (t > 1.6) D.wag = 1; if (t > 2.4) go('idle'); },
};
let dt0 = 1 / 120;
POSE.beg = { R: [60, 87], C: [71, 57], N: [74, 44], H: [86, 26], T: [49, 94], ta: Math.PI + .02, ha: -.06, hind: [[60, 90], [77, 87], [64, 98], [80, 100.6]], hindF: [[63, 90], [81, 88], [68, 98], [85, 100.6]], front: [[74, 61], [85, 68], [92, 60], [96, 65]], frontF: [[77, 60], [89, 66], [97, 58], [101, 63]] };
const busy = () => bone || ball.thrown || ball.by === 'hand';

/* ---------- What Blue understands ---------- */
const KNOWS = {
  sit: ['sit', 'sit down', 'senta', 'sentar', 'sente'], stay: ['stay', 'wait', 'fica', 'espera'], down: ['down', 'lie down', 'lay down', 'deita', 'deitar'], roll: ['roll', 'roll over', 'rollover', 'play dead', 'bang', 'rola', 'rolar', 'morto', 'finge de morto', 'belly rub', 'belly rubs'],
  spin: ['spin', 'turn around', 'chase your tail', 'tail', 'gira', 'girar'], speak: ['speak', 'bark', 'woof', 'talk', 'say hi', 'late', 'latir', 'fala', 'au au'], flip: ['flip', 'backflip', 'back flip', 'do a flip', 'do a backflip', 'cambalhota', 'mortal'], hop: ['jump', 'hop', 'pula', 'pular'], paw: ['paw', 'shake', 'shake hands', 'high five', 'hi five', 'da a pata', 'dá a pata', 'pata', 'toca aqui'], wave: ['hi', 'hello', 'hey', 'wave', 'bye', 'goodbye', 'oi', 'ola', 'olá', 'tchau'],
  dance: ['dance', 'party', 'boogie', 'danca', 'dança', 'dancar', 'dançar', 'festa'], dig: ['dig', 'cava', 'cavar', 'bone', 'osso'], treat: ['treat', 'treats', 'cookie', 'food', 'dinner', 'breakfast', 'bacon', 'cheese', 'biscoito', 'petisco', 'comida'], beg: ['beg', 'please', 'pretty please', 'por favor'], bow: ['bow', 'stretch', 'play', 'brinca', 'brincar'], sleep: ['sleep', 'nap', 'good night', 'goodnight', 'go to bed', 'bed', 'bedtime', 'dorme', 'dormir', 'boa noite'],
  zoom: ['zoomies', 'run', 'walk', 'walkies', 'go', 'park', 'corre', 'correr', 'passear'], squirrel: ['squirrel', 'cat', 'esquilo', 'gato'], bath: ['bath', 'vet', 'bath time', 'banho'], haul: ['2027', 'happy 2027', 'happy new year', 'new year', 'feliz 2027', 'feliz ano novo', 'ano novo'], fireworks: ['fireworks', 'fogos'],
  good: ['good', 'good dog', 'good boy', 'good girl', 'good blue', 'i love you', 'love', 'love you', 'te amo', 'who is a good dog', "who's a good dog", "who's a good boy", 'blue', 'lindo', 'linda', 'fofo', 'fofa'], sorry: ['no', 'bad', 'bad dog', 'nao', 'não'], fetch: ['fetch', 'ball', 'catch', 'get it', 'busca', 'pega', 'bola'], come: ['come', 'come here', 'here', 'vem', 'vem ca', 'vem cá', 'aqui'],
};
const SAYS = { sit: 'Sitting. Mostly.', stay: 'Staying. This is hard.', down: 'Down.', roll: 'Belly rubs are open.', spin: 'So close to catching it.', speak: 'Blue has opinions.', flip: 'Blue has been practicing.', hop: 'Up, up, and up again.', paw: 'High five.', wave: 'Hello to you too.', dance: 'Blue was waiting for this one.', dig: 'There is something down there.', treat: 'The best word.', beg: 'How could you say no?', bow: 'Ready when you are.', sleep: 'Shh.', zoom: 'Zoomies.', squirrel: 'Where?!', bath: 'Blue is not here right now.', haul: 'Something heavy is on the way.', fireworks: 'The quiet kind. Blue approves.', good: 'Best dog.', sorry: 'Oh no.', fetch: 'Going long.', come: 'On the way.', what: 'Blue does not know that one, but is happy to see you.' };
const lookup = new Map(Object.entries(KNOWS).flatMap(([k, l]) => l.map(v => [v, k])));
const clean = s => s.toLowerCase().replace(/[^\p{L}\p{N}' ]/gu, ' ').replace(/\s+/g, ' ').trim();
const find = s => { const t = clean(s), short = t.replace(/^(hey |ok |okay )?blue /, '').replace(/ (blue|please|now)$/, ''); return lookup.get(t) || lookup.get(short); };
const tell = s => { note.textContent = s; };
const STILL = { sit: 'sit', stay: 'sit', down: 'down', roll: 'back', paw: 'paw', wave: 'paw', beg: 'beg', bow: 'bow', sleep: 'sleep', dance: 'dance', flip: 'dance', hop: 'dance', dig: 'dig', sorry: 'sleep' };
function begin(k) {
  if (k === 'fetch') { if (ball.by === 'mouth') free(ball); toss(X < W / 2 ? W * .8 : W * .2, top - 30 * S); return; }
  if (k === 'come') { if (doing.name !== 'carry') go('come'); return; }
  if (nums.length && nums.length < 4 || nums.some(n => n.state !== 'home')) inPlace(); leash = null; if (k !== 'haul') throwIn();
  if (ball.by === 'mouth' && k !== 'sleep') { free(ball); ball.vx = side() * 50 * S; ball.vy = -60 * S; ball.thrown = false; } else if (ball.by === 'mouth') free(ball);
  if (bone && k !== 'dig') bone = null; rot = 0; ball.from = null; if (k !== 'squirrel') squirrel = null;
  go(k === 'stay' ? 'sit' : k === 'wave' ? 'paw' : k, { stay: k === 'stay', wave: k === 'wave' });
}
DO.come = t => { const gx = pointer && !coarse.matches ? pointer.x : W / 2; D.goal = [gx, TROT]; D.wag = 1; D.perk = 1; if (Math.abs(gx - X) < 16 * S && t > .3 || t > 4) go('good', { t: 1.2 }); };
let debut = false, spell = 0;
function throwIn() { if (!debut) return; debut = false; ball.x = -40 * S; ball.y = F - 130 * S; ball.vx = Math.max(330 * S, W * .42); ball.vy = -420 * S; ball.thrown = true; setTimeout(() => { if (!touched) example(); }, 6500); }
function happy() {                                                      // types the wish into the box, unless someone is using it
  tell('Happy 2027. It would not fit through the gate.'); if (say.value && !say.classList.contains('done')) return; const s = 'happy 2027'; let i = 0; clearTimeout(clearing); clearInterval(spell); say.value = ''; say.classList.add('done', 'typed');
  spell = setInterval(() => { say.value = s.slice(0, ++i); if (i >= s.length) { clearInterval(spell); clearing = setTimeout(() => { say.value = ''; say.classList.remove('done'); }, 4200); } }, 90);
}
function command(k) {
  tell(SAYS[k || 'what']); k ||= 'what';
  if (calm.matches) { if (!doing) return; for (const p in w) w[p] = 0; w[STILL[k] || 'sit'] = 1; draw(); return; }
  next = k;
}
function toss(x, y) {                                                   // throws the ball so it passes through a point
  const T = clamp(.42 + Math.hypot(x - ball.x, y - ball.y) / S / 900, .45, .95); ball.vx = (x - ball.x) / T; ball.vy = (y - ball.y) / T - 750 * S * T; ball.thrown = true; ball.sqv += 5; spark(ball.x, ball.y, 6, .5, CORAL);
}

/* ---------- One small step in time ---------- */
const HOLD = new Set(['flip', 'leap', 'fall', 'tug', 'spin']);
function act(dt) {
  clock += dt; doing.t += dt; dt0 = dt; D = { pose: {}, look: 0, tilt: 0, wag: .3, perk: .1, sq: 0, long: 0, open: 0, pant: 0, shiver: 0, eyes: 0, goal: null, face: null };
  if (next && J <= 0 && !HOLD.has(doing.name) && X > 28 * S && X < W - 28 * S) { const k = next; next = null; begin(k); }
  if (pet > .3 && J <= 0 && ['idle', 'ask', 'sit', 'down', 'puff', 'itch', 'yawn', 'come'].includes(doing.name)) go('pet');
  if (doing.name !== 'dance') party *= Math.exp(-dt * 3);
  const now = doing; DO[doing.name](doing.t, dt); if (doing !== now) rot = 0;
  if (doing.bark > 0) { doing.bark -= dt; D.open = 1; D.look -= .16; }
  // Running, stopping, turning
  if (D.goal) { const [gx, top2, keep] = D.goal, want = clamp((gx - X) / S * 6.5, -top2, top2); if (J <= 0) vx += (want - vx) * Math.min(1, dt * (Math.abs(vx) > 330 ? 5.5 : 9)); if (keep) D.face = keep; else if (!D.face && Math.abs(gx - X) > 10 * S) D.face = Math.sign(gx - X); D.skid = want * vx < 0 && Math.abs(vx) > 170; }
  else if (!D.hold && J <= 0 && !(D.float && J > 0)) vx *= Math.exp(-dt * (D.slide ? 4 : 11));
  if (D.skid) { D.pose.tug = .85; if (Math.random() < .4) spark(X + Math.sign(vx) * 20 * S, F, 1, .6, CYAN); }
  X += vx * S * dt; if (doing.name !== 'bath' && doing.name !== 'enter' && doing.name !== 'chase' && doing.name !== 'zoom' && doing.name !== 'haul' && doing.name !== 'carry') { const m = (doing.name === 'fall' ? 66 : 30) * S; X = clamp(X, m, W - m); }
  if (doing.name !== 'tug' && (J > 0 || vJ > 0)) { vJ -= GRAV * dt; J += vJ * dt; if (J <= 0) { sqv += Math.max(-6.5, vJ / 95); J = 0; vJ = 0; } }
  if (!D.free) { if (D.face && D.face !== face) { face = D.face; const base = Math.round((yaw - (face < 0 ? Math.PI : 0)) / TAU) * TAU + (face < 0 ? Math.PI : 0); yawTo = base; } } else if (D.free === true) { yawTo = yaw; face = side(); }
  if (D.free !== true) yaw += (yawTo - yaw) * Math.min(1, dt * 13);
  const sp = Math.abs(vx), step = J <= 0 && !D.skid && !D.still && (D.goal || D.step) && sp > 8, k = (r, a) => 1 - Math.exp(-r * dt);
  amp += ((step ? clamp(.4 + sp / 340, .4, 1.1) : 0) - amp) * k(10); run += ((step ? smooth(270, 430, sp) : 0) - run) * k(9); gait += (step ? vx * side() / lerp(43 * Math.max(.5, amp), 128, run) : 0) * dt;
  for (const p in w) w[p] += (clamp(D.pose[p] || 0, 0, 1) - w[p]) * k(['leap', 'tug', 'flip', 'fall', 'roll'].includes(doing.name) ? 13 : 8.5);
  look += (D.look - look) * k(8); tilt += (D.tilt - tilt) * k(18); perk += (D.perk - perk) * k(8); open += (D.open - open) * k(D.open > open ? 30 : 16); pant += (D.pant - pant) * k(6); shiver += (D.shiver - shiver) * k(14); wagAt += lerp(4, 17, D.wag) * dt; wag = Math.sin(wagAt) * lerp(.04, .85, D.wag); eyes = D.eyes || (clock % 4.3 < .13 ? 1 : 0);
  sqv += (D.sq - sq) * 420 * dt - sqv * 10 * dt; sq = clamp(sq + sqv * dt, -.36, .36); longv += (D.long + run * .05 - long) * 300 * dt - longv * 11 * dt; long = clamp(long + longv * dt, -.16, .3);
  const hy = place(rig().H)[1], up = headY === null ? 0 : (headY - hy) / dt / (142 * S); headY = hy; earv += (clamp(up * .34 + run * -.55 + (D.sad ? .3 : 0) + Math.sin(clock * 52) * shiver * .8, -1.2, .6) - ear) * 190 * dt - earv * 8.5 * dt; ear = clamp(ear + earv * dt, -1.5, .7);
  if (doing.name !== 'tug') { if (ball.from) ball.from = null; moveThing(ball, dt); } else ball.trail.length = 0; if (bone) moveThing(bone, dt); for (const n of nums) stepNumber(n, dt);
  if (squirrel) { squirrel.x += squirrel.dir * 470 * S * dt; if (squirrel.x < -60 * S || squirrel.x > W + 60 * S) squirrel = null; }
  pet = Math.max(0, pet - dt * .55); hole.t -= dt * (doing.name === 'dig' ? 0 : .8);
  for (let i = words.length; i--;) { const o = words[i], half = Math.min(W / 2, o.s.length * o.z * .53 * S); o.t += dt; o.x = clamp(o.x + o.vx * S * dt, half, W - half); o.y += o.vy * S * dt; if (o.t > o.life) words.splice(i, 1); } for (let i = flashes.length; i--;) if ((flashes[i].t += dt) > .7) flashes.splice(i, 1);
  for (let i = sparks.length; i--;) { const s = sparks[i]; s.age += dt; s.vy += (s.soft ? 130 : 780) * S * dt; const drag = 1 - dt * (s.soft ? 2.4 : .9); s.vx *= drag; if (s.soft) s.vy *= drag; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > F && s.vy > 0) { s.y = F; s.vy *= -.42; s.vx *= .7; } if (s.age > s.life) sparks.splice(i, 1); }
}
let raf = 0, last = 0, owed = 0, slow = 0;
// A computer that cannot keep up gets a slightly less sharp picture instead of a slower one.
function keepUp(ms) { if (ms > 200) return; slow += (ms - slow) * .03; if (slow > 23 && dpr > 1) { sharp = Math.max(1, dpr - .5); size(); slow = 12; } }
function frame(now) { raf = requestAnimationFrame(frame); keepUp(now - last); owed += Math.min(.05, (now - last) / 1000); last = now; while (owed >= 1 / 120) { act(1 / 120); owed -= 1 / 120; } draw(); }

/* ---------- Hands ---------- */
const spot = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
const overBall = (x, y) => Math.hypot(x - ball.x, y - ball.y) < Math.max(coarse.matches ? 40 : 26, 15 * S), overBlue = (x, y) => Math.abs(x - X) < 62 * S && y < F - J * S + 6 * S && y > F - (J + 98) * S;
function overNumber(x, y) { let best = null, d = Math.max(22, h * .13); for (const n of nums) if (n.state === 'home') for (let k = 0; k < N; k++) { const [a, b] = pointOf(n, k), l = Math.hypot(a - x, b - y); if (l < d) { d = l; best = { n, k: TIPS[n.i].find(q => Math.abs(q - k) < 6) ?? k, x, y }; } } return best; }
let stroke = null;
function rub(x, y) { if (stroke && overBlue(x, y)) pet = Math.min(1.3, pet + Math.hypot(x - stroke[0], y - stroke[1]) / (190 * S)); stroke = [x, y]; }
cv.addEventListener('pointermove', e => {
  if (!doing) return;
  const [x, y] = spot(e); pointer = { x, y, at: clock }; if (numHand) { numHand.x = x; numHand.y = y; return; } if (hand) { hand.x = x; hand.y = y; return; } if (calm.matches) return;
  if (e.pointerType === 'mouse') cv.style.cursor = overBall(x, y) || overNumber(x, y) ? 'grab' : overBlue(x, y) ? 'pointer' : ''; if (e.pointerType === 'mouse' || e.buttons) rub(x, y);
});
cv.addEventListener('pointerdown', e => {
  if (!doing || calm.matches) return; touched = true; const [x, y] = spot(e); pointer = { x, y, at: clock }; say.blur();
  if (overBall(x, y)) { hand = { x, y }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; if (ball.by === 'mouth') { go('tug', { grip: 1 }); tell('Now pull.'); } else { ball.by = 'hand'; tell('Throw it, or hold it up high.'); } return; }
  if (numHand = overNumber(x, y)) { cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; return; }
  if (overBlue(x, y)) { stroke = [x, y]; pet = Math.max(pet, .34); return; }
  if (y < F + 20 * S) { if (!ball.by) toss(x, Math.min(y, F - 20 * S)); else if (ball.by === 'mouth') { free(ball); toss(x, Math.min(y, F - 20 * S)); if (J <= 0) go('chase', { o: ball }); } }
});
function release() {
  stroke = null; if (numHand) { const { n, k } = numHand, q = n.pts[k], l = Math.hypot(q.x, q.y) / S; if (l > 8) spark(...pointOf(n, k), 6 + l * .3 | 0, .7, AFTER[n.i]); numHand = null; cv.style.cursor = ''; return; } if (!hand) return; hand = null; cv.style.cursor = '';
  if (doing.name === 'tug') { const [mx, my] = mouth(), L = Math.hypot(ball.x - mx, ball.y - my) / S, d = Math.sign(ball.x - mx) || side(); ball.by = 'mouth'; ball.grip = .12; ball.from = null; spark(mx, my, 8 + L * .2 | 0, .9, CORAL); if (L > 55) { vx = -d * clamp(L * 3.4, 180, 620); jump(12); go('fall', { over: true }); tell('Blue wins.'); } else go('proud'); sqv += 2; return; }
  ball.by = null; ball.thrown = true; const v = Math.hypot(ball.vx, ball.vy) / S, most = 1500; if (v > most) { ball.vx *= most / v; ball.vy *= most / v; }
}
cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release); cv.addEventListener('mousedown', e => e.preventDefault());
cv.addEventListener('touchstart', e => { if (!doing) return; const [x, y] = spot(e.touches[0]); if (overBall(x, y) || overBlue(x, y) || overNumber(x, y)) e.preventDefault(); }, { passive: false });   // a throw is not a scroll

/* ---------- Words ---------- */
let wait = 0, clearing = 0;
function heard() { clearTimeout(wait); const s = say.value; if (!clean(s)) return; touched = true; const k = find(s); command(k); say.classList.toggle('done', !!k); if (coarse.matches) say.blur(); clearTimeout(clearing); clearing = setTimeout(() => { say.value = ''; say.classList.remove('done'); }, 2600); }
say.addEventListener('blur', () => say.classList.remove('typed'));           // the outline is for people who tab here; typing already shows a caret
say.addEventListener('input', () => { touched = true; clearTimeout(wait); clearTimeout(clearing); say.classList.remove('done'); say.classList.add('typed'); if (find(say.value)) wait = setTimeout(heard, 550); });
$('.ask').addEventListener('submit', e => { e.preventDefault(); heard(); });
addEventListener('keydown', e => {                                      // start typing anywhere. A finished word makes room for the next one.
  if (e.metaKey || e.ctrlKey || e.altKey || e.key.length !== 1) return; const at = document.activeElement;
  if (at === say) { if (say.classList.contains('done')) { say.value = ''; say.classList.remove('done'); } } else if (e.key !== ' ' && (at === document.body || at?.matches('.tricks button'))) { say.value = ''; say.classList.add('typed'); say.focus(); }
});
$('.tricks').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; touched = true; clearTimeout(wait); clearTimeout(clearing); say.value = ''; say.classList.remove('done'); command(find(b.textContent)); });
let ghost = 0;
function example() {                                                    // nobody has touched anything yet: show how it works, once
  const s = 'roll over'; let i = 0; clearInterval(ghost);
  ghost = setInterval(() => { if (touched) { clearInterval(ghost); say.placeholder = 'type a trick'; return; } say.placeholder = s.slice(0, ++i); if (i >= s.length) { clearInterval(ghost); setTimeout(() => { if (!touched) command('roll'); }, 350); setTimeout(() => { say.placeholder = 'type a trick'; if (!touched) tell('Your turn. Type a word, or throw the ball.'); }, 3600); } }, 95);
}

/* ---------- Begin ---------- */
function start() {
  size(); const first = !doing; w = Object.fromEntries(Object.keys(POSE).map(k => [k, 0])); X = W / 2; J = vJ = vx = rot = gait = amp = run = sq = sqv = long = longv = ear = earv = look = tilt = perk = wag = wagAt = open = pant = shiver = eyes = 0; yaw = yawTo = 0; face = 1; headY = null; clock ||= 0; bone = squirrel = null; hand = null; pet = party = 0; hole.t = 0; sparks.length = words.length = flashes.length = 0; ball = thing('ball'); numHand = null; if (first) nums = []; else inPlace(); go('idle');
  cancelAnimationFrame(raf); raf = 0;
  if (calm.matches) { inPlace(); w.sit = 1; ball.x = X + 70 * S; tell('Type a trick, or pick one below.'); draw(); return; }
  if (first) { const wish = new URLSearchParams(location.search).get('say'); ball.x = -100 * S; debut = true; if (wish && find(wish) !== 'haul') { inPlace(); throwIn(); setTimeout(() => { touched = true; say.value = wish.slice(0, 24); heard(); }, 900); } else { X = W + 125 * S; go('haul', { step: 'in' }); tell(SAYS.haul); } } else ball.x = X + 80 * S;
  last = performance.now(); raf = requestAnimationFrame(frame);
}
function refit() {                                                      // a new window size moves everything over, without starting again
  const w0 = W, f0 = F, s0 = S; if (!doing || cv.clientWidth === W && cv.clientHeight === H) return; size(); if (calm.matches) { inPlace(); X = W / 2; ball.x = X + 70 * S; ball.y = F - ball.r * S; draw(); return; }
  const k = W / w0; X *= k; if (squirrel) squirrel.x *= k; for (const o of [ball, bone]) if (o) { o.x *= k; o.y = F - (f0 - o.y) * S / s0; o.vx *= S / s0; o.vy *= S / s0; o.trail.length = 0; } headY = null; words.length = 0; numHand = null; if (hand) release();
  if (doing.name === 'haul') { go('idle'); inPlace(); X = clamp(X, 60 * S, W - 60 * S); throwIn(); } else { doing.plan = null; if (nums.length) inPlace(); }
}
let shown = innerWidth; addEventListener('resize', () => { if (innerWidth === shown && coarse.matches) return; shown = innerWidth; refit(); });   // phones resize when the address bar hides
calm.addEventListener('change', start);
document.fonts.ready.then(start);
})();
