#!/usr/bin/env node
// Generates the blog under dist/blogs/ from the post files in blog/.
// No dependencies. Run: node scripts/build-blog.mjs
// The output is committed, so Netlify still needs no build step.

import { mkdirSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import effects from '../effects/catalog.mjs';
import { iconTags } from '../logo/icons.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://tonyschaffert.com';
const LANGS = ['en', 'pt'];
const HTML_LANG = { en: 'en', pt: 'pt-BR' };

const ui = {
  en: {
    work: 'My work', effects: 'Effects', blog: 'Blog', switchLabel: 'Ler em português', switchText: 'PT',
    skip: 'Skip to content',
    blogTitle: 'Blog', blogHeadline: ['Notes, snippets,', 'things worth stealing.'],
    blogDescription: 'Code, snippets and terminal tricks from Tony Schaffert, ready to copy and paste.',
    blogIntro: 'Short posts with code you can copy, paste and download.',
    read: 'Read the post', allPosts: 'All posts',
    copy: 'Copy', copied: 'Copied', copyFailed: 'Select and copy',
    copyAll: n => `Copy all ${n} aliases`, download: 'Download the .zsh file',
    copyGroup: 'Copy group', copyAlias: name => `Copy the ${name} alias`, copyCommand: 'Copy command',
    share: 'Send this page to your Mac', shareNote: 'Reading on your phone? Share the link and open it where your terminal lives.',
    linkCopied: 'Link copied',
    before: 'before', after: 'after', keys: (a, b) => `${a} keystrokes down to ${b}`,
    jump: 'Jump to a group', aliasCount: n => `${n} ALIASES`,
    installEyebrow: 'SETUP', installTitle: ['Three steps.', 'About a minute.'],
    steps: [
      ['Open your config', 'This opens ~/.zshrc in TextEdit and creates the file if you do not have one yet.', 'touch ~/.zshrc && open -e ~/.zshrc'],
      ['Paste the aliases', 'Copy the ones you want from this page, paste them at the bottom of the file, and save.', null],
      ['Reload the terminal', 'Run this once, or just open a new terminal window. Then try one: type battery and press Return.', 'source ~/.zshrc'],
    ],
    oneLinerTitle: 'Prefer one command?',
    oneLinerText: 'This downloads the full file to ~/.mac-aliases.zsh and loads it from your config. You can read the file first.',
    readFile: 'Read the file',
    listEyebrow: 'THE LIST',
    closingEyebrow: 'CAME HERE FROM A REEL?', closingTitle: ['More shortcuts', 'on the way.'],
    closingText: handle => `Follow ${handle} for the next one.`,
    handle: '@therealtifao',
    footer: 'Made with curiosity. And probably a dad joke.', top: 'Back to top',
    fileHeader: url => ['Mac terminal aliases, from tonyschaffert.com', url, 'Paste into ~/.zshrc, then run: source ~/.zshrc'],
  },
  pt: {
    work: 'Projetos', effects: 'Efeitos', blog: 'Blog', switchLabel: 'Read in English', switchText: 'EN',
    skip: 'Pular para o conteúdo',
    blogTitle: 'Blog', blogHeadline: ['Notas, snippets,', 'coisas para copiar sem culpa.'],
    blogDescription: 'Código, snippets e truques de terminal do Tony Schaffert, prontos para copiar e colar.',
    blogIntro: 'Posts curtos com código para copiar, colar e baixar.',
    read: 'Ler o post', allPosts: 'Todos os posts',
    copy: 'Copiar', copied: 'Copiado', copyFailed: 'Selecione e copie',
    copyAll: n => `Copiar os ${n} aliases`, download: 'Baixar o arquivo .zsh',
    copyGroup: 'Copiar grupo', copyAlias: name => `Copiar o alias ${name}`, copyCommand: 'Copiar comando',
    share: 'Enviar esta página para o seu Mac', shareNote: 'Lendo no celular? Compartilhe o link e abra onde o seu terminal está.',
    linkCopied: 'Link copiado',
    before: 'antes', after: 'depois', keys: (a, b) => `De ${a} teclas para ${b}`,
    jump: 'Ir para um grupo', aliasCount: n => `${n} ALIASES`,
    installEyebrow: 'INSTALAÇÃO', installTitle: ['Três passos.', 'Cerca de um minuto.'],
    steps: [
      ['Abra a sua configuração', 'Isto abre o ~/.zshrc no TextEdit e cria o arquivo se você ainda não tiver um.', 'touch ~/.zshrc && open -e ~/.zshrc'],
      ['Cole os aliases', 'Copie os que você quiser desta página, cole no final do arquivo e salve.', null],
      ['Recarregue o terminal', 'Rode isto uma vez, ou abra uma nova janela do terminal. Depois teste: digite battery e aperte Return.', 'source ~/.zshrc'],
    ],
    oneLinerTitle: 'Prefere um comando só?',
    oneLinerText: 'Isto baixa o arquivo completo para ~/.mac-aliases.zsh e o carrega a partir da sua configuração. Você pode ler o arquivo antes.',
    readFile: 'Ler o arquivo',
    listEyebrow: 'A LISTA',
    closingEyebrow: 'VEIO DE UM REEL?', closingTitle: ['Mais atalhos', 'a caminho.'],
    closingText: handle => `Siga ${handle} para não perder o próximo.`,
    handle: '@therealtifao.br',
    footer: 'Feito com curiosidade. E provavelmente uma piada de pai.', top: 'Voltar ao topo',
    fileHeader: url => ['Aliases para o terminal do Mac, de tonyschaffert.com', url, 'Cole no ~/.zshrc e depois rode: source ~/.zshrc'],
  },
};

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad = n => String(n).padStart(2, '0');
const arrow = '<svg class="icon-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7M7 7h10v10"/></svg>';
const copyIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>';

function formatDate(iso, lang) {
  return new Intl.DateTimeFormat(HTML_LANG[lang], { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${iso}T00:00:00Z`)).toUpperCase();
}

// "alias name='value'" split into its parts.
function parseAlias(line) {
  const match = /^alias ([^=]+)=(['"])(.*)\2$/s.exec(line);
  if (!match) throw new Error(`Not an alias line: ${line}`);
  return { name: match[1], quote: match[2], value: match[3] };
}
function highlight(line) {
  const { name } = parseAlias(line);
  const rest = line.slice(`alias ${name}=`.length);
  return `<span class="k">alias</span> <span class="n">${esc(name)}</span><span class="k">=</span><span class="s">${esc(rest)}</span>`;
}

function head({ lang, title, description, path, altPath, type, jsonLd }) {
  const url = `${SITE}${path}`;
  const alt = Object.entries(altPath).map(([l, p]) => `<link rel="alternate" hreflang="${HTML_LANG[l]}" href="${SITE}${p}">`).join('');
  return `<!doctype html>
<html lang="${HTML_LANG[lang]}">
<head>
  <style>@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}</style>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0b0b0e">
  <title>${esc(title)} | Tony Schaffert</title>
  <meta name="description" content="${esc(description)}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${url}">
  ${alt}<link rel="alternate" hreflang="x-default" href="${SITE}${altPath.en}">
  <meta property="og:type" content="${type}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${url}">
  <meta property="og:site_name" content="Tony Schaffert">
  <meta property="og:locale" content="${lang === 'pt' ? 'pt_BR' : 'en_US'}">
  <meta name="twitter:card" content="summary">
  ${iconTags}
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/blogs/blog.css">
  <script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
  <script src="/pages.js" defer></script>
  <script src="/ts-logo.js" defer></script>
  <script src="/blogs/blog.js" defer></script>
</head>`;
}

function header(lang, otherPath) {
  const t = ui[lang];
  const other = lang === 'en' ? 'pt' : 'en';
  return `<a class="skip-link" href="#main">${t.skip}</a>
  <header class="site-header">
    <a class="brand" href="/" aria-label="Tony Schaffert, home"><ts-logo class="brand-mark"><img src="/assets/ts-logo.svg" alt="" width="55" height="40"></ts-logo><span>tony<span class="brand-last">schaffert</span><span class="brand-dot">.</span></span></a>
    <nav aria-label="Main navigation"><a href="/#work">${t.work}</a><a href="/effects/">${t.effects}</a><a href="/blogs/${lang}/">${t.blog}</a><a class="lang-switch mono" href="${otherPath}" hreflang="${HTML_LANG[other]}" lang="${HTML_LANG[other]}" aria-label="${t.switchLabel}">${t.switchText}</a></nav>
  </header>`;
}

function footer(lang) {
  const t = ui[lang];
  return `<footer class="site-footer"><a href="/" class="footer-wordmark">tonyschaffert<span>.</span></a><p>${t.footer}</p><span class="mono">© <span id="year">${new Date().getUTCFullYear()}</span> TONY SCHAFFERT</span><a class="back-top" href="#" aria-label="${t.top}"><svg class="icon-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 20V4M5 11l7-7 7 7"/></svg></a></footer>`;
}

const copyButton = (label, text, extra = '') =>
  `<button class="copy-btn" type="button" hidden ${extra} aria-label="${esc(label)}">${copyIcon}<span>${text}</span></button>`;

function snippet(command, lang) {
  const t = ui[lang];
  return `<div class="snippet"><code data-snippet><span class="p" aria-hidden="true">$</span>${esc(command)}</code>${copyButton(t.copyCommand, t.copy, `data-copy="${esc(command)}"`)}</div>`;
}

function aliasFile(post, lang) {
  const t = ui[lang];
  const url = `${SITE}/blogs/${lang}/${post.slug}/`;
  const rule = `# ${'-'.repeat(60)}`;
  const lines = [rule, ...t.fileHeader(url).map(l => `# ${l}`), rule, ''];
  for (const group of post.groups) {
    lines.push(`# ${group.title[lang]}`);
    if (group.note) lines.push(`# ${group.note[lang]}`);
    for (const [line, about] of group.items) lines.push(`# ${about[lang]}`, line);
    lines.push('');
  }
  return lines.join('\n');
}

function postPage(post, lang) {
  const t = ui[lang];
  const p = post.text[lang];
  const path = `/blogs/${lang}/${post.slug}/`;
  const altPath = Object.fromEntries(LANGS.map(l => [l, `/blogs/${l}/${post.slug}/`]));
  const other = lang === 'en' ? 'pt' : 'en';
  const count = post.groups.reduce((n, g) => n + g.items.length, 0);
  const fileUrl = `${path}${post.file}`;
  const demoLine = post.groups.flatMap(g => g.items).map(([line]) => parseAlias(line)).find(a => a.name === post.demo);
  const oneLiner = `curl -fsSL ${SITE}${fileUrl} -o ~/.mac-aliases.zsh && echo 'source ~/.mac-aliases.zsh' >> ~/.zshrc && source ~/.zshrc`;

  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: p.title, description: p.description,
    url: `${SITE}${path}`, datePublished: post.date, inLanguage: HTML_LANG[lang],
    author: { '@type': 'Person', name: 'Tony Schaffert', url: `${SITE}/` },
    mainEntityOfPage: `${SITE}${path}`,
  };

  const groups = post.groups.map((group, i) => `
      <section class="alias-group" id="${group.id}" aria-labelledby="${group.id}-title" data-group>
        <div class="group-head"><div><p class="eyebrow section-label"><span>${pad(i + 1)} /</span> ${t.aliasCount(group.items.length)}</p><h3 id="${group.id}-title">${esc(group.title[lang])}</h3>${group.note ? `<p class="group-note">${esc(group.note[lang])}</p>` : ''}</div>${copyButton(`${t.copyGroup}: ${group.title[lang]}`, t.copyGroup, 'data-copy-group')}</div>
        <ul class="alias-list">${group.items.map(([line, about]) => `
          <li class="alias-row"><code class="alias-code" data-snippet>${highlight(line)}</code><p class="alias-desc">${esc(about[lang])}</p>${copyButton(t.copyAlias(parseAlias(line).name), t.copy, 'data-copy-row')}</li>`).join('')}
        </ul>
      </section>`).join('');

  const steps = t.steps.map(([title, text, command], i) => `
        <li class="step"><span class="step-number mono" aria-hidden="true">${pad(i + 1)}</span><h3>${esc(title)}</h3><p>${esc(text)}</p>${command ? snippet(command, lang) : `<a class="step-link" href="#list">${t.copyAll(count)} ${arrow}</a>`}</li>`).join('');

  return `${head({ lang, title: p.title, description: p.description, path, altPath, type: 'article', jsonLd })}
<body data-copied="${t.copied}" data-copy-failed="${t.copyFailed}" data-link-copied="${t.linkCopied}">
  ${header(lang, altPath[other])}
  <main id="main" class="post">
    <section class="post-hero section-wrap" aria-labelledby="post-title">
      <div class="post-hero-copy">
        <p class="eyebrow"><a href="/blogs/${lang}/">${t.blog.toUpperCase()}</a><span aria-hidden="true"> / </span>${p.tags.join(' · ')} · <time datetime="${post.date}">${formatDate(post.date, lang)}</time></p>
        <h1 id="post-title" style="view-transition-name:post-${post.slug};view-transition-class:post-title" aria-label="${esc(p.title)}">${esc(p.headline[0])}<br>${esc(p.headline[1])}<span class="wonderful">${esc(p.headline[2])}</span></h1>
        <p class="post-lead">${esc(p.lead(count))}</p>
        <div class="post-actions">
          <button class="button button-white" type="button" hidden data-copy-all><span>${t.copyAll(count)}</span> ${copyIcon}</button>
          <a class="button button-outline" href="${fileUrl}" download="${post.file}">${t.download} <svg class="icon-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4v12m-6-6 6 6 6-6M5 20h14"/></svg></a>
        </div>
        <p class="share-line"><span>${t.shareNote}</span> <button class="share-btn" type="button" hidden data-share data-share-title="${esc(p.title)}"><span>${t.share}</span> ${arrow}</button></p>
      </div>
      <figure class="demo" aria-label="${esc(t.keys(demoLine.value.length, demoLine.name.length))}">
        <div class="demo-bar mono"><span class="demo-dots" aria-hidden="true"><i></i><i></i><i></i></span><span>zsh</span></div>
        <div class="demo-body mono">
          <span class="demo-comment"># ${t.before}</span>
          <span class="demo-line demo-old"><span class="p">$</span>${esc(demoLine.value)}</span>
          <span class="demo-comment"># ${t.after}</span>
          <span class="demo-line demo-new"><span class="p">$</span>${esc(demoLine.name)}<span class="demo-caret" aria-hidden="true"></span></span>
        </div>
        <figcaption class="mono">${t.keys(demoLine.value.length, demoLine.name.length).toUpperCase()}</figcaption>
      </figure>
    </section>

    <section class="install section-wrap" aria-labelledby="install-title">
      <p class="eyebrow section-label">${t.installEyebrow}</p>
      <h2 id="install-title">${t.installTitle[0]} <span class="muted">${t.installTitle[1]}</span></h2>
      <ol class="steps">${steps}
      </ol>
      <div class="one-liner"><div><h3>${t.oneLinerTitle}</h3><p>${t.oneLinerText} <a href="${fileUrl}">${t.readFile}</a>.</p></div>${snippet(oneLiner, lang)}</div>
    </section>

    <section class="aliases section-wrap" id="list" aria-labelledby="list-title">
      <div class="list-head"><div><p class="eyebrow section-label">${t.listEyebrow}</p><h2 id="list-title">${esc(p.title)}</h2></div>${copyButton(t.copyAll(count), t.copyAll(count), 'data-copy-all')}</div>
      <nav class="jump mono" aria-label="${t.jump}">${post.groups.map(g => `<a href="#${g.id}">${esc(g.title[lang])}</a>`).join('')}</nav>${groups}
    </section>

    <section class="closing section-wrap post-closing">
      <p class="eyebrow">${t.closingEyebrow}</p>
      <h2>${t.closingTitle[0]}<br><span>${t.closingTitle[1]}</span></h2>
      <p class="motto-caption">${t.closingText(`<strong>${t.handle}</strong>`)}</p>
      <a class="button button-outline" href="/blogs/${lang}/">${t.allPosts} ${arrow}</a>
    </section>
  </main>
  ${footer(lang)}
  <p class="sr-only" id="copy-status" role="status" aria-live="polite"></p>
</body>
</html>
`;
}

function indexPage(posts, lang) {
  const t = ui[lang];
  const path = `/blogs/${lang}/`;
  const altPath = Object.fromEntries(LANGS.map(l => [l, `/blogs/${l}/`]));
  const other = lang === 'en' ? 'pt' : 'en';
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Blog', name: `Tony Schaffert: ${t.blogTitle}`, url: `${SITE}${path}`,
    inLanguage: HTML_LANG[lang], author: { '@type': 'Person', name: 'Tony Schaffert', url: `${SITE}/` },
  };
  const cards = posts.map((post, i) => {
    const p = post.text[lang];
    return `
        <li><a class="post-card" href="/blogs/${lang}/${post.slug}/"><span class="post-card-meta mono">${pad(i + 1)} / <time datetime="${post.date}">${formatDate(post.date, lang)}</time> · ${p.tags.join(' · ')}</span><span class="post-card-title" style="view-transition-name:post-${post.slug};view-transition-class:post-title">${esc(p.title)}</span><span class="post-card-text">${esc(p.card)}</span><span class="post-card-cta">${t.read} ${arrow}</span></a></li>`;
  }).join('');
  return `${head({ lang, title: t.blogTitle, description: t.blogDescription, path, altPath, type: 'website', jsonLd })}
<body>
  ${header(lang, altPath[other])}
  <main id="main" class="post">
    <section class="blog-index section-wrap" aria-labelledby="blog-title">
      <p class="eyebrow section-label">${t.blogTitle.toUpperCase()}</p>
      <h1 id="blog-title">${t.blogHeadline[0]}<br><span class="muted">${t.blogHeadline[1]}</span></h1>
      <p class="post-lead">${t.blogIntro}</p>
      <ul class="post-cards">${cards}
      </ul>
    </section>
  </main>
  ${footer(lang)}
</body>
</html>
`;
}

function write(relative, content) {
  const target = join(root, 'dist', relative);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
  console.log(`wrote dist/${relative}`);
}

const postFiles = readdirSync(join(root, 'blog')).filter(f => f.endsWith('.mjs')).sort();
const posts = [];
for (const file of postFiles) posts.push((await import(pathToFileURL(join(root, 'blog', file)))).default);
posts.sort((a, b) => b.date.localeCompare(a.date));

const urls = ['/', '/2027/', '/blue/', '/effects/', ...effects.map(fx => `/effects/${fx.slug}/`)];   // /lucifer/ is unlisted on purpose
for (const lang of LANGS) {
  write(`blogs/${lang}/index.html`, indexPage(posts, lang));
  urls.push(`/blogs/${lang}/`);
  for (const post of posts) {
    write(`blogs/${lang}/${post.slug}/index.html`, postPage(post, lang));
    write(`blogs/${lang}/${post.slug}/${post.file}`, aliasFile(post, lang));
    urls.push(`/blogs/${lang}/${post.slug}/`);
  }
}
// /blogs and /blog pick a language in the browser; without JavaScript they fall back to English.
const chooser = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, follow">
  <title>Blog | Tony Schaffert</title>
  <link rel="canonical" href="${SITE}/blogs/en/">
  ${iconTags}
  <script>location.replace((navigator.language || '').toLowerCase().startsWith('pt') ? '/blogs/pt/' : '/blogs/en/');</script>
  <noscript><meta http-equiv="refresh" content="0; url=/blogs/en/"></noscript>
  <style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:16px;background:#0b0b0e;color:#f3f2f4;font:18px/1.6 Arial,sans-serif;text-align:center}a{color:#c5a7ff}</style>
</head>
<body><a href="/blogs/en/">Blog in English</a><a href="/blogs/pt/" lang="pt-BR" hreflang="pt-BR">Blog em português</a></body>
</html>
`;
write('blogs/index.html', chooser);
write('blog/index.html', chooser);
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('')}</urlset>
`);
