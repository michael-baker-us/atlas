import { useEffect, useRef } from 'react';
import { Map as LibreMap, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import type { FilterSpecification, LngLatBoundsLike } from 'maplibre-gl';
import type { Place } from '../data/places';
import { mapStyle } from './style';
import 'maplibre-gl/dist/maplibre-gl.css';

setWorkerUrl(workerUrl);

export interface MapControls {
  zoom: (amount: number) => void;
  reset: () => void;
  locate: (place: Place) => void;
}

const world: LngLatBoundsLike = [[-169, -57], [179, 79]];
const hitLayers = ['tiny', 'active-point', ...mapStyle.layers.filter((layer) =>
  layer.id.startsWith('country-label-')).map((layer) => layer.id), 'countries'];

interface Props {
  activeId: string | null;
  onPick: (id: string) => void;
  onReady: (controls: MapControls) => void;
  onFailure: () => void;
}

export default function MapView({ activeId, onPick, onReady, onFailure }: Props) {
  const container = useRef<HTMLDivElement>(null);
  const currentMap = useRef<LibreMap>(null);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const duration = (ms: number) => matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms;
    let map: LibreMap;
    try {
      map = new LibreMap({
        container: element,
        style: mapStyle,
        attributionControl: false,
        center: [5, 20],
        zoom: 0,
        minZoom: -1.8,
        maxZoom: 6.4,
        dragRotate: false,
        pitchWithRotate: false,
        maxPitch: 0,
        touchPitch: false,
        keyboard: false,
        cancelPendingTileRequestsWhileZooming: true,
      });
    } catch {
      onFailure();
      return;
    }

    const reset = (animate = true) => {
      const inset = element.clientWidth < 680 ? 14 : 32;
      map.fitBounds(world, {
        padding: { top: 66, bottom: 46, left: inset, right: inset },
        duration: animate ? duration(480) : 0,
        maxZoom: 2,
      });
    };
    const locate = ({ bounds }: Place) => {
      const [west, south, east, north] = bounds;
      const narrow = element.clientWidth < 680;
      map.fitBounds([[west, Math.max(-84, south)], [east, Math.min(84, north)]], {
        padding: narrow ? { top: 76, right: 57, bottom: 164, left: 24 }
          : { top: 85, right: 90, bottom: 75, left: 65 },
        maxZoom: 5.8,
        duration: duration(520),
      });
    };

    currentMap.current = map;
    map.getCanvas().tabIndex = -1;
    map.touchZoomRotate.disableRotation();
    reset(false);
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(element);

    map.on('load', () => {
      map.on('click', (event) => {
        const id: unknown = map.queryRenderedFeatures(event.point, { layers: hitLayers })[0]?.properties.place;
        if (typeof id === 'string') onPick(id);
      });
      map.on('mousemove', (event) => {
        if (map.isMoving()) return;
        map.getCanvas().style.cursor = map.queryRenderedFeatures(event.point, { layers: hitLayers }).length
          ? 'pointer' : '';
      });
      map.on('movestart', () => { map.getCanvas().style.cursor = ''; });
      onReady({
        zoom: (amount) => map.zoomTo(map.getZoom() + amount, { duration: duration(220) }),
        reset,
        locate,
      });
    });
    map.on('error', onFailure);
    map.on('webglcontextlost', onFailure);
    return () => {
      observer.disconnect();
      currentMap.current = null;
      map.remove();
    };
  }, [onFailure, onPick, onReady]);

  useEffect(() => {
    const map = currentMap.current;
    if (!map) return;
    const update = () => {
      const place: FilterSpecification = ['==', ['get', 'place'], activeId ?? ''];
      map.setFilter('active-fill', place);
      map.setFilter('active-outline', place);
      map.setFilter('active-point', ['all', ['==', ['get', 'kind'], 'tiny'], place]);
      map.triggerRepaint();
    };
    if (map.getLayer('active-fill')) update();
    else map.once('load', update);
    return () => { map.off('load', update); };
  }, [activeId]);

  return <div className="mapCanvas" ref={container} aria-hidden="true" />;
}
