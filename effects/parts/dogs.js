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
