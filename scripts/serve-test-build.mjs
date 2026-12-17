import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.geojson': 'application/geo+json',
};
const assets = new Map();
for (const entry of await readdir('dist', { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = join(entry.parentPath, entry.name);
  const body = await readFile(path);
  const url = path === 'dist/index.html' ? '/atlas/' : `/atlas/${path.slice('dist/'.length)}`;
  assets.set(url, { mime: mime[extname(path)] ?? 'application/octet-stream', body, gzip: gzipSync(body) });
}

createServer((request, response) => {
  const asset = assets.get(new URL(request.url, 'http://127.0.0.1').pathname);
  if (!asset) {
    response.writeHead(404).end();
    return;
  }
  const gzip = request.headers['accept-encoding']?.includes('gzip');
  const bytes = gzip ? asset.gzip : asset.body;
  response.writeHead(200, {
    'Content-Type': asset.mime,
    'Content-Length': bytes.length,
    'Cache-Control': 'no-store',
    Vary: 'Accept-Encoding',
    ...(gzip ? { 'Content-Encoding': 'gzip' } : {}),
  }).end(bytes);
}).listen(4179, '127.0.0.1');
