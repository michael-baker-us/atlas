import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import photographs from '../data/photographs.json';
import profiles from '../data/profiles.json';
import { readTrail, resolveTrail, trailForPlace, trailHash, trails } from '../src/data/trails';
import type { CityRow } from '../src/data/places';

test('three distinct trails have source-backed profiles for real catalogue places', () => {
  const cities: CityRow[] = JSON.parse(readFileSync('public/atlas/v1/cities.json', 'utf8'));
  const byId = new Map(cities.map(([id, name]) => [`city-${id}`, name]));
  const facts = new Map(Object.entries(profiles));
  expect(trails).toHaveLength(3);
  expect(new Set(trails.map(({ id }) => id)).size).toBe(3);
  expect(new Set(trails.map(({ region }) => region)).size).toBe(3);
  for (const trail of trails) {
    expect(trail.stops.length).toBeGreaterThanOrEqual(3);
    expect(trail.stops.length).toBeLessThanOrEqual(5);
    expect(new Set(trail.stops.map(({ placeId }) => placeId)).size).toBe(trail.stops.length);
    trail.stops.forEach(({ placeId, name }, index) => {
      expect(byId.get(placeId)).toBe(name);
      expect(trailForPlace(placeId)).toEqual({ trailId: trail.id, step: index });
      expect(facts.get(placeId)?.fact).toBeTruthy();
      const source = new URL(facts.get(placeId)!.source.url);
      expect(['whc.unesco.org', 'visitmadeira.com', 'www.visitazores.com', 'www.japan.travel']).toContain(source.hostname);
    });
  }
});

test('photo variants match the reviewed checksums, dimensions and license manifests', () => {
  const byId = new Map(Object.entries(photographs));
  expect(byId.size).toBe(9);
  for (const { photo } of Object.values(profiles)) expect(byId.has(photo)).toBe(true);
  for (const [id, photo] of byId) {
    expect(photo.author).toBeTruthy();
    expect(photo.alt).toBeTruthy();
    expect(photo.modifications).toContain('Resized');
    expect(photo.sourceRevision).toContain(`oldid=${photo.revision}`);
    expect(photo.licenseUrl).toMatch(/^https:\/\/creativecommons\.org\/licenses\/by/);
    for (const [width, variant] of Object.entries(photo.variants)) {
      const bytes = readFileSync(`public/atlas/v1/photos/${id}-${width}.webp`);
      expect(bytes.subarray(0, 4).toString()).toBe('RIFF');
      expect(bytes.subarray(8, 12).toString()).toBe('WEBP');
      expect(bytes.length).toBe(variant.bytes);
      expect(bytes.length).toBeLessThan(250_000);
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(variant.sha256);
    }
  }
});

test('trail routes use stable one-based positions and ignore invalid entries', () => {
  for (const trail of trails) trail.stops.forEach((stop, step) => {
    const position = { trailId: trail.id, step };
    expect(readTrail(trailHash(position))).toEqual(position);
    expect(resolveTrail(position)?.stop).toEqual(stop);
  });
  expect(readTrail('#/trail/atlantic/0')).toBeUndefined();
  expect(readTrail('#/trail/atlantic/4')).toBeUndefined();
  expect(readTrail('#/trail/unknown/1')).toBeUndefined();
});
