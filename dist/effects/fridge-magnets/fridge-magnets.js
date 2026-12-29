// Fridge magnets, by Tony Schaffert. https://tonyschaffert.com/effects/fridge-magnets/
// A text effect in one file. Nothing to install.
//
//   import fridgeMagnets from './fridge-magnets.js'
//   const fx = fridgeMagnets(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { first: '#e8362c', second: '#1f6fe5', third: '#f5b301', fourth: '#1fa34a', tilt: 1, depth: 1, hands: true, every: 0 };

export default function fridgeMagnets(el, options) {
  let o = { ...defaults, ...options }, em = 16, still = false, clock = 0, next = 0, top = 1, held = null, room = null, ghost = null;
  const { chars, restore } = letters(el);
  // Letters can go anywhere up to the edge of whatever would cut them off.
  let frame = el.parentElement; while (frame && getComputedStyle(frame).overflowX === 'visible') frame = frame.parentElement;
  const mags = chars.map((s, i) => { s.style.willChange = 'transform'; s.style.position = 'relative'; s.style.opacity = 0; const lean = (Math.sin(i * 2.4 + 0.7) * 0.6 + Math.sin(i * 5.1) * 0.4) * 0.16; return { s, i, x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, up: 0, vu: 0, lean, rest: lean, down: false, at: 0.12 + i * Math.min(0.13, 1.2 / chars.length), shown: null }; });
  const mix = (hex, to, k) => `color-mix(in srgb, ${hex} ${100 - k}%, ${to})`;

  // Solid plastic: a stack of darker copies for the side, a soft shadow for the gap behind it.
  function dye() {
    const colors = [o.first, o.second, o.third, o.fourth];
    mags.forEach(m => { m.color = colors[(m.i * 3) % 4]; m.s.style.color = m.color; m.shown = null; });
  }
  function paint(m) {
    m.s.style.transform = `translate(${m.x.toFixed(1)}px,${(m.y - m.up * em * 0.05).toFixed(1)}px) rotate(${m.a.toFixed(4)}rad) scale(${(1 + m.up * 0.12).toFixed(4)})`;
    const up = Math.round(Math.max(0, m.up) * 12) / 12;
    if (m.shown === up) return;
    m.shown = up;
    const side = mix(m.color, '#000', 34), steps = 5, thick = 0.052 * o.depth, list = [`-.008em -.012em 0 ${mix(m.color, '#fff', 55)}`];
    for (let k = 1; k <= steps; k++) list.push(`${(thick * 0.35 * k / steps).toFixed(4)}em ${(thick * k / steps).toFixed(4)}em 0 ${side}`);
    list.push(`${(0.02 + up * 0.12).toFixed(3)}em ${(thick + 0.03 + up * 0.2).toFixed(3)}em ${(0.03 + up * 0.11).toFixed(3)}em rgba(10,20,40,${(0.42 - up * 0.2).toFixed(2)})`);
    m.s.style.textShadow = list.join(',');
  }
  // It hits the door, and the ones next to it feel it.
  function clack(m, power = 1) {
    m.vu = -3 * power; m.va += (Math.random() - 0.5) * 5 * power;
    for (const n of mags) { if (n === m || !n.down || n === held?.m) continue; const d = Math.hypot(place(n)[0] - place(m)[0], place(n)[1] - place(m)[1]) / em; if (d < 2.2) n.va += (n.i % 2 ? 1 : -1) * power * 2.4 * (1 - d / 2.2); }
  }
  const place = m => [m.s.offsetLeft + m.x, m.s.offsetTop + m.y];

  function step(dt) {
    for (const m of mags) {
      const mine = held?.m === m || ghost?.m === m, hand = held?.m === m ? held : ghost;
      if (mine) {
        m.vx += ((hand.x - m.x) * 420 - m.vx * 34) * dt; m.vy += ((hand.y - m.y) * 420 - m.vy * 34) * dt;
        m.va += (-70 * (m.a - Math.max(-0.5, Math.min(0.5, m.vx / em * 0.05))) - 9 * m.va) * dt;
      } else if (m.down && m.up < 0.1) {                                       // on the door it slides, then sticks
        const far = Math.hypot(m.x, m.y);
        if (far && far < em * 0.24) { m.vx += (-m.x * 900 - m.vx * 46) * dt; m.vy += (-m.y * 900 - m.vy * 46) * dt; if (far < 0.4 && Math.hypot(m.vx, m.vy) < 8) m.x = m.y = m.vx = m.vy = 0; }
        else { const v = Math.hypot(m.vx, m.vy), slow = v ? Math.max(0, v - (em * 16 + v * 5) * dt) / v : 0; m.vx *= slow; m.vy *= slow; }
        m.va += (-420 * (m.a - m.rest * o.tilt) - 26 * m.va) * dt;
      }
      m.x += m.vx * dt; m.y += m.vy * dt; m.a += m.va * dt;
      const was = m.up; m.vu += (mine ? (1 - m.up) * 300 - m.vu * 26 : m.down ? -70 : 0) * dt; m.up += m.vu * dt;
      if (!mine && m.up <= 0) { const hit = was > 0.02 && m.vu < -1.5; m.up = 0; if (hit) clack(m, Math.min(1.2, -m.vu / 9)); m.vu = 0; }
      if (room && !mine && (m.vx || m.vy)) for (const [p, v, low, high] of [['x', 'vx', room.l, room.r], ['y', 'vy', room.t, room.b]]) { const at = m[p] + (p === 'x' ? m.s.offsetLeft : m.s.offsetTop), size = p === 'x' ? m.s.offsetWidth : m.s.offsetHeight, over = at < low ? low - at : at + size > high ? high - at - size : 0; if (over) { m[p] += over; m[v] *= -0.35; } }
    }
  }
  function look() {
    em = parseFloat(getComputedStyle(el).fontSize);
    const base = chars[0]?.offsetParent?.getBoundingClientRect(), f = frame?.getBoundingClientRect();
    room = base && f ? { l: f.left - base.left, t: f.top - base.top, r: f.right - base.left, b: f.bottom - base.top } : null;
  }
  // An unseen hand: takes one off, has a look, puts it back a little differently.
  function fidget() {
    if (held || ghost || !mags.length) return;
    const m = mags[Math.random() * mags.length | 0]; if (!m.down) return;
    m.s.style.zIndex = ++top; ghost = { m, x: 0, y: 0, at: clock, dx: (Math.random() - 0.5) * em * 0.9, dy: -em * (0.25 + Math.random() * 0.3) };
  }

  const run = loop(el, (t, dt) => {
    clock = t; still = !dt;
    if (still) return mags.forEach(m => { m.x = m.y = m.up = 0; m.a = m.lean * o.tilt; m.s.style.opacity = 1; m.down = true; paint(m); });
    if (!next) next = o.every ? 1.6 + o.every * 0.4 : Infinity;
    for (const m of mags) if (!m.down && t > m.at) { m.down = true; m.up = 1.7; m.vu = -9; m.a = m.lean * 3; m.s.style.opacity = 1; }
    if (t > next) { fidget(); next = t + o.every; }
    if (ghost) { const u = (t - ghost.at) / 0.9, e = Math.sin(Math.min(1, u) * Math.PI); ghost.x = ghost.dx * e; ghost.y = ghost.dy * e; if (u >= 1) { ghost.m.rest = ghost.m.lean = (Math.random() - 0.5) * 0.34; ghost = null; } }
    const count = Math.max(1, Math.round(dt * 240));
    for (let k = 0; k < count; k++) step(dt / count);
    mags.forEach(paint);
  });

  const find = (x, y) => [...mags].sort((a, b) => (b.s.style.zIndex || 0) - (a.s.style.zIndex || 0)).find(m => { const b = m.s.getBoundingClientRect(); return x > b.left && x < b.right && y > b.top + b.height * 0.08 && y < b.bottom - b.height * 0.08; });
  const hands = grab(el, {
    find(x, y, now) {
      if (still || !o.hands) return null;
      const m = find(x, y);
      if (m && now) { look(); if (ghost?.m === m) ghost = null; m.s.style.zIndex = ++top; held = { m, from: [x, y], start: [m.x, m.y], x: m.x, y: m.y }; }
      return m;
    },
    hold(x, y) { if (held) { held.x = held.start[0] + x - held.from[0]; held.y = held.start[1] + y - held.from[1]; } },
    drop() {
      if (!held) return;
      const { m } = held, v = Math.hypot(m.vx, m.vy), most = em * 14; if (v > most) { m.vx *= most / v; m.vy *= most / v; }
      m.rest = Math.hypot(m.x, m.y) < em * 0.24 ? m.lean : Math.max(-0.4, Math.min(0.4, m.a + m.va * 0.03)); m.vu = -2; held = null;
    },
  });
  const watch = new ResizeObserver(look); watch.observe(el); look();
  dye();
  return {
    set(more) { o = { ...o, ...more }; dye(); if (!still) mags.forEach(paint); run.refresh(); },
    replay() { held = ghost = null; next = 0; mags.forEach(m => { m.down = false; m.x = m.y = m.vx = m.vy = m.va = m.vu = m.up = 0; m.rest = m.lean; m.s.style.opacity = 0; m.s.style.zIndex = ''; }); run.restart(); },
    destroy() { run.stop(); hands.remove(); watch.disconnect(); restore(); },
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

// Wraps every letter in its own span and keeps words whole. Screen readers still get the plain text.
function letters(el, text = el.textContent.trim()) {
  const kept = [...el.childNodes];
  const plain = document.createElement('span'), show = document.createElement('span'), chars = [];
  plain.textContent = text;
  plain.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  show.setAttribute('aria-hidden', 'true');
  show.style.cssText = 'position:relative;display:inline-block';
  text.split(/\s+/).forEach((word, i) => {
    if (i) show.append(' ');
    const w = document.createElement('span');
    w.style.cssText = 'display:inline-block;white-space:nowrap';
    for (const ch of word) {
      const s = document.createElement('span');
      s.style.display = 'inline-block'; s.textContent = ch; s.word = i;
      w.append(s); chars.push(s);
    }
    show.append(w);
  });
  el.replaceChildren(plain, show);
  return { show, chars, restore() { el.replaceChildren(...kept); } };
}

// Lets people take hold of something inside el. find(x, y) returns what is under the pointer, or nothing.
// Scrolling only stops while something is actually held.
function grab(el, { find, hold, drop, pass }) {
  let id = null, last = null;
  const down = e => {
    if (e.button || id !== null || !find(e.clientX, e.clientY, true)) return;
    id = e.pointerId; el.style.cursor = 'grabbing'; hold(e.clientX, e.clientY);
  };
  const move = e => {
    if (e.pointerId === id) return hold(e.clientX, e.clientY);
    if (id !== null || e.pointerType !== 'mouse') return;
    if (last && performance.now() - last.t < 120) pass?.(e.clientX, e.clientY, e.clientX - last.x, e.clientY - last.y);
    last = { x: e.clientX, y: e.clientY, t: performance.now() };
    el.style.cursor = find(e.clientX, e.clientY) ? 'grab' : '';
  };
  const up = e => { if (e.pointerId !== id) return; id = null; el.style.cursor = ''; drop(); };
  const quiet = e => { const p = e.touches ? e.touches[0] : e; if (id !== null || find(p.clientX, p.clientY)) e.preventDefault(); };
  const select = el.style.webkitUserSelect;
  el.style.webkitUserSelect = el.style.userSelect = 'none';
  const list = [[el, 'pointerdown', down], [window, 'pointermove', move], [window, 'pointerup', up], [window, 'pointercancel', up], [el, 'mousedown', quiet], [el, 'touchstart', quiet]];
  for (const [on, name, fn] of list) on.addEventListener(name, fn, { passive: fn !== quiet });
  return { remove() { for (const [on, name, fn] of list) on.removeEventListener(name, fn); el.style.cursor = ''; el.style.webkitUserSelect = el.style.userSelect = select; } };
}
