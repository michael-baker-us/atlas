import { describePlace, fold } from './places';
import type { Coordinates, Place } from './places';

export function createPlaceSearch(places: Place[], countries: Map<string, Place>) {
  const index = places.map((place) => ({
    place, name: fold(place.name), aliases: [place.label, ...place.aliases].map(fold),
    qualified: fold(`${place.name} ${describePlace(place, countries)}`),
  }));

  return (rawQuery: string, limit = 8) => {
    const query = fold(rawQuery.trim().replace(/[,\s]+/g, ' '));
    if (!query) return [];
    const terms = query.split(' ');
    const matches = index.flatMap(({ place, name, aliases, qualified }) => {
      if (name === query) return [{ place, score: 0 }];
      if (aliases.includes(query)) return [{ place, score: 1 }];
      if (name.startsWith(query) || aliases.some((alias) => alias.startsWith(query))) {
        return [{ place, score: 2 }];
      }
      return terms.every((term) => qualified.includes(term)) ? [{ place, score: 3 }] : [];
    });
    return matches.sort((a, b) =>
      a.score - b.score || (a.place.city?.rank ?? -1) - (b.place.city?.rank ?? -1) ||
      a.place.name.localeCompare(b.place.name, 'en'),
    ).slice(0, limit).map(({ place }) => place);
  };
}

export function distanceKm([lonA, latA]: Coordinates, [lonB, latB]: Coordinates) {
  const radians = Math.PI / 180;
  const haversine = Math.sin((latB - latA) * radians / 2) ** 2 +
    Math.cos(latA * radians) * Math.cos(latB * radians) * Math.sin((lonB - lonA) * radians / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

export function nearbyPlaces(origin: Place, candidates: Place[], limit = 3) {
  return candidates.filter((place) =>
    place.id !== origin.id && place.id !== origin.city?.parent,
  ).map((place) => ({ place, distance: distanceKm(origin.center, place.center) }))
    .sort((a, b) => a.distance - b.distance).slice(0, limit);
}
