#!/usr/bin/env node
// Writes every form of the TS ribbon logo from logo/shape.json and logo/colors.mjs. No dependencies.
// Run: node scripts/build-logo.mjs

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import colors from '../logo/colors.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { box, pieces, outline } = JSON.parse(readFileSync(join(root, 'logo/shape.json'), 'utf8'));
const write = (path, text) => { writeFileSync(join(root, 'dist', path), text); console.log(`wrote dist/${path} (${(text.length / 1024).toFixed(1)} KB)`); };

// One list of values per color set, in the same order everywhere: every gradient color, then the five shadows.
const PARTS = ['stem', 'bar', 'fold', 'curve', 'tail'];
const flat = set => [...pieces.flatMap(p => set[p.name].split(' ')), ...pieces.map(p => set.shade[PARTS.indexOf(p.name)])];
const counts = pieces.map(p => colors.blue[p.name].split(' ').length), stops = counts.reduce((a, b) => a + b);
for (const [name, set] of Object.entries(colors)) if (flat(set).length !== stops + pieces.length || flat(set).some(c => !/^#[0-9a-f]{6}$/.test(c))) throw Error(`color set "${name}" does not have the right number of colors`);

// The light that runs along the ribbon is one soft band per piece, lying at the angle the ribbon is cut (42 degrees).
// Each piece shows only its own share, and the band turns around at every fold, so the light seems to follow the ribbon.
const FROM = Math.min(...pieces.map(p => p.light_path[0][0])), TO = Math.max(...pieces.map(p => p.light_path.at(-1)[0]));
const steps = pieces.map(p => p.light_path.map(([at, y]) => [+((at - FROM) / (TO - FROM)).toFixed(3), y]));

// value(i) says how color i is written: a fixed color, a variable, or a class.
function drawing(value, run = false) {
  let i = 0;
  const defs = pieces.map((p, k) => `<linearGradient id="r${k}" gradientUnits="userSpaceOnUse" x1="${p.grad[0]}" y1="${p.grad[1]}" x2="${p.grad[2]}" y2="${p.grad[3]}">${Array.from({ length: counts[k] }, (_, j) => `<stop offset="${+(j / (counts[k] - 1)).toFixed(3)}" ${value(i++, 'stop-color')}/>`).join('')}</linearGradient>`).join('');
  const body = pieces.map((p, k) => `<path d="${p.base}" fill="url(#r${k})"/><path d="${p.shade}" ${value(stops + k, 'fill')} fill-opacity=".22"/><path d="${p.light}" fill="#fff" fill-opacity=".2"/><path d="${p.edge}" fill="#fff" fill-opacity=".5"/>${run ? `<g clip-path="url(#k${k})"><g transform="rotate(-42)"><rect class="run run${k}" x="-400" y="-34" width="800" height="68" fill="url(#beam)"/></g></g>` : ''}`).join('');
  const beam = `<linearGradient id="beam" x2="0" y2="1">${[[0, 0], [.2, .12], [.5, .82], [.8, .12], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="#fff" stop-opacity="${a}"/>`).join('')}</linearGradient>`;
  const clips = run ? pieces.map((p, k) => `<clipPath id="k${k}"><path d="${p.base}"/></clipPath>`).join('') : '';
  return `<defs>${defs}${clips}${run ? beam : ''}</defs>${body}`;
}
const view = (pad = 0, square = false) => { let [x, y, w, h] = box.map((v, i) => v + (i < 2 ? -pad : 2 * pad)); if (square) { const m = Math.max(w, h); x -= (m - w) / 2; y -= (m - h) / 2; w = h = m; } return [x, y, w, h].map(v => +v.toFixed(1)).join(' '); };
const open = (v, more = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v}" role="img" aria-label="TS"${more}>`;
const fixed = set => (i, prop) => `${prop}="${flat(set)[i]}"`;

// 1. Still pictures
write('assets/ts-logo.svg', open(view()) + drawing(fixed(colors.blue)) + '</svg>\n');
write('favicon.svg', open(view(2, true)) + drawing(fixed(colors.blue)) + '</svg>\n');

// 2. One file that lights up and changes color by itself, anywhere a picture works
const show = ['blue', 'pink', 'lime', 'ultraviolet', 'sunset', 'vividmotion'], each = 2.4, total = +(show.length * each).toFixed(2);
const frames = (name, prop, list) => `@keyframes ${name}{${list.map((c, k) => { const a = 100 * k / list.length, z = a + 100 / list.length * .62; return `${k ? '' : '0%,100%{' + prop(c) + '}'}${+a.toFixed(2) && k ? +a.toFixed(2) + '%,' : ''}${+z.toFixed(2)}%{${prop(c)}}`; }).join('')}}`;
const sets = show.map(n => flat(colors[n]));
const css = sets[0].map((_, i) => frames('c' + i, c => `${i < stops ? 'stop-color' : 'fill'}:${c}`, sets.map(s => s[i])) + `.c${i}{animation:c${i} ${total}s linear infinite}`).join('')
  + frames('glow', c => `filter:drop-shadow(0 0 3px ${c}cc) drop-shadow(0 0 13px ${c}99)`, show.map(n => colors[n].glow)) + `.lit{animation:glow ${total}s linear infinite}`
  + '.run{transform:translateY(-999px)}' + steps.map((list, k) => `@keyframes run${k}{0%{transform:translateY(${list[0][1]}px)}${list.map(([at, y]) => `${+(at * 46).toFixed(1)}%{transform:translateY(${y}px)}`).join('')}100%{transform:translateY(${list.at(-1)[1]}px)}}.run${k}{animation:run${k} ${each}s linear infinite}`).join('')
  + '@media(prefers-reduced-motion:reduce){*{animation:none!important}}';
write('assets/ts-logo-live.svg', open(view(30)) + `<style>${css}</style><g class="lit">` + drawing((i, prop) => `class="c${i}" ${prop}="${flat(colors.blue)[i]}"`, true) + '</g></svg>\n');

// 3. <ts-logo>, for web pages
const template = readFileSync(join(root, 'logo/ts-logo.js'), 'utf8');
const swap = { __VIEW__: view(), __OUTLINE__: outline, __STEPS__: JSON.stringify(steps), __DRAWING__: drawing((i, prop) => `style="${prop}:var(--${i})"`, true), __COLORS__: JSON.stringify(Object.fromEntries(Object.entries(colors).map(([n, s]) => [n, [s.glow, ...flat(s)].join(' ')]))) };
write('ts-logo.js', template.replace(/__(VIEW|OUTLINE|DRAWING|COLORS|STEPS)__/g, m => swap[m]));
