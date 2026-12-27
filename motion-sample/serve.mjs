// THROWAWAY motion sample. Serves ../dist untouched and layers the sample files on top.
//   node motion-sample/serve.mjs   ->  http://localhost:4180
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '../dist');
const port = Number(process.env.PORT || 4180);
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };
const inject = '<link rel="stylesheet" href="/__sample/sample.css"><script src="/__sample/head.js"></script><script src="/__sample/sample.js" defer></script>\n</head>';

http.createServer(async (req, res) => {
  try {
    let url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const root = url.startsWith('/__sample/') ? here : dist;
    if (root === here) url = url.slice('/__sample'.length);
    let file = path.join(root, url);
    if (file !== root && !file.startsWith(root + path.sep)) throw new Error('outside root');
    if ((await stat(file)).isDirectory()) {
      if (!url.endsWith('/')) { res.writeHead(302, { location: url + '/' }); return res.end(); }
      file = path.join(file, 'index.html');
    }
    let body = await readFile(file);
    const ext = path.extname(file);
    if (ext === '.html') body = body.toString().replace('</head>', () => inject);
    res.writeHead(200, { 'content-type': types[ext] || 'application/octet-stream', 'cache-control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Motion sample: http://localhost:${port}`));
