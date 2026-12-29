// The /effects/ pages: live tiles on the wall, and the controls and code on each effect's own page.
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
// Safari can run this before the styles apply. Effects measure the page and read its colors, so wait until effects.css is in.
const box = $('.stage,.tile-stage');
for (let tries = 0; box && getComputedStyle(box).display !== 'grid' && tries < 300; tries++) await new Promise(r => setTimeout(r, 16));
const load = slug => import(`/effects/${slug}/${slug}.js`);

/* The wall: an effect starts when its tile comes near the screen. */
const near = new IntersectionObserver(list => {
  for (const { isIntersecting, target } of list) {
    if (!isIntersecting) continue;
    near.unobserve(target);
    const fx = $('[data-fx]', target);
    load(fx.dataset.fx).then(m => m.default(fx, JSON.parse(target.dataset.preview)));
  }
}, { rootMargin: '160px' });
$$('.tile-stage').forEach(t => near.observe(t));

const filters = $$('.fx-filter a');
function show(kind) {
  $$('.wall-section').forEach(s => { s.hidden = kind !== 'all' && s.dataset.kind !== kind; });
  filters.forEach(a => a.setAttribute('aria-current', a.dataset.show === kind));
}
filters.forEach(a => a.addEventListener('click', e => { e.preventDefault(); show(a.dataset.show); history.replaceState(null, '', a.dataset.show === 'all' ? location.pathname : a.getAttribute('href')); }));

/* One effect */
const page = $('.fx-page');
if (page) {
  const { slug, fn, kind } = page.dataset, start = JSON.parse(page.dataset.start), form = $('.fx-controls'), words = $('#c-words'), code = $('#use-code');
  const isText = kind === 'text', { default: effect, defaults } = await load(slug);
  let fx, tab = 'html';

  const settings = () => Object.fromEntries($$('input[name]', form).map(i => [i.name, i.type === 'checkbox' ? i.checked : i.type === 'range' ? Number(i.value) : i.value]));
  function mount() {
    fx?.destroy();
    const el = $('#fx');
    if (isText) el.textContent = words.value.trim() || words.defaultValue;
    fx = effect(el, settings());
    $('[data-replay]').hidden = !fx.replay;
  }
  const safe = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function write() {
    const now = settings(), changed = [...Object.entries(JSON.parse(page.dataset.needs)), ...Object.entries(now).filter(([k, v]) => v !== defaults[k])].map(([k, v]) => `${k}: ${typeof v === 'string' ? `'${v.replace(/['\\]/g, '\\$&')}'` : v}`);
    const options = changed.length ? `{ ${changed.join(', ')} }` : '', text = isText ? words.value.trim() || words.defaultValue : '';
    const Name = fn[0].toUpperCase() + fn.slice(1);
    const html = isText
      ? `<h1 id="headline">${safe(text)}</h1>\n\n<script type="module">\n  import ${fn} from './${slug}.js'\n\n  ${fn}(document.querySelector('#headline')${options && `, ${options}`})\n</script>`
      : `<section id="hero" style="min-height: 100vh">\n  Your content goes on top.\n</section>\n\n<script type="module">\n  import ${fn} from './${slug}.js'\n\n  ${fn}(document.querySelector('#hero')${options && `, ${options}`})\n</script>`;
    const react = `'use client'\nimport { useEffect, useRef } from 'react'\nimport ${fn} from './${slug}.js'\n\nexport function ${Name}({ children, ...rest }) {\n  const ref = useRef(null)\n  useEffect(() => {\n    const fx = ${fn}(ref.current${options && `, ${options}`})\n    return () => fx.destroy()\n  }, [])\n  return <${isText ? 'h1' : 'section'} ref={ref} {...rest}>{children}</${isText ? 'h1' : 'section'}>\n}\n\n${isText ? `// <${Name}>${/[{}<>]/.test(text) ? `{${JSON.stringify(text)}}` : text}</${Name}>` : `// <${Name} style={{ minHeight: '100vh' }}>Your content</${Name}>`}`;
    const out = tab === 'html' ? html : react;
    code.textContent = out;
    $('#use-copy').dataset.copy = out;
  }
  const label = i => { const o = $(`output[for="${i.id}"]`); if (o) o.textContent = i.value; };

  form.addEventListener('input', e => {
    if (e.target === words) mount(); else { label(e.target); fx.set({ [e.target.name]: settings()[e.target.name] }); }
    write();
  });
  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('reset', () => setTimeout(() => { $$('input', form).forEach(label); mount(); write(); }));
  $('[data-replay]').addEventListener('click', () => fx.replay());

  const tabs = $$('[role=tab]');
  const pick = t => { tab = t.id.slice(4); tabs.forEach(b => { b.setAttribute('aria-selected', b === t); b.tabIndex = b === t ? 0 : -1; }); $('#use').setAttribute('aria-labelledby', t.id); write(); };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pick(t));
    t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.stopPropagation(); const n = tabs[(i + 1) % tabs.length]; n.focus(); pick(n); } });
  });

  // Left and right arrows walk through the collection.
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input,button,pre,summary')) return;
    const to = { ArrowLeft: 'prev', ArrowRight: 'next' }[e.key];
    if (to) $(`a[rel=${to}]`).click();
  });
  mount(); write();
}
