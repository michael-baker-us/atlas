export type Extent = [west: number, south: number, east: number, north: number];

export interface Place {
  id: string;
  name: string;
  label: string;
  aliases: string[];
  continent: string;
  center: [number, number];
  bounds: Extent;
}

export const atlasAssets = `${import.meta.env.BASE_URL}atlas/v1/`;

export function readPlaceId(hash: string) {
  return /^#\/place\/([a-z0-9-]+)$/.exec(hash)?.[1] ?? null;
}

function fold(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

export function filterPlaces(places: Place[], query: string) {
  const term = fold(query.trim());
  return places.filter((place) =>
    [place.name, place.label, ...place.aliases].some((name) => fold(name).includes(term)),
  );
}
