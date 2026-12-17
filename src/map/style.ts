import type { FeatureCollection, LineString, Point } from 'geojson';
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { atlasAssets } from '../data/places';
import { travelColors } from './travelStyle';

const grid: FeatureCollection<LineString> = {
  type: 'FeatureCollection',
  features: [
    ...[-60, -30, 0, 30, 60].map((latitude) => ({
      type: 'Feature' as const,
      properties: { equator: latitude === 0 },
      geometry: { type: 'LineString' as const, coordinates: [[-180, latitude], [180, latitude]] },
    })),
    ...Array.from({ length: 12 }, (_, index) => ({
      type: 'Feature' as const, properties: {},
      geometry: {
        type: 'LineString' as const,
        coordinates: [[index * 30 - 180, -85], [index * 30 - 180, 85]],
      },
    })),
  ],
};

const oceans: FeatureCollection<Point> = {
  type: 'FeatureCollection',
  features: [
    { name: 'PACIFIC OCEAN', coordinates: [-143, 4] },
    { name: 'ATLANTIC OCEAN', coordinates: [-36, 17] },
    { name: 'INDIAN OCEAN', coordinates: [79, -26] },
    { name: 'ARCTIC OCEAN', coordinates: [-26, 77] },
    { name: 'SOUTHERN OCEAN', coordinates: [-16, -59] },
  ].map(({ name, coordinates }) => ({
    type: 'Feature', properties: { name }, geometry: { type: 'Point', coordinates },
  })),
};

export const countryLabels: LayerSpecification[] = [
  { rank: 2, minzoom: 0 },
  { rank: 3, minzoom: 1.55 },
  { rank: 4, minzoom: 2.4 },
  { rank: 5, minzoom: 3.1 },
  { rank: 6, minzoom: 3.8 },
  { rank: 7, minzoom: 4.3 },
].map(({ rank, minzoom }) => ({
  id: `country-label-${rank}`,
  type: 'symbol',
  source: 'labels',
  minzoom,
  filter: ['==', ['get', 'rank'], rank],
  layout: {
    'text-field': ['get', 'name'],
    'text-font': ['sans-serif'],
    'text-size': ['interpolate', ['linear'], ['zoom'], 0, 10, 4, 13, 6, 16],
    'text-padding': 4,
  },
  paint: { 'text-color': '#d8e6ed', 'text-halo-color': '#152635', 'text-halo-width': 1.2 },
}));

export const cityLayers: LayerSpecification[] = [
  { rank: 2, minzoom: 3.35 },
  { rank: 5, minzoom: 4.65 },
  { rank: 7, minzoom: 5.75 },
].map(({ rank, minzoom }, index) => ({
  id: `cities-${rank}`, type: 'symbol', source: 'cities', minzoom,
  filter: ['all', ['>', ['get', 'rank'], index === 0 ? -1 : index === 1 ? 2 : 5],
    ['<=', ['get', 'rank'], rank]],
  layout: {
    'symbol-sort-key': ['get', 'rank'],
    'text-field': ['format', '• ', { 'font-scale': 1.18 }, ['get', 'name'], {}],
    'text-font': ['sans-serif'],
    'text-size': ['interpolate', ['linear'], ['zoom'], 3, 10, 6, 13],
    'text-padding': 5,
  },
  paint: { 'text-color': '#adc5d3', 'text-halo-color': '#0a1624', 'text-halo-width': 1.5 },
}));

export const mapStyle: StyleSpecification = {
  version: 8,
  sources: {
    countries: { type: 'geojson', data: `${atlasAssets}countries.geojson`, attribution: 'Made with Natural Earth' },
    labels: { type: 'geojson', data: `${atlasAssets}labels.geojson` },
    context: { type: 'geojson', data: `${atlasAssets}context.geojson` },
    grid: { type: 'geojson', data: grid },
    oceans: { type: 'geojson', data: oceans },
    cities: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    'travel-marks': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
    'chosen-city': { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
  },
  layers: [
    { id: 'ocean', type: 'background', paint: { 'background-color': '#0a1624' } },
    {
      id: 'graticule', type: 'line', source: 'grid',
      paint: { 'line-color': '#487480', 'line-opacity': ['case', ['==', ['get', 'equator'], true], 0.29, 0.17] },
    },
    {
      id: 'countries', type: 'fill', source: 'countries',
      paint: {
        'fill-color': ['match', ['coalesce', ['feature-state', 'travel'], 'none'],
          'visited', travelColors.visited.fill, 'want', travelColors.want.fill,
          'dream', travelColors.dream.fill, '#24394a'],
        'fill-outline-color': '#365365',
      },
    },
    {
      id: 'active-fill', type: 'fill', source: 'countries',
      filter: ['==', ['get', 'place'], ''],
      paint: {
        'fill-color': '#296871',
        'fill-opacity': ['case', ['==', ['coalesce', ['feature-state', 'travel'], 'none'], 'none'], 1, 0.17],
      },
    },
    {
      id: 'lakes', type: 'fill', source: 'context',
      filter: ['==', ['get', 'kind'], 'lake'],
      paint: { 'fill-color': '#0e2030' },
    },
    {
      id: 'borders', type: 'line', source: 'context',
      filter: ['==', ['get', 'kind'], 'border'],
      paint: { 'line-color': '#526a7a', 'line-width': 0.8, 'line-opacity': 0.8 },
    },
    {
      id: 'disputed', type: 'line', source: 'context',
      filter: ['==', ['get', 'kind'], 'disputed'],
      paint: { 'line-color': '#9aabaf', 'line-width': 1, 'line-dasharray': [2, 3], 'line-opacity': 0.7 },
    },
    {
      id: 'active-outline', type: 'line', source: 'countries',
      filter: ['==', ['get', 'place'], ''],
      paint: { 'line-color': '#54dadb', 'line-width': 1.7 },
    },
    {
      id: 'ocean-labels', type: 'symbol', source: 'oceans', maxzoom: 3.6,
      layout: { 'text-field': ['get', 'name'], 'text-font': ['serif'], 'text-size': 11, 'text-letter-spacing': 0.18 },
      paint: { 'text-color': '#86a7ba', 'text-opacity': 0.82 },
    },
    {
      id: 'tiny', type: 'circle', source: 'labels', minzoom: 3,
      filter: ['==', ['get', 'kind'], 'tiny'],
      paint: { 'circle-radius': 3.3, 'circle-color': '#aec9d4', 'circle-stroke-color': '#0a1624', 'circle-stroke-width': 1 },
    },
    ...countryLabels,
    ...cityLayers,
    {
      id: 'travel-marks', type: 'symbol', source: 'travel-marks',
      layout: {
        'icon-image': ['get', 'icon'],
        'icon-size': ['interpolate', ['linear'], ['zoom'], 0, 0.65, 3, 0.8, 6, 1],
        'icon-offset': [0, -16],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    },
    {
      id: 'chosen-city-marker', type: 'circle', source: 'chosen-city',
      paint: { 'circle-color': '#54dadb', 'circle-radius': 6, 'circle-stroke-color': '#0a1624', 'circle-stroke-width': 2 },
    },
    {
      id: 'active-point', type: 'circle', source: 'labels',
      filter: ['all', ['==', ['get', 'kind'], 'tiny'], ['==', ['get', 'place'], '']],
      paint: { 'circle-color': '#54dadb', 'circle-radius': 4, 'circle-stroke-color': '#0a1624', 'circle-stroke-width': 1 },
    },
  ],
};
