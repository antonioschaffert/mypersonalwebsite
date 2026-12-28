#!/usr/bin/env node
// Writes dist/favicon.ico (16, 32 and 48 px) and dist/apple-touch-icon.png (180 px) from dist/favicon.svg,
// for the browsers and phones that cannot use the SVG. Needs a Mac with Google Chrome; no packages.
// Run after scripts/build-logo.mjs: node scripts/build-icons.mjs
// If the logo changes, also raise ICON_VERSION in logo/icons.mjs, or browsers keep showing the old icon.

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist'), tmp = mkdtempSync(join(tmpdir(), 'ts-icons-'));
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const svg = readFileSync(join(dist, 'favicon.svg'), 'utf8');

// Drawn large in Chrome, then scaled down
function draw(name, side, fill, color) {
  const page = join(tmp, name + '.html'), png = join(tmp, name + '.png');
  writeFileSync(page, `<style>body{margin:0;width:${side}px;height:${side}px;display:grid;place-items:center;overflow:hidden;background:${color}}svg{width:${fill * 100}%;height:${fill * 100}%}</style>${svg}`);
  execFileSync(chrome, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1', '--default-background-color=00000000', `--user-data-dir=${join(tmp, 'profile')}`, `--window-size=${side},${side}`, `--screenshot=${png}`, 'file://' + page], { stdio: 'ignore', timeout: 30000 });
  return png;
}
const scale = (png, side, out) => { execFileSync('sips', ['-z', side, side, png, '--out', out].map(String), { stdio: 'ignore' }); return readFileSync(out); };

try {
  const big = draw('clear', 960, 1, 'transparent');
  const sizes = [16, 32, 48], pngs = sizes.map(s => scale(big, s, join(tmp, s + '.png')));
  const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
  let at = head.length;
  sizes.forEach((s, i) => { const o = 6 + 16 * i; head[o] = head[o + 1] = s; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pngs[i].length, o + 8); head.writeUInt32LE(at, o + 12); at += pngs[i].length; });
  writeFileSync(join(dist, 'favicon.ico'), Buffer.concat([head, ...pngs]));
  // iPhones round the corners themselves and show see-through parts as black, so this one has the site's own background
  scale(draw('phone', 1080, .8, '#0b0b0e'), 180, join(dist, 'apple-touch-icon.png'));
  for (const f of ['favicon.ico', 'apple-touch-icon.png']) console.log(`wrote dist/${f} (${(statSync(join(dist, f)).size / 1024).toFixed(1)} KB)`);
} finally { rmSync(tmp, { recursive: true, force: true }); }
