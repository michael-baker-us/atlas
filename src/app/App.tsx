import { ArrowUpRight, Compass, Crosshair, Globe2, List, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { atlasAssets, readPlaceId } from '../data/places';
import type { Place } from '../data/places';
import CountryDirectory from '../features/explore/CountryDirectory';
import type { MapControls } from '../map/MapView';

const MapView = lazy(() => import('../map/MapView'));

export default function App() {
  const [catalogue, setCatalogue] = useState<Place[] | null>(null);
  const [catalogueError, setCatalogueError] = useState(false);
  const [catalogueAttempt, setCatalogueAttempt] = useState(0);
  const [controls, setControls] = useState<MapControls | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [activeId, setActiveId] = useState(() => readPlaceId(location.hash));
  const locateOnUpdate = useRef(true);
  const directoryTrigger = useRef<HTMLButtonElement>(null);
  const selected = catalogue?.find((place) => place.id === activeId);
  const mapReady = Boolean(controls) && !mapFailed;

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${atlasAssets}catalog.json`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error('Catalogue unavailable');
        return response.json() as Promise<Place[]>;
      })
      .then(setCatalogue)
      .catch(() => { if (!controller.signal.aborted) setCatalogueError(true); });
    return () => controller.abort();
  }, [catalogueAttempt]);

  useEffect(() => {
    const restore = () => {
      locateOnUpdate.current = true;
      setActiveId(readPlaceId(location.hash));
    };
    window.addEventListener('hashchange', restore);
    return () => window.removeEventListener('hashchange', restore);
  }, []);

  const pickPlace = useCallback((id: string) => {
    const hash = `#/place/${id}`;
    if (location.hash !== hash) history.pushState(null, '', hash);
    setActiveId(id);
  }, []);

  const onMapPick = useCallback((id: string) => {
    locateOnUpdate.current = false;
    pickPlace(id);
  }, [pickPlace]);

  const mapFailure = useCallback(() => {
    locateOnUpdate.current = true;
    setControls(null);
    setMapFailed(true);
  }, []);

  useEffect(() => {
    if (controls && selected && locateOnUpdate.current) {
      controls.locate(selected);
      locateOnUpdate.current = false;
    }
  }, [controls, selected]);

  const closeDirectory = () => {
    setDirectoryOpen(false);
    requestAnimationFrame(() => directoryTrigger.current?.focus());
  };

  const clearSelection = () => {
    history.replaceState(null, '', location.pathname + location.search);
    setActiveId(null);
  };

  const selectFromDirectory = (place: Place) => {
    if (controls) controls.locate(place);
    locateOnUpdate.current = !controls;
    pickPlace(place.id);
    closeDirectory();
  };

  return (
    <>
      <a className="skipLink" href="#directory-button" onClick={(event) => {
        event.preventDefault();
        directoryTrigger.current?.focus();
      }}>Skip to country directory</a>
      <main className="atlas" aria-label="Atlas world explorer" data-map-state={mapFailed ? 'unavailable' : mapReady ? 'ready' : 'loading'}>
        {!mapFailed && <Suspense fallback={null}>
          <MapView activeId={activeId} onPick={onMapPick} onReady={setControls} onFailure={mapFailure} />
        </Suspense>}

        <header className="masthead">
          <button type="button" className="wordmark" aria-label="Atlas world view" onClick={() => {
            clearSelection();
            controls?.reset();
          }}>
            <Compass size={24} strokeWidth={1.5} aria-hidden="true" />
            <span>Atlas</span>
          </button>
          <button type="button" id="directory-button" ref={directoryTrigger} className="directoryButton"
            disabled={!catalogue} onClick={() => setDirectoryOpen(true)}>
            <List size={17} aria-hidden="true" /> Country directory
          </button>
        </header>

        {!selected && mapReady && <section className="intro" aria-labelledby="world-title">
          <h1 id="world-title">Explore the world</h1>
          <p>Select a country on the map or browse the directory.</p>
        </section>}

        {mapReady && <div className="mapTools" role="group" aria-label="Map controls">
          <div className="zoomTools">
            <button type="button" className="iconButton" aria-label="Zoom in" onClick={() => controls?.zoom(1)}><Plus size={19} /></button>
            <button type="button" className="iconButton" aria-label="Zoom out" onClick={() => controls?.zoom(-1)}><Minus size={19} /></button>
          </div>
          <button type="button" className="iconButton resetButton" aria-label="Reset world view" onClick={() => controls?.reset()}><RotateCcw size={18} /></button>
        </div>}

        {!mapReady && <section className="mapNotice" aria-label="Map status">
          <Globe2 size={35} strokeWidth={1.25} aria-hidden="true" />
          <h1>{mapFailed ? 'Map unavailable' : 'Loading the world map'}</h1>
          {mapFailed && <>
            <p>The country directory still works on this device.</p>
            <button type="button" onClick={() => setMapFailed(false)}>Retry map</button>
          </>}
        </section>}

        {catalogueError && <div className="catalogueError" role="alert">
          <p>The country directory could not load.</p>
          <button type="button" onClick={() => {
            setCatalogueError(false);
            setCatalogueAttempt(catalogueAttempt + 1);
          }}>Retry directory</button>
        </div>}

        {selected && <section className="selection" aria-labelledby="selected-place">
          <div className="selectionTop">
            <p>{selected.continent}</p>
            <button type="button" className="iconButton" aria-label="Close country details" onClick={() => {
              clearSelection();
              directoryTrigger.current?.focus();
            }}><X size={18} /></button>
          </div>
          <h2 id="selected-place">{selected.name}</h2>
          {mapReady && <button type="button" className="locateButton" onClick={() => controls?.locate(selected)}>
            <Crosshair size={17} aria-hidden="true" /> Frame on map
          </button>}
        </section>}
        <div className="visuallyHidden" role="status">{selected ? `Selected ${selected.name}` : ''}</div>

        <footer className="mapCredits">
          <details>
            <summary>Map information</summary>
            <div className="creditsPanel">
              <p>Natural Earth boundaries show de facto control. Dashed lines indicate disputed or indefinite borders.</p>
              <p>Mercator exaggerates high latitudes and has limited polar coverage. The directory includes places beyond the visible map.</p>
              <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">
                Natural Earth <ArrowUpRight size={14} aria-hidden="true" />
              </a>
              <a href={`${import.meta.env.BASE_URL}licenses/maplibre-gl.txt`}>MapLibre license</a>
            </div>
          </details>
          <span className="credit">Made with Natural Earth</span>
        </footer>
        {directoryOpen && catalogue && <CountryDirectory places={catalogue} activeId={activeId}
          onPick={selectFromDirectory} onClose={closeDirectory} />}
      </main>
    </>
  );
}
