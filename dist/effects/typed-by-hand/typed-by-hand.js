// Typed by hand, by Tony Schaffert. https://tonyschaffert.com/effects/typed-by-hand/
// A text effect in one file. Nothing to install.
//
//   import typedByHand from './typed-by-hand.js'
//   const fx = typedByHand(element, { /* any of the defaults below */ })
//   fx.set({ ... })   fx.destroy()

export const defaults = { caret: '#37dcf5', speed: 1, typos: 0.06, hold: 2.2, repeat: true };

export default function typedByHand(el, options) {
  let o = { ...defaults, ...options };
  const kept = [...el.childNodes], text = el.textContent.trim(), lines = text.split('|').map(s => s.trim()).filter(Boolean);
  const plain = document.createElement('span'), show = document.createElement('span'), caret = document.createElement('span');
  plain.textContent = lines.join('. ');
  plain.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  show.setAttribute('aria-hidden', 'true'); show.style.whiteSpace = 'pre-wrap';
  caret.setAttribute('aria-hidden', 'true');
  caret.style.cssText = 'display:inline-block;width:.09em;height:1.05em;margin-left:.06em;vertical-align:-.16em';
  el.replaceChildren(plain, show, caret);
  const NEAR = { a: 's', b: 'v', c: 'x', d: 'f', e: 'r', f: 'g', g: 'h', h: 'j', i: 'o', k: 'l', l: 'k', m: 'n', n: 'm', o: 'p', p: 'o', r: 't', s: 'd', t: 'y', u: 'i', v: 'b', w: 'e', y: 'u' };
  let keys = [], line = 0, clock = 0, due = 0, pressed = 0;
  // A line becomes a list of key presses, slips and corrections included.
  function plan(s) {
    keys = [];
    let so = '';
    [...s].forEach((ch, i) => {
      const slip = NEAR[ch.toLowerCase()];
      if (slip && i > 2 && Math.random() < o.typos) {
        keys.push([so + slip, 0.09], [so + slip, 0.24 + Math.random() * 0.2], [so, 0.13]);
      }
      so += ch;
      const pause = ch === ' ' ? 0.05 : /[.,;:!?]/.test(ch) ? 0.3 : /[(){}[\]]/.test(ch) ? 0.17 : 0.045 + Math.random() * 0.075;
      keys.push([so, pause]);
    });
    keys.push([s, o.hold]);
    if (o.repeat || line < lines.length - 1) for (let n = s.length - 1; n >= 0; n--) keys.push([s.slice(0, n), 0.022]);
  }
  const run = loop(el, (t, dt) => {
    caret.style.background = o.caret;
    if (!dt) { show.textContent = lines[0]; caret.style.opacity = 1; return; }
    clock += dt * o.speed;
    while (clock >= due) {
      if (!keys.length) {
        if (line >= lines.length) { if (!o.repeat) break; line = 0; }
        plan(lines[line]); line++;
        due = clock + 0.25; break;
      }
      const [now, wait] = keys.shift();
      if (show.textContent !== now) { show.textContent = now; pressed = t; }
      due = clock + wait;
    }
    caret.style.opacity = t - pressed < 0.45 || t % 1.06 < 0.53 ? 1 : 0;   // steady while typing, blinking at rest
  });
  const again = () => { keys = []; line = 0; clock = due = 0; show.textContent = ''; };
  return {
    set(more) { o = { ...o, ...more }; run.refresh(); },
    replay: again,
    destroy() { run.stop(); el.replaceChildren(...kept); },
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
