import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { Place } from '../src/data/places';
import manifest from '../data/natural-earth.json';
import placeIds from '../data/place-ids.json';
import { coordinate, normalizeGeometry, primaryBounds, validateLines } from './geometry';

type Source = keyof typeof manifest.sources;

async function readSource(source: Source): Promise<Feature[]> {
  const { url, sha256 } = manifest.sources[source];
  const sourceDirectory = process.argv[2];
  let content;
  if (sourceDirectory) {
    content = await readFile(join(sourceDirectory, `${source}.json`));
  } else {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Cannot fetch ${source}: ${response.status}`);
    content = Buffer.from(await response.arrayBuffer());
  }
  if (createHash('sha256').update(content).digest('hex') !== sha256) {
    throw new Error(`Checksum mismatch for ${source}`);
  }
  const data = JSON.parse(content.toString()) as FeatureCollection;
  if (data.type !== 'FeatureCollection') throw new Error(`Invalid collection: ${source}`);
  return data.features;
}

function record(id: number, geometry: Geometry, properties: Feature['properties']): Feature {
  if (geometry.type === 'LineString' || geometry.type === 'MultiLineString') validateLines(geometry);
  return { type: 'Feature', id, properties, geometry };
}

function collection(features: Feature[]): FeatureCollection {
  if (new Set(features.map(({ id }) => id)).size !== features.length) {
    throw new Error('Duplicate rendered feature ID');
  }
  return { type: 'FeatureCollection', features };
}

const [countrySource, tinySource, borders, disputed, lakes] = await Promise.all([
  readSource('admin_0_countries'), readSource('admin_0_tiny_countries'),
  readSource('admin_0_boundary_lines_land'), readSource('admin_0_boundary_lines_disputed_areas'),
  readSource('lakes'),
]);

const ids: Record<string, string> = placeIds;
const places = new Map<string, Place>();
const countries: Feature[] = [];
const labels: Feature[] = [];
const countryBySourceCode = new Map<string, string>();

for (const { properties: p, geometry: raw } of countrySource) {
  if (!p) throw new Error('Missing country metadata');
  const id = ids[String(p.NE_ID)];
  if (!id || places.has(id)) throw new Error(`Missing or duplicate Atlas ID for ${p.ADMIN}`);
  const geometry = normalizeGeometry(raw);
  if (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon') {
    throw new Error(`Expected polygon for ${p.ADMIN}`);
  }
  const center = coordinate([p.LABEL_X, p.LABEL_Y]);
  const name = id === 'usa' ? 'United States' : id === 'vat' ? 'Vatican City' : p.ADMIN;
  const label = id === 'usa' || id === 'vat' ? name : p.NAME;
  places.set(id, {
    id, name, label, center, continent: p.CONTINENT,
    aliases: [...new Set<string>([p.NAME_LONG, p.FORMAL_EN, p.ISO_A2, p.ISO_A3])]
      .filter((alias) => alias && alias !== '-99' && alias !== name && alias !== label),
    bounds: primaryBounds(geometry, center, id === 'fji'),
  });
  countryBySourceCode.set(p.ADM0_A3, id);
  countries.push(record(p.NE_ID, geometry, { place: id }));
  labels.push(record(p.NE_ID, { type: 'Point', coordinates: center },
    { place: id, name: label, rank: p.LABELRANK, kind: 'label' }));
}

for (const { properties: p, geometry: raw } of tinySource) {
  if (!p) throw new Error('Missing tiny place metadata');
  const geometry = normalizeGeometry(raw);
  if (geometry.type !== 'Point') throw new Error('Expected tiny place point');
  const placeId = countryBySourceCode.get(p.ADM0_A3) ?? ids[String(p.NE_ID)];
  if (!placeId) throw new Error(`Missing Atlas ID for ${p.NAME}`);
  if (!places.has(placeId)) {
    const center = coordinate(geometry.coordinates);
    const [x, y] = center;
    places.set(placeId, {
      id: placeId, name: p.NAME, label: p.NAME, continent: 'Europe',
      aliases: [], center, bounds: [x - 0.15, y - 0.15, x + 0.15, y + 0.15],
    });
  }
  labels.push(record(p.NE_ID + 2 ** 32, geometry, { place: placeId, name: p.NAME, rank: 8, kind: 'tiny' }));
}

if (places.size !== Object.keys(ids).length) throw new Error('Unused or duplicate Atlas ID mapping');

const context = [
  ...borders.map((feature) => ({
    feature, kind: feature.properties?.FEATURECLA === 'International boundary (verify)' ? 'border' : 'disputed',
  })),
  ...disputed.map((feature) => ({ feature, kind: 'disputed' })),
  ...lakes.filter((feature) => feature.properties?.min_zoom <= 1)
    .map((feature) => ({ feature, kind: 'lake' })),
].map(({ feature, kind }, index) => record(index + 1, normalizeGeometry(feature.geometry), { kind }));

const catalogue = [...places.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'));
const output = 'public/atlas/v1';
await mkdir(output, { recursive: true });
await Promise.all(Object.entries({
  'catalog.json': catalogue,
  'countries.geojson': collection(countries),
  'labels.geojson': collection(labels),
  'context.geojson': collection(context),
}).map(([filename, data]) => writeFile(join(output, filename), JSON.stringify(data) + '\n')));
