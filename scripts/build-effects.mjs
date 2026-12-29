#!/usr/bin/env node
// Generates /effects/ from effects/catalog.mjs and effects/src/. No dependencies.
// Run: node scripts/build-effects.mjs   (then build-blog.mjs, which writes the sitemap)
// Every effect is published as one self-contained file: the shared parts it names are copied in.

import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import catalog from '../effects/catalog.mjs';
import { iconTags } from '../logo/icons.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://tonyschaffert.com';
const read = path => readFileSync(join(root, path), 'utf8');
const write = (path, text) => { const to = join(root, 'dist', path); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, text); console.log(`wrote dist/${path}`); };
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = (d, cls = 'icon-arrow') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
const LEFT = 'M20 12H4M11 5l-7 7 7 7', RIGHT = 'M4 12h16M13 5l7 7-7 7', DOWN = 'M12 4v12M6 11l6 6 6-6M5 20h14', UPRIGHT = 'M7 17 17 7M7 7h10v10';
const copyIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';

function bundle(fx) {
  const [first, ...rest] = read(`effects/src/${fx.slug}.js`).split('\n');
  const parts = first.replace('//=', '').trim().split(/\s+/).map(p => read(`effects/parts/${p}.js`).trim());
  return `// ${fx.name}, by Tony Schaffert. ${SITE}/effects/${fx.slug}/\n// ${fx.kind === 'text' ? 'A text effect' : 'A background'} in one file. Nothing to install.\n//\n//   import ${fx.fn} from './${fx.slug}.js'\n//   const fx = ${fx.fn}(element, { /* any of the defaults below */ })\n//   fx.set({ ... })   fx.destroy()\n\n${rest.join('\n').trim()}\n\n${parts.join('\n\n')}\n`;
}
// Just enough color to read by: comments, strings, keywords.
const paint = code => esc(code).replace(/(\/\/[^\n]*)|(`[^`]*`|'[^'\n]*')|\b(import|export|default|const|let|function|return|if|else|for|of|while|from|new|async|await)\b/g, (m, c, s, k) => c ? `<i class="c">${m}</i>` : s ? `<i class="s">${m}</i>` : `<i class="k">${m}</i>`);

const head = ({ title, description, path, image, jsonLd }) => `<!doctype html>
<html lang="en">
<head>
  <style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0b0b0e">
  <title>${esc(title)} | Tony Schaffert</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${SITE}${path}">
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${SITE}${path}">
  <meta property="og:site_name" content="Tony Schaffert">${existsSync(join(root, 'dist', image)) ? `
  <meta property="og:image" content="${SITE}/${image}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">` : `
  <meta name="twitter:card" content="summary">`}
  ${iconTags}
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/blogs/blog.css">
  <link rel="stylesheet" href="/effects/effects.css">
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <script src="/pages.js" defer></script>
  <script src="/ts-logo.js" defer></script>
  <script src="/blogs/blog.js" defer></script>
  <script src="/effects/lab.js" type="module"></script>
</head>
<body data-copied="Copied" data-copy-failed="Select and copy" data-link-copied="Link copied">
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header">
    <a class="brand" href="/" aria-label="Tony Schaffert, home"><ts-logo class="brand-mark"><img src="/assets/ts-logo.svg" alt="" width="55" height="40"></ts-logo><span>tony<span class="brand-last">schaffert</span><span class="brand-dot">.</span></span></a>
    <nav aria-label="Main navigation"><a href="/#work">My work</a><a href="/effects/">Effects</a><a href="/blogs/en/">Blog</a></nav>
  </header>`;
const footer = `<footer class="site-footer"><a href="/" class="footer-wordmark">tonyschaffert<span>.</span></a><p>Made with curiosity. And probably a dad joke.</p><span class="mono">© <span id="year">${new Date().getUTCFullYear()}</span> TONY SCHAFFERT</span><a class="back-top" href="#" aria-label="Back to top">${icon('M12 20V4M5 11l7-7 7 7')}</a></footer>
  <p id="copy-status" class="sr-only" role="status" aria-live="polite"></p>
</body>
</html>
`;
const author = { '@type': 'Person', name: 'Tony Schaffert', url: `${SITE}/` };
const colors = fx => `--stage:${fx.stage[0]};--ink:${fx.stage[1]};--k:${fx.size || 1}`;
const sample = (fx, id = '') => fx.kind === 'text'
  ? `<div class="fx-text${fx.font === 'mono' ? ' is-mono' : ''}${fx.raise ? ' is-raised' : ''}"${id} data-fx="${fx.slug}">${esc(fx.text)}</div>`
  : `<div class="fx-back"${id} data-fx="${fx.slug}"></div>`;

const kinds = [['background', 'Backgrounds', 'backgrounds'], ['text', 'Text', 'text']];
const order = kinds.flatMap(([k]) => catalog.filter(fx => fx.kind === k));

function gallery() {
  const wall = kinds.map(([kind, label, id]) => `
    <section class="wall-section section-wrap" id="${id}" data-kind="${kind}" aria-labelledby="${id}-title">
      <h2 id="${id}-title">${label}</h2>
      <ul class="wall">${catalog.filter(fx => fx.kind === kind).map(fx => `
        <li class="tile${fx.wide ? ' is-wide' : ''}" style="${colors(fx)}"><a href="/effects/${fx.slug}/" aria-label="${esc(`${fx.name}. ${fx.line}`)}"><span class="tile-stage" style="view-transition-name:fx-${fx.slug};view-transition-class:fx-stage" data-preview="${esc(JSON.stringify(fx.preview))}" aria-hidden="true">${sample(fx).replace(/div/g, 'span')}</span><span class="tile-name">${esc(fx.name)}</span></a></li>`).join('')}
      </ul>
    </section>`).join('');
  const description = `${catalog.length} free background and text effects for websites, in plain JavaScript. Open one, adjust it, and copy the code. Works with React too.`;
  return `${head({ title: 'Background and text effects to copy', description, path: '/effects/', image: 'effects/card.jpg', jsonLd: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Background and text effects', url: `${SITE}/effects/`, author, hasPart: order.map(fx => ({ '@type': 'SoftwareSourceCode', name: fx.name, url: `${SITE}/effects/${fx.slug}/` })) } })}
  <main id="main">
    <section class="fx-head section-wrap">
      <h1>Motion you can take.</h1>
      <p>Backgrounds and text effects, free to copy. Open one, adjust it until it fits, and take the code.</p>
      <nav class="fx-filter" aria-label="Show"><a href="#main" data-show="all" aria-current="true">Everything</a><a href="#backgrounds" data-show="background">Backgrounds</a><a href="#text" data-show="text">Text</a></nav>
    </section>${wall}
  </main>
  ${footer}`;
}

const control = (fx, [key, label, min, max, step], defaults) => {
  const value = { ...defaults, ...fx.start }[key], id = `c-${key}`;
  if (min === true) return `<label class="ctl ctl-switch" for="${id}"><span>${label}</span><input type="checkbox" id="${id}" name="${key}"${value ? ' checked' : ''}></label>`;
  if (min === 'word') return `<label class="ctl ctl-text" for="${id}"><span>${label}</span><input type="text" id="${id}" name="${key}" value="${esc(value)}" maxlength="9" spellcheck="false"></label>`;
  if (min === undefined) return `<label class="ctl ctl-color" for="${id}"><span>${label}</span><input type="color" id="${id}" name="${key}" value="${value}"></label>`;
  return `<label class="ctl ctl-range" for="${id}"><span>${label}</span><output for="${id}">${value}</output><input type="range" id="${id}" name="${key}" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
};

async function page(fx) {
  const { defaults } = await import(`../effects/src/${fx.slug}.js`);
  const i = order.indexOf(fx), before = order[(i + order.length - 1) % order.length], after = order[(i + 1) % order.length];
  const source = bundle(fx), text = fx.kind === 'text';
  const description = `${fx.line} ${fx.search}: free, in one JavaScript file with nothing to install. Adjust it and copy the code.`;
  return `${head({ title: `${fx.name}: ${fx.search}`, description, path: `/effects/${fx.slug}/`, image: `effects/${fx.slug}/card.jpg`, jsonLd: { '@context': 'https://schema.org', '@type': 'SoftwareSourceCode', name: fx.name, description: fx.about, url: `${SITE}/effects/${fx.slug}/`, programmingLanguage: 'JavaScript', isAccessibleForFree: true, author } })}
  <main id="main" class="fx-page" data-slug="${fx.slug}" data-fn="${fx.fn}" data-kind="${fx.kind}" data-start="${esc(JSON.stringify(fx.start || {}))}" data-needs="${esc(JSON.stringify(fx.needs || {}))}">
    <div class="fx-top">
      <div class="stage" style="${colors(fx)};view-transition-name:fx-${fx.slug};view-transition-class:fx-stage">${sample(fx, ' id="fx"')}</div>
      <div class="fx-panel">
        <h1>${esc(fx.name)}</h1>
        <p class="fx-line">${esc(fx.line)}</p>
        <form class="fx-controls" aria-label="Adjust ${esc(fx.name)}" autocomplete="off">
          ${text ? `<label class="ctl ctl-text" for="c-words"><span>Your text</span><input type="text" id="c-words" value="${esc(fx.text)}" maxlength="140" spellcheck="false"></label>` : ''}
          ${fx.controls.map(c => control(fx, c, defaults)).join('\n          ')}
          <div class="fx-actions"><button class="button button-outline" type="button" data-replay hidden>Replay</button><button class="button button-outline" type="reset">Reset</button></div>
        </form>
      </div>
    </div>
    <div class="fx-bar section-wrap"><a href="/effects/#${text ? 'text' : 'backgrounds'}">All effects</a><span class="fx-step"><a href="/effects/${before.slug}/" rel="prev" aria-label="Previous: ${esc(before.name)}">${icon(LEFT)}<span>${esc(before.name)}</span></a><a href="/effects/${after.slug}/" rel="next" aria-label="Next: ${esc(after.name)}"><span>${esc(after.name)}</span>${icon(RIGHT)}</a></span></div>
    <section class="fx-about section-wrap"><p>${esc(fx.about)}</p><p class="fx-tip">${esc(fx.tip)}</p></section>
    <section class="fx-code section-wrap" aria-labelledby="code-title">
      <h2 id="code-title">Take it</h2>
      <ol class="fx-steps">
        <li><h3>Get the file</h3><p>One file, ${(source.length / 1024).toFixed(1)} KB, no packages.${fx.note ? ` ${esc(fx.note)}` : ''}</p><div class="post-actions"><a class="button button-white" href="/effects/${fx.slug}/${fx.slug}.js" download>Download ${fx.slug}.js ${icon(DOWN)}</a><button class="copy-btn" type="button" hidden data-copy="${esc(source)}" aria-label="Copy the whole file">${copyIcon}<span>Copy the file</span></button></div></li>
        <li><h3>Use it</h3><p>This already has your settings from above.</p>
          <div class="fx-tabs" role="tablist" aria-label="Framework"><button type="button" role="tab" id="tab-html" aria-controls="use" aria-selected="true">HTML</button><button type="button" role="tab" id="tab-react" aria-controls="use" aria-selected="false" tabindex="-1">React</button></div>
          <div class="fx-use" id="use" role="tabpanel" aria-labelledby="tab-html"><pre><code id="use-code"></code></pre><button class="copy-btn" type="button" hidden data-copy="" id="use-copy" aria-label="Copy this code">${copyIcon}<span>Copy</span></button></div></li>
      </ol>
      <p class="share-line"><span>On your phone? Send this page to where your code lives.</span> <button class="share-btn" type="button" hidden data-share data-share-title="${esc(fx.name)}"><span>Send this page</span> ${icon(UPRIGHT)}</button></p>
      <details class="fx-source"><summary>Read the code</summary><pre tabindex="0"><code>${paint(source)}</code></pre></details>
    </section>
  </main>
  ${footer}`;
}

for (const fx of catalog) {
  write(`effects/${fx.slug}/${fx.slug}.js`, bundle(fx));
  write(`effects/${fx.slug}/index.html`, await page(fx));
}
write('effects/index.html', gallery());

// Homepage search: one entry per effect, between the markers in dist/script.js.
const entries = [`  {title:'Effects',description:'Background and text effects to copy, in plain JavaScript or React.',href:'/effects/',keywords:'effects motion design animation library components backgrounds text samples code free copy react'}`,
  ...order.map(fx => `  {title:${JSON.stringify(fx.name)},description:${JSON.stringify(`${fx.kind === 'text' ? 'Text effect' : 'Background'}: ${fx.line}`)},href:'/effects/${fx.slug}/',keywords:${JSON.stringify(`effect motion animation ${fx.search} ${fx.keywords}`)}}`)];
const script = read('dist/script.js');
write('script.js', script.replace(/( *\/\/ effects:start[^\n]*\n)[\s\S]*?( *\/\/ effects:end)/, (_, a, b) => `${a}${entries.join(',\n')}\n${b}`));
