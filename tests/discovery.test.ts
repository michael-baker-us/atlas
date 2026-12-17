import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { createPlaceSearch, distanceKm, nearbyPlaces } from '../src/data/discovery';
import { expandCities } from '../src/data/places';
import type { CityRow, Place } from '../src/data/places';

const countries: Place[] = JSON.parse(readFileSync('public/atlas/v1/catalog.json', 'utf8'));
const rows: CityRow[] = JSON.parse(readFileSync('public/atlas/v1/cities.json', 'utf8'));
const parents = new Map(countries.map((place) => [place.id, place]));
const cities = expandCities(rows, parents);
const search = createPlaceSearch([...countries, ...cities], parents);

test('the selected city catalogue has unique stable IDs, geographic parents and valid coordinates', () => {
  expect(cities).toHaveLength(5483);
  expect(new Set(cities.map(({ id }) => id)).size).toBe(cities.length);
  for (const { center: [longitude, latitude], city } of cities) {
    expect(Math.abs(longitude)).toBeLessThanOrEqual(180);
    expect(Math.abs(latitude)).toBeLessThanOrEqual(90);
    expect(parents.has(city!.parent)).toBe(true);
  }
  expect(search('Porto')[0]?.city?.parent).toBe('prt');
});

test('search ranks exact matches and supports accents, aliases and qualified city names', () => {
  expect(search('Sao Paulo')[0]?.name).toBe('São Paulo');
  expect(search('Lisboa')[0]?.name).toBe('Lisbon');
  expect(search('Santiago').filter(({ name }) => name === 'Santiago').map((place) => place.city?.parent))
    .toEqual(expect.arrayContaining(['chl', 'dom']));
  expect(search('Santiago Dominican Republic')[0]?.city?.parent).toBe('dom');
  expect(search('France')[0]?.id).toBe('fra');
});

test('nearby distances take the short path across the date line', () => {
  expect(distanceKm([179, 0], [-179, 0])).toBeCloseTo(222.39, 1);
  const lisbon = search('Lisbon')[0];
  const results = nearbyPlaces(lisbon, [...cities, ...countries]);
  expect(results).toHaveLength(3);
  expect(results.every(({ place }) => place.id !== lisbon.id && place.id !== 'prt')).toBe(true);
  expect(results.map(({ distance }) => distance)).toEqual(results.map(({ distance }) => distance).sort((a, b) => a - b));
});
