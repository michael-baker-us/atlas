import type { Geometry, LineString, MultiLineString, MultiPolygon, Polygon, Position } from 'geojson';
import type { Extent } from '../src/data/places';

export function coordinate(position: Position): [number, number] {
  const [x, y] = position;
  if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 180 || Math.abs(y) > 90) {
    throw new Error(`Invalid longitude or latitude: ${position}`);
  }
  return [Number(x.toFixed(5)), Number(y.toFixed(5))];
}

function line(positions: Position[]) {
  return positions.map(coordinate).filter(([x, y], index, points) =>
    index === 0 || x !== points[index - 1][0] || y !== points[index - 1][1],
  );
}

function ringArea(ring: Position[]) {
  return ring.slice(1).reduce((area, [x, y], index) =>
    area + ring[index][0] * y - x * ring[index][1], 0) / 2;
}

function polygon(rings: Position[][]): Position[][] {
  return rings.map((input, index) => {
    const ring = line(input);
    const [x, y] = ring[0];
    const [lastX, lastY] = ring[ring.length - 1];
    const area = ringArea(ring);
    if (ring.length < 4 || x !== lastX || y !== lastY || area === 0) {
      throw new Error('Invalid polygon ring');
    }
    return (area > 0) === (index === 0) ? ring : ring.reverse();
  });
}

export function normalizeGeometry(geometry: Geometry): Geometry {
  switch (geometry.type) {
    case 'Point':
      return { type: 'Point', coordinates: coordinate(geometry.coordinates) };
    case 'LineString':
      return { type: 'LineString', coordinates: line(geometry.coordinates) };
    case 'MultiLineString':
      return { type: 'MultiLineString', coordinates: geometry.coordinates.map(line) };
    case 'Polygon':
      return { type: 'Polygon', coordinates: polygon(geometry.coordinates) };
    case 'MultiPolygon':
      return { type: 'MultiPolygon', coordinates: geometry.coordinates.map(polygon) };
    default:
      throw new Error(`Unsupported geometry ${geometry.type}`);
  }
}

export function primaryBounds(
  geometry: Polygon | MultiPolygon,
  [x, y]: Position,
  wrap: boolean,
): Extent {
  const rings = geometry.type === 'Polygon' ? [geometry.coordinates[0]] :
    geometry.coordinates.map((part) => part[0]);
  const longitude = (value: number) => wrap ? x + ((value - x + 540) % 360) - 180 : value;
  const bboxes = rings.map((ring) => ring.reduce<Extent>(
    ([west, south, east, north], [lng, lat]) => [
      Math.min(west, longitude(lng)), Math.min(south, lat),
      Math.max(east, longitude(lng)), Math.max(north, lat),
    ], [Infinity, Infinity, -Infinity, -Infinity],
  ));
  if (wrap) return bboxes.reduce((a, b) =>
    [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const main = bboxes.filter(([west, south, east, north]) =>
    x >= west && x <= east && y >= south && y <= north);
  if (main.length > 0) return main[0];
  const largest = rings.indexOf(rings.reduce((a, b) => ringArea(a) >= ringArea(b) ? a : b));
  return bboxes[largest];
}

export function validateLines(geometry: LineString | MultiLineString) {
  const lines = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
  if (lines.some((positions) => positions.length < 2)) throw new Error('Invalid line');
}
