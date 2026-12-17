import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checklistIds, checklistSize, countryRegions } from '../src/data/checklist';
import { expandCities } from '../src/data/places';
import type { CityRow, Place } from '../src/data/places';
import {
  collectionDefaults, enclosingPoints, groupVisits, projectCollection, selectWishes, summarizeTravels,
} from '../src/domain/collections';
import type { JournalRecords, Visit } from '../src/domain/journal';

const countries: Place[] = JSON.parse(readFileSync('public/atlas/v1/catalog.json', 'utf8'));
const countryMap = new Map(countries.map((place) => [place.id, place]));
const cities: CityRow[] = JSON.parse(readFileSync('public/atlas/v1/cities.json', 'utf8'));
const cityMap = expandCities(cities, countryMap);
const places = new Map([...countries, ...cityMap].map((place) => [place.id, place]));
const placeNamed = (name: string, parent: string) =>
  cityMap.find((place) => place.name === name && place.city?.parent === parent)!.id;
const lisbon = placeNamed('Lisbon', 'prt');
const porto = placeNamed('Porto', 'prt');
const now = '2026-12-16T00:00:00Z';
function visit(id: string, placeId: string, date: Visit['date'] = null): Visit {
  return { id, placeId, date, memory: '', createdAt: now, updatedAt: now };
}

test('the reviewed checklist contains 195 unique map IDs across six continents', () => {
  const ids = countryRegions.flatMap(({ ids }) => ids);
  expect(ids.length).toBe(195);
  expect(checklistSize).toBe(195);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.every((id) => countryMap.has(id))).toBe(true);
  expect(['psx', 'vat', 'sds', 'nor', 'fra'].every((id) => checklistIds.has(id))).toBe(true);
  expect(['ata', 'grl', 'cok', 'niu', 'kos', 'twn'].some((id) => checklistIds.has(id))).toBe(false);
  expect(countryRegions.find(({ name }) => name === 'Asia')?.ids).toEqual(
    expect.arrayContaining(['tur', 'cyp', 'geo', 'arm', 'aze', 'kaz', 'mdv']),
  );
  expect(countryRegions.find(({ name }) => name === 'Europe')?.ids).toContain('rus');
  expect(countryRegions.find(({ name }) => name === 'Africa')?.ids).toEqual(expect.arrayContaining(['mus', 'syc']));
});

test('Portuguese revisits count as two distinct cities and one country until the last visit is removed', () => {
  const visits = [visit('a', lisbon), visit('b', lisbon), visit('c', porto), visit('d', 'prt')];
  expect(summarizeTravels(visits, places).cities).toEqual([lisbon, porto]);
  expect([...summarizeTravels(visits, places).countries]).toEqual([['prt', [lisbon, porto, 'prt']]]);
  expect([...summarizeTravels(visits.slice(0, 3), places).countries]).toEqual([['prt', [lisbon, porto]]]);
  expect(summarizeTravels([], places).countries.size).toBe(0);
});

test('territories, Antarctic visits and unresolved imports stay separate', () => {
  const nuuk = cityMap.find((place) => place.city?.parent === 'grl')!.id;
  const summary = summarizeTravels([
    visit('a', 'grl'), visit('b', nuuk), visit('c', 'ata'), visit('d', 'retired-place'),
  ], places);
  expect(summary.countries.size).toBe(0);
  expect([...summary.other]).toEqual([['grl', ['grl', nuuk]], ['ata', ['ata']]]);
  expect(summary.unresolved).toEqual(['retired-place']);
});

test('visit dates preserve precision, group revisits by place, and keep unknown dates last', () => {
  const groups = groupVisits([
    visit('undated', lisbon), visit('year', lisbon, { precision: 'year', value: '2020' }),
    visit('day', lisbon, { precision: 'day', value: '2020-06-19' }),
    visit('later', porto, { precision: 'year', value: '2023' }),
  ]);
  expect([...groups.keys()]).toEqual(['2023', '2020', null]);
  expect(groups.get('2020')?.get(lisbon)?.map(({ id }) => id)).toEqual(['day', 'year']);
});

test('wish and map filters never promote a city wish to the parent country', () => {
  const records: JournalRecords = {
    visits: [visit('a', lisbon)], preferences: [
      { placeId: lisbon, wish: 'dream', note: 'Return by rail', savedAt: now },
      { placeId: 'jpn', wish: 'want', note: '', savedAt: now },
      { placeId: porto, wish: null, note: 'Note only', savedAt: null },
    ],
  };
  expect(selectWishes(records.preferences, places, { ...collectionDefaults, place: 'country' }).map(({ placeId }) => placeId))
    .toEqual(['jpn']);
  expect([...projectCollection(records, places, 'bucket-list', { ...collectionDefaults, wish: 'dream' })])
    .toEqual([[lisbon, { visited: true, wish: 'dream' }]]);
  expect([...projectCollection(records, places, 'travels', collectionDefaults)])
    .toEqual([[lisbon, { visited: true, wish: null }]]);
});

test('filtered map coordinates fit across the date line by the short arc', () => {
  expect(enclosingPoints([])).toBeUndefined();
  expect(enclosingPoints([[170, 20], [-178, -12], [179, -4]])).toEqual([170, -12, 182, 20]);
  expect(enclosingPoints([[-9, 39], [2, 48]])).toEqual([351, 39, 362, 48]);
});
