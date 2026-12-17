import { readFileSync } from 'node:fs';
import type { FeatureCollection } from 'geojson';
import { describe, expect, test } from 'vitest';
import { filterPlaces, readPlaceId } from '../src/data/places';
import type { Place } from '../src/data/places';
import placeIds from '../data/place-ids.json';
import { normalizeGeometry, validateLines } from '../scripts/geometry';

const catalogue: Place[] = JSON.parse(readFileSync('public/atlas/v1/catalog.json', 'utf8'));

describe('reviewed Natural Earth snapshot', () => {
  test('every place has a stable unique ID and usable coordinates', () => {
    const ids = catalogue.map((place) => place.id);
    expect(ids).toHaveLength(243);
    expect(new Set(ids)).toEqual(new Set(Object.values(placeIds)));
    expect(new Set(ids).size).toBe(ids.length);
    for (const { bounds: [west, south, east, north], center } of catalogue) {
      expect(west).toBeLessThan(east);
      expect(south).toBeLessThan(north);
      expect(Math.abs(center[0])).toBeLessThanOrEqual(180);
      expect(Math.abs(center[1])).toBeLessThanOrEqual(90);
    }
    const fiji = catalogue.find(({ id }) => id === 'fji')!;
    expect(fiji.bounds[2] - fiji.bounds[0]).toBeLessThan(10);
  });

  test.each(['countries', 'labels', 'context'])('%s has valid geometry and unique feature IDs', (layer) => {
    const { features }: FeatureCollection = JSON.parse(readFileSync(`public/atlas/v1/${layer}.geojson`, 'utf8'));
    expect(features.length).toBeGreaterThan(0);
    expect(new Set(features.map(({ id }) => id)).size).toBe(features.length);
    const ids = new Set(catalogue.map(({ id }) => id));
    for (const { geometry, properties } of features) {
      expect(normalizeGeometry(geometry)).toEqual(geometry);
      if (geometry.type === 'LineString' || geometry.type === 'MultiLineString') validateLines(geometry);
      if (layer !== 'context') expect(ids.has(properties?.place)).toBe(true);
    }
  });

  test('France and Norway remain distinct despite a shared placeholder ISO code', () => {
    expect(filterPlaces(catalogue, 'France').map(({ id }) => id)).toContain('fra');
    expect(filterPlaces(catalogue, 'Norway').map(({ id }) => id)).toContain('nor');
    expect(filterPlaces(catalogue, 'Cote d\'Ivoire').map(({ id }) => id)).toContain('civ');
    expect(readPlaceId('#/place/fra')).toBe('fra');
    expect(readPlaceId('#/place/invalid/path')).toBeNull();
  });
});
