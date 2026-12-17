import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const mime = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.geojson': 'application/geo+json',
  '.txt': 'text/plain',
  '.webp': 'image/webp',
};
async function load(root) {
  const assets = new Map();
  for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const path = join(entry.parentPath, entry.name);
    const body = await readFile(path);
    const name = relative(root, path).split(sep).join('/');
    const url = `/atlas/${name}`.replace(/index\.html$/, '');
    assets.set(url, { mime: mime[extname(path)] ?? 'application/octet-stream', body, gzip: gzipSync(body) });
  }
  return assets;
}
const assets = await load('dist');
const previous = process.env.ATLAS_ROLLBACK_DIR && await load(process.env.ATLAS_ROLLBACK_DIR);

createServer((request, response) => {
  const build = previous && request.headers['x-atlas-build'] === 'previous' ? previous : assets;
  const asset = build.get(new URL(request.url, 'http://127.0.0.1').pathname);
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
