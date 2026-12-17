import trailData from '../../data/trails.json';

export interface Trail {
  id: string;
  title: string;
  region: string;
  description: string;
  stops: { placeId: string; name: string }[];
}

export interface TrailPosition {
  trailId: string;
  step: number;
}

export const trails: Trail[] = trailData;
const byTrailId = new Map(trails.map((trail) => [trail.id, trail]));
const byPlace = new Map<string, TrailPosition>();
for (const trail of trails) {
  trail.stops.forEach((stop, step) => {
    if (!byPlace.has(stop.placeId)) byPlace.set(stop.placeId, { trailId: trail.id, step });
  });
}

export const trailForPlace = (placeId: string) => byPlace.get(placeId);

export function resolveTrail(position: TrailPosition | undefined) {
  if (!position || !Number.isInteger(position.step) || position.step < 0) return;
  const trail = byTrailId.get(position.trailId);
  const stop = trail?.stops[position.step];
  return trail && stop ? { trail, stop, step: position.step } : undefined;
}

export function readTrail(hash: string): TrailPosition | undefined {
  const match = /^#\/trail\/([a-z-]+)\/([1-9][0-9]*)$/.exec(hash);
  if (!match) return;
  const position = { trailId: match[1], step: Number(match[2]) - 1 };
  return resolveTrail(position) ? position : undefined;
}

export function trailHash(position: TrailPosition) {
  return `#/trail/${position.trailId}/${position.step + 1}`;
}
