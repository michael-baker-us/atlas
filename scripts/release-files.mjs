import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const dependencyLicenses = {
  '@mapbox/point-geometry': 'LICENSE',
  '@mapbox/tiny-sdf': 'LICENSE.txt',
  '@mapbox/unitbezier': 'LICENSE',
  '@mapbox/vector-tile': 'LICENSE.txt',
  '@maplibre/geojson-vt': 'LICENSE',
  '@maplibre/maplibre-gl-style-spec': 'LICENSE.txt',
  '@maplibre/mlt': 'LICENSE.txt',
  '@maplibre/vt-pbf': 'LICENSE',
  'bidi-js': 'LICENSE.txt',
  earcut: 'LICENSE',
  'gl-matrix': 'LICENSE.md',
  kdbush: 'LICENSE',
  'lucide-react': 'LICENSE',
  pbf: 'LICENSE',
  potpack: 'LICENSE',
  react: 'LICENSE',
  'react-dom': 'LICENSE',
  scheduler: 'LICENSE',
  tinyqueue: 'LICENSE',
  zustand: 'LICENSE',
};
const notices = 'licenses/bundled-dependencies.txt';
const mode = process.argv[2];
if (mode !== 'notices' && mode !== 'check') throw new Error('Choose notices or check.');

if (mode === 'notices') {
  const licenses = await Promise.all(Object.entries(dependencyLicenses).map(async ([name, file]) => {
    const { version } = JSON.parse(await readFile(join('node_modules', name, 'package.json'), 'utf8'));
    const license = await readFile(join('node_modules', name, file), 'utf8');
    return `${name} ${version}\n\n${license.trim()}`;
  }));
  await writeFile(join('dist', notices), licenses.join(`\n\n${'-'.repeat(72)}\n\n`) + '\n');
} else {
  const root = process.argv[3] ?? 'dist';
  const photos = JSON.parse(await readFile('data/photographs.json', 'utf8'));
  const photoHashes = new Map(Object.entries(photos).flatMap(([key, photo]) => Object.entries(photo.variants)
    .map(([width, variant]) => [`atlas/v1/photos/${key}-${width}.webp`, variant.sha256])));
  const copied = new Set([
    'atlas/v1/catalog.json', 'atlas/v1/cities.json', 'atlas/v1/context.geojson',
    'atlas/v1/countries.geojson', 'atlas/v1/labels.geojson', ...photoHashes.keys(),
    'licenses/index.html', 'licenses/maplibre-gl.txt', 'licenses/dexie.txt', 'licenses/dexie-notice.txt',
    'licenses/zod.txt', 'licenses/murmurhash-js.txt',
  ]);
  const required = new Set(['index.html', notices, ...copied]);
  const files = new Map();
  let bytes = 0;
  for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
    if (entry.isDirectory()) continue;
    const path = join(entry.parentPath, entry.name);
    const name = relative(root, path).split(sep).join('/');
    if (!entry.isFile() || (!required.has(name) && !/^assets\/[\w-]+-[\w-]{8}\.(js|css)$/.test(name))) {
      throw new Error(`Unexpected artifact file: ${name}`);
    }
    const body = await readFile(path);
    if (!body.length) throw new Error(`Empty artifact file: ${name}`);
    if (copied.has(name) && !body.equals(await readFile(join('public', name)))) {
      throw new Error(`Artifact differs from the reviewed public file: ${name}`);
    }
    if (photoHashes.has(name) && createHash('sha256').update(body).digest('hex') !== photoHashes.get(name)) {
      throw new Error(`Photograph checksum mismatch: ${name}`);
    }
    files.set(name, body);
    bytes += body.length;
  }

  for (const name of required) if (!files.has(name)) throw new Error(`Missing artifact file: ${name}`);
  const entrypoints = [...files.get('index.html').toString('utf8').matchAll(/(?:src|href)="([^"]+)"/g)];
  if (!entrypoints.some(([, url]) => url.endsWith('.js')) || entrypoints.some(([, url]) =>
    !url.startsWith('/atlas/assets/') || !files.has(url.slice('/atlas/'.length)))) {
    throw new Error('The HTML entrypoints must reference built assets under /atlas/.');
  }
  if (bytes > 100_000_000) console.warn('This artifact exceeds the 100 MB project warning threshold.');
  console.log(`Verified ${files.size} static files (${bytes.toLocaleString('en-US')} bytes).`);
}
