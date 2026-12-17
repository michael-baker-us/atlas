import { useEffect, useEffectEvent, useRef } from 'react';
import { LngLat, Map as LibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import type { Feature, Point } from 'geojson';
import type { FilterSpecification, GeoJSONSource, PaddingOptions, Point as ScreenPoint } from 'maplibre-gl';
import type { Coordinates, Place } from '../data/places';
import { enclosingPoints } from '../domain/collections';
import type { TravelMark } from '../domain/journal';
import sourcePlaceIds from '../../data/place-ids.json';
import { addTravelImages, travelIcon } from './travelStyle';
import { cityLayers, countryLabels, mapStyle } from './style';
import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

export interface Camera {
  center: Coordinates;
  zoom: number;
  padding: PaddingOptions;
}

export interface MapControls {
  zoom: (amount: number) => void;
  reset: () => void;
  locate: (place: Place, anchor?: Coordinates, animated?: boolean) => void;
  frame: (places: Place[]) => void;
  snapshot: () => Camera;
  restore: (camera: Camera) => void;
}

export interface MapLayers {
  cities: boolean;
  borders: boolean;
  grid: boolean;
  personal: boolean;
}

const countryFeatures = new Map(Object.entries(sourcePlaceIds).map(([id, placeId]) => [placeId, Number(id)]));
const labelIds = countryLabels.map((layer) => layer.id);
const cityIds = cityLayers.map((layer) => layer.id);
const pointLayers = ['travel-marks', 'tiny', 'active-point', 'chosen-city-marker', ...cityIds];
const allHits = [...pointLayers, ...labelIds, 'countries'];

interface Props {
  selected?: Place;
  travel: Map<string, TravelMark>;
  places: Map<string, Place>;
  cities: Place[];
  layers: MapLayers;
  getPadding: () => Required<PaddingOptions>;
  placeName: (id: string) => string | undefined;
  onPick: (ids: string[], anchor: Coordinates) => void;
  onReady: (controls: MapControls) => void;
  onExploreCities: () => void;
  onFailure: () => void;
}

function cityFeature(place: Place): Feature<Point> {
  return {
    type: 'Feature', id: place.id,
    properties: { place: place.id, name: place.name, rank: place.city?.rank ?? 0 },
    geometry: { type: 'Point', coordinates: place.center },
  };
}

export default function MapView({
  selected, cities, layers, travel, places, getPadding, placeName, onPick, onReady, onExploreCities, onFailure,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const paintedCountries = useRef(new Map<number, string>());
  const hadTravelMarks = useRef(false);
  const hover = useRef<HTMLDivElement>(null);
  const currentMap = useRef<LibreMap>(null);
  const handlePick = useEffectEvent(onPick);
  const lookupName = useEffectEvent(placeName);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const duration = (ms: number) => matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
    const narrowViewport = element.clientWidth < 760;
    let map: LibreMap;
    try {
      map = new LibreMap({
        container: element, style: mapStyle, attributionControl: false,
        center: [5, 20], zoom: 0, minZoom: -1.8, maxZoom: 6.4, dragRotate: false,
        pitchWithRotate: false, maxPitch: 0, touchPitch: false,
        keyboard: false, cancelPendingTileRequestsWhileZooming: true,
        // Allow ocean above and below the map so a portrait viewport can fit the world width.
        transformConstrain: narrowViewport ? (center, zoom) => ({
          center: new LngLat(center.lng, Math.min(84, Math.max(-84, center.lat))),
          zoom: Math.min(6.4, Math.max(-1.8, zoom)),
        }) : undefined,
      });
    } catch {
      onFailure();
      return;
    }

    const reset = (animate = true) => {
      const inset = element.clientWidth < 760 ? 14 : 32;
      map.stop().fitBounds([[-169, -57], [179, 79]], {
        padding: { top: 66, bottom: 46, left: inset, right: inset },
        duration: animate ? duration(480) : 0, maxZoom: 2, linear: true,
      });
    };
    const locate = ({ bounds, city }: Place, anchor?: Coordinates, animated = true) => {
      const padding = getPadding();
      if (anchor) {
        const projected = map.project(anchor);
        if (projected.x >= padding.left && projected.x <= element.clientWidth - padding.right &&
          projected.y >= padding.top && projected.y <= element.clientHeight - padding.bottom) return;
      }
      const [west, south, east, north] = bounds;
      const shift = 360 * Math.round((map.getCenter().lng - (west + east) / 2) / 360);
      map.stop().fitBounds([[west + shift, Math.max(-84, south)], [east + shift, Math.min(84, north)]], {
        padding, linear: true, maxZoom: city ? 6.2 : 5.8, duration: animated ? duration(520) : 0,
      });
    };
    const candidates = (point: ScreenPoint) => {
      const [x, y] = [point.x, point.y];
      const radius = matchMedia('(pointer: coarse)').matches ? 22 : 10;
      const tiny = map.queryRenderedFeatures(
        [[x - 7, y - 7], [x + 7, y + 7]], { layers: ['tiny', 'active-point'] },
      );
      const points = map.queryRenderedFeatures(
        [[x - radius, y - radius], [x + radius, y + radius]], { layers: pointLayers },
      );
      const inside = map.queryRenderedFeatures(point, { layers: [...labelIds, 'countries'] });
      const features = tiny.length ? tiny : points.length ? points : inside.slice(0, 1);
      return [...new Set(features.map(({ properties }) => properties.place as string))];
    };

    currentMap.current = map;
    map.getCanvas().tabIndex = -1;
    map.touchZoomRotate.disableRotation();
    reset(false);
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(element);

    map.on('load', () => {
      addTravelImages(map);
      const hideHover = () => { if (hover.current) hover.current.hidden = true; };
      map.on('click', (event) => {
        hideHover();
        const ids = candidates(event.point);
        if (ids.length) handlePick(ids, event.lngLat.toArray());
      });
      map.on('mousemove', (event) => {
        if (map.isMoving()) return;
        const [feature] = map.queryRenderedFeatures(event.point, { layers: allHits });
        const name = feature && lookupName(feature.properties.place);
        map.getCanvas().style.cursor = name ? 'pointer' : '';
        const tip = hover.current;
        if (!tip || !name || !matchMedia('(hover: hover)').matches) {
          hideHover();
          return;
        }
        if (tip.textContent !== name) tip.textContent = name;
        tip.hidden = false;
        const x = Math.min(event.point.x + 15, element.clientWidth - tip.offsetWidth - 8);
        const y = Math.min(event.point.y + 17, element.clientHeight - tip.offsetHeight - 8);
        tip.style.transform = `translate(${x}px, ${y}px)`;
      });
      map.on('mouseout', hideHover);
      map.on('movestart', () => {
        hideHover();
        map.getCanvas().style.cursor = '';
      });
      map.on('zoomend', () => {
        if (map.getZoom() >= 3.15) onExploreCities();
      });
      onReady({
        zoom: (amount) => map.zoomTo(map.getZoom() + amount, { duration: duration(220) }),
        reset, locate,
        frame: (destinations) => {
          if (destinations.length === 1) return locate(destinations[0]);
          const bounds = enclosingPoints(destinations.map((place) => place.center));
          if (!bounds) return;
          const [west, south, east, north] = bounds;
          const shift = 360 * Math.round((map.getCenter().lng - (west + east) / 2) / 360);
          map.stop().fitBounds([[west + shift - 0.15, Math.max(-84, south - 0.1)],
            [east + shift + 0.15, Math.min(84, north + 0.1)]], {
            padding: getPadding(), maxZoom: 5.8, duration: duration(520), linear: true,
          });
        },
        snapshot: () => ({ center: map.getCenter().toArray(), zoom: map.getZoom(), padding: map.getPadding() }),
        restore: (camera) => { map.stop().jumpTo(camera); },
      });
    });
    map.on('error', onFailure);
    map.on('webglcontextlost', onFailure);
    return () => {
      observer.disconnect();
      currentMap.current = null;
      paintedCountries.current.clear();
      hadTravelMarks.current = false;
      map.remove();
    };
  }, [getPadding, onExploreCities, onFailure, onReady]);

  useEffect(() => {
    const map = currentMap.current;
    if (!map) return;
    const update = () => {
      const place: FilterSpecification = ['==', ['get', 'place'], selected?.id ?? ''];
      map.setFilter('active-fill', place);
      map.setFilter('active-outline', place);
      map.setFilter('active-point', ['all', ['==', ['get', 'kind'], 'tiny'], place]);
      map.getSource<GeoJSONSource>('chosen-city')?.setData({
        type: 'FeatureCollection', features: selected?.city ? [cityFeature(selected)] : [],
      });
    };
    if (map.getLayer('active-fill')) update();
    else map.once('load', update);
    return () => { map.off('load', update); };
  }, [selected]);

  useEffect(() => {
    const map = currentMap.current;
    if (!map) return;
    const update = () => map.getSource<GeoJSONSource>('cities')?.setData({
      type: 'FeatureCollection', features: cities.map(cityFeature),
    });
    if (map.getSource('cities')) update();
    else map.once('load', update);
    return () => { map.off('load', update); };
  }, [cities]);

  useEffect(() => {
    const map = currentMap.current;
    if (!map) return;
    const update = () => {
      for (const [id, visible] of [
        ...cityIds.map((id) => [id, layers.cities] as const),
        ['travel-marks', layers.personal], ['borders', layers.borders], ['disputed', layers.borders], ['graticule', layers.grid],
      ] as const) map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
    };
    if (map.getLayer('graticule')) update();
    else map.once('load', update);
    return () => { map.off('load', update); };
  }, [layers]);

  useEffect(() => {
    const map = currentMap.current;
    if (!map) return;
    const update = () => {
      const previous = paintedCountries.current;
      const next = new Map<number, string>();
      const features: Feature<Point>[] = [];
      if (layers.personal) for (const [id, state] of travel) {
        const countryId = countryFeatures.get(id);
        if (countryId) {
          const tone = state.visited ? 'visited' : state.wish;
          if (tone) {
            next.set(countryId, tone);
            if (previous.get(countryId) !== tone) {
              map.setFeatureState({ source: 'countries', id: countryId }, { travel: tone });
            }
          }
        }
        const place = places.get(id);
        if (place) features.push({
          type: 'Feature', id, properties: { place: id, icon: travelIcon(state) },
          geometry: { type: 'Point', coordinates: place.center },
        });
      }
      for (const id of previous.keys()) if (!next.has(id)) map.removeFeatureState({ source: 'countries', id }, 'travel');
      paintedCountries.current = next;
      if (features.length || hadTravelMarks.current) {
        map.getSource<GeoJSONSource>('travel-marks')?.setData({ type: 'FeatureCollection', features });
      }
      hadTravelMarks.current = features.length > 0;
    };
    if (map.getLayer('travel-marks') && map.hasImage('visited')) update();
    else map.once('load', update);
    return () => { map.off('load', update); };
  }, [travel, places, layers.personal]);

  return <>
    <div className="mapCanvas" ref={container} aria-hidden="true" />
    <div className="mapHover" ref={hover} hidden aria-hidden="true" />
  </>;
}
