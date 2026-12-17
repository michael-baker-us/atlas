export type Extent = [west: number, south: number, east: number, north: number];
export type Coordinates = [longitude: number, latitude: number];

export interface Place {
  id: string;
  name: string;
  label: string;
  aliases: string[];
  continent: string;
  center: Coordinates;
  bounds: Extent;
  city?: { parent: string; region: string; rank: number };
}

// This tuple is the on-disk city catalogue. Expand it once for search and map rendering.
export type CityRow = [
  sourceId: number,
  name: string,
  parent: string,
  region: string,
  longitude: number,
  latitude: number,
  rank: number,
  aliases?: string[],
];

export const catalogueVersion = 'v1';
export const atlasAssets = `${import.meta.env.BASE_URL}atlas/${catalogueVersion}/`;
export const isCityId = (id: string | null) => id?.startsWith('city-') ?? false;

export function readPlaceId(hash: string) {
  return /^#\/place\/([a-z0-9-]+)$/.exec(hash)?.[1] ?? null;
}

export function fold(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('en');
}

export function filterPlaces(places: Place[], query: string) {
  const term = fold(query.trim());
  return places.filter((place) =>
    [place.name, place.label, ...place.aliases].some((name) => fold(name).includes(term)),
  );
}

export function expandCities(rows: CityRow[], countries: Map<string, Place>): Place[] {
  return rows.map(([sourceId, name, parent, region, longitude, latitude, rank, aliases = []]) => {
    const country = countries.get(parent);
    if (!country) throw new Error(`Missing parent for ${name}`);
    return {
      id: `city-${sourceId}`, name, label: name, aliases, continent: country.continent,
      center: [longitude, latitude],
      bounds: [longitude - 0.22, latitude - 0.14, longitude + 0.22, latitude + 0.14],
      city: { parent, region, rank },
    };
  });
}

export function describePlace(place: Place, countries: Map<string, Place>) {
  if (!place.city) return place.continent;
  const country = countries.get(place.city.parent)?.name;
  return [place.city.region, country].filter(Boolean).join(', ');
}

export function formatCoordinates([longitude, latitude]: Coordinates) {
  return `${Math.abs(latitude).toFixed(2)}° ${latitude < 0 ? 'S' : 'N'}  ·  ${Math.abs(longitude).toFixed(2)}° ${longitude < 0 ? 'W' : 'E'}`;
}
