import { checklistIds } from '../data/checklist';
import type { Coordinates, Extent, Place } from '../data/places';
import type { JournalRecords, Preference, TravelMark, Visit, Wish } from './journal';

export type CollectionView = 'travels' | 'bucket-list';
export type PlaceFilter = 'all' | 'city' | 'country' | 'other';
export interface CollectionFilters {
  place: PlaceFilter;
  date: 'all' | 'dated' | 'undated';
  wish: 'all' | Wish;
}
export const collectionDefaults: CollectionFilters = { place: 'all', date: 'all', wish: 'all' };

export function placeKind(placeId: string, place?: Place): Exclude<PlaceFilter, 'all'> {
  if (checklistIds.has(placeId)) return 'country';
  return place?.city || placeId.startsWith('city-') ? 'city' : 'other';
}

export function summarizeTravels(visits: Visit[], places: Map<string, Place>) {
  const visited = new Set(visits.map(({ placeId }) => placeId));
  const countries = new Map<string, string[]>();
  const other = new Map<string, string[]>();
  const cities: string[] = [];
  const unresolved: string[] = [];
  for (const id of visited) {
    const place = places.get(id);
    if (place?.city) cities.push(id);
    const destination = place?.city?.parent ?? (place || checklistIds.has(id) ? id : undefined);
    if (!destination) {
      unresolved.push(id);
      continue;
    }
    const coverage = checklistIds.has(destination) ? countries : other;
    const ids = coverage.get(destination) ?? [];
    ids.push(id);
    coverage.set(destination, ids);
  }
  return { countries, other, cities, unresolved };
}

export function selectVisits(visits: Visit[], places: Map<string, Place>, filter: CollectionFilters) {
  return visits.filter(({ date, placeId }) =>
    (filter.date === 'all' || (filter.date === 'dated' ? Boolean(date) : !date)) &&
    (filter.place === 'all' || placeKind(placeId, places.get(placeId)) === filter.place),
  );
}

export function selectWishes(preferences: Preference[], places: Map<string, Place>, filter: CollectionFilters) {
  return preferences.filter((entry): entry is Preference & { wish: Wish } => Boolean(entry.wish) &&
    (filter.wish === 'all' || entry.wish === filter.wish) &&
    (filter.place === 'all' || placeKind(entry.placeId, places.get(entry.placeId)) === filter.place),
  ).sort((a, b) => (b.savedAt ?? '').localeCompare(a.savedAt ?? ''));
}

export function groupVisits(visits: Visit[]) {
  const years = new Map<string | null, Map<string, Visit[]>>();
  for (const entry of [...visits].sort((a, b) =>
    (b.date?.value ?? '').localeCompare(a.date?.value ?? '') || b.createdAt.localeCompare(a.createdAt))) {
    const year = entry.date?.value.slice(0, 4) ?? null;
    const places = years.get(year) ?? new Map<string, Visit[]>();
    const group = places.get(entry.placeId) ?? [];
    group.push(entry);
    places.set(entry.placeId, group);
    years.set(year, places);
  }
  return years;
}

export function projectCollection(records: JournalRecords, places: Map<string, Place>, view: CollectionView, filters: CollectionFilters) {
  const marks = new Map<string, TravelMark>();
  if (view === 'travels') {
    for (const { placeId } of selectVisits(records.visits, places, filters)) {
      marks.set(placeId, { visited: true, wish: null });
    }
  } else {
    const visited = new Set(records.visits.map(({ placeId }) => placeId));
    for (const { placeId, wish } of selectWishes(records.preferences, places, filters)) {
      marks.set(placeId, { visited: visited.has(placeId), wish });
    }
  }
  return marks;
}

// Fit map markers across the shorter arc when they straddle the antimeridian.
export function enclosingPoints(points: Coordinates[]): Extent | undefined {
  if (!points.length) return;
  const longitudes = points.map(([longitude]) => (longitude + 360) % 360).sort((a, b) => a - b);
  let breakAfter = longitudes.length - 1;
  let largestGap = longitudes[0] + 360 - longitudes[breakAfter];
  for (let i = 0; i < longitudes.length - 1; i++) {
    const gap = longitudes[i + 1] - longitudes[i];
    if (gap > largestGap) {
      largestGap = gap;
      breakAfter = i;
    }
  }
  const wrap = breakAfter === longitudes.length - 1 ? 0 : 360;
  const west = longitudes[(breakAfter + 1) % longitudes.length];
  const east = longitudes[breakAfter] + wrap;
  return [west, Math.min(...points.map(([, lat]) => lat)), east, Math.max(...points.map(([, lat]) => lat))];
}

export interface CollectionState {
  filters: CollectionFilters;
  summary: 'countries' | 'cities' | 'other' | null;
  region: string;
  checklist: boolean;
  mapScope: boolean;
  compact: boolean;
}
export const defaultCollection: CollectionState = {
  filters: collectionDefaults, summary: null, region: '', checklist: false, mapScope: false, compact: false,
};
