import { Archive, ArrowUpRight, Bookmark, Compass, Globe2, Layers3, List, Minus, Plus, RotateCcw } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPlaceSearch, nearbyPlaces } from '../data/discovery';
import { describePlace, readPlaceId } from '../data/places';
import type { Coordinates, Place } from '../data/places';
import { useCatalogue } from '../data/useCatalogue';
import { useJournal } from '../data/useJournal';
import { emptyPlace, statusLabel, travelMarks } from '../domain/journal';
import CountryDirectory from '../features/explore/CountryDirectory';
import PlacePanel from '../features/explore/PlacePanel';
import type { SheetSize } from '../features/explore/PlacePanel';
import PlaceSearch from '../features/explore/PlaceSearch';
import JournalFeedback from '../features/journal/JournalFeedback';
import styles from '../features/explore/Explore.module.css';
import type { Camera, MapControls, MapLayers } from '../map/MapView';

const MapView = lazy(() => import('../map/MapView'));
const TravelDialog = lazy(() => import('../features/journal/TravelDialog'));
const BackupDialog = lazy(() => import('../features/journal/BackupDialog'));
const layerOptions = [
  ['cities', 'City labels'], ['borders', 'Political borders'], ['grid', 'Coordinate grid'], ['personal', 'My travel marks'],
] as const;

interface ViewState {
  atlas: true;
  depth: number;
  camera?: Camera;
  scroll?: number;
  sheet?: SheetSize;
}

interface Route {
  id: string | null;
  depth: number;
  camera?: Camera;
  scroll?: number;
  anchor?: Coordinates;
  focus?: boolean;
  preserveCamera?: boolean;
}

function historyView(): ViewState | undefined {
  return history.state?.atlas === true ? history.state : undefined;
}

function readRoute(): Route {
  const saved = historyView();
  const id = readPlaceId(location.hash);
  return {
    id, depth: saved?.depth ?? 0, camera: saved?.camera, scroll: saved?.scroll,
    preserveCamera: !id && !saved?.camera,
  };
}

export default function App() {
  const {
    catalogue, countries, cities, countryStatus, cityStatus, requestCities, retryCities, retryCountries,
  } = useCatalogue();
  const [controls, setControls] = useState<MapControls | null>(null);
  const [mapFailed, setMapFailed] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [layerMenu, setLayerMenu] = useState(false);
  const [layers, setLayers] = useState<MapLayers>({ cities: true, borders: true, grid: true, personal: true });
  const [travelOpen, setTravelOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [route, setRoute] = useState(readRoute);
  const [sheet, setSheet] = useState<SheetSize>(() => historyView()?.sheet ?? 'peek');
  const [choices, setChoices] = useState<{ places: Place[]; anchor: Coordinates } | null>(null);
  const atlas = useRef<HTMLElement>(null);
  const directoryTrigger = useRef<HTMLButtonElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const layerTrigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const panelScroll = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const choiceDialog = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const directoryReturn = useRef<HTMLElement | null>(null);
  const committedRoute = useRef<Route>(null);
  const committedCamera = useRef<{ route: Route; controls: MapControls }>(null);
  const allPlaces = useMemo(() => [...countries.values(), ...cities], [countries, cities]);
  const byId = useMemo(() => new Map(allPlaces.map((place) => [place.id, place])), [allPlaces]);
  const search = useMemo(() => createPlaceSearch(allPlaces, countries), [allPlaces, countries]);
  const selected = route.id ? byId.get(route.id) : undefined;
  const mapReady = Boolean(controls) && !mapFailed;
  const journal = useJournal(mapReady || mapFailed || travelOpen || backupOpen);
  const marks = useMemo(() => travelMarks(journal.snapshot), [journal.snapshot]);
  const placeJournal = useMemo(() => {
    if (!selected || !journal.snapshot) return emptyPlace;
    return {
      visits: journal.snapshot.visits.filter(({ placeId }) => placeId === selected.id),
      preference: journal.snapshot.preferences.find(({ placeId }) => placeId === selected.id),
    };
  }, [selected, journal.snapshot]);
  const localCities = useMemo(() => selected && !selected.city
    ? cities.filter((city) => city.city?.parent === selected.id)
      .sort((a, b) => (a.city?.rank ?? 0) - (b.city?.rank ?? 0)).slice(0, 4) : [], [cities, selected]);
  const nearby = useMemo(() => selected ? nearbyPlaces(selected, selected.city
    ? cities : allPlaces.filter((place) => !localCities.includes(place) && place.city?.parent !== selected.id))
    : [], [allPlaces, cities, localCities, selected]);

  useEffect(() => {
    if (route.id || backupOpen || [...marks.keys()].some((id) => id.startsWith('city-'))) requestCities();
  }, [backupOpen, marks, requestCities, route.id]);

  useEffect(() => {
    const restore = () => {
      setChoices(null);
      setTravelOpen(false);
      setSheet(historyView()?.sheet ?? 'peek');
      setRoute({ ...readRoute(), focus: true });
    };
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);

  const padding = useCallback(() => {
    const width = atlas.current?.clientWidth ?? innerWidth;
    const height = atlas.current?.clientHeight ?? innerHeight;
    const panelBox = panel.current?.getBoundingClientRect();
    const narrow = width < 760;
    return {
      top: Math.min(narrow ? 132 : 92, height * 0.30),
      bottom: narrow && panelBox ? Math.min(panelBox.height + 50, height * 0.60) : 64,
      left: Math.min(width * 0.1, 68),
      right: !narrow && panelBox ? panelBox.width + 60 : 31,
    };
  }, []);

  useLayoutEffect(() => {
    if (route.id && !selected) return;
    if (committedRoute.current !== route) {
      committedRoute.current = route;
      if (panelScroll.current) panelScroll.current.scrollTop = route.scroll ?? 0;
      if (route.focus) {
        const target = selected ? heading.current :
          returnFocus.current?.isConnected ? returnFocus.current : searchInput.current;
        target?.focus({ preventScroll: true });
      }
    }
    if (!controls || (committedCamera.current?.route === route && committedCamera.current.controls === controls)) return;
    committedCamera.current = { route, controls };
    if (route.camera) controls.restore(route.camera);
    else if (selected) controls.locate(selected, route.anchor);
    else if (!route.preserveCamera) controls.reset();
  }, [controls, route, selected]);

  useEffect(() => {
    const dialog = choiceDialog.current;
    if (choices && !dialog?.open) dialog?.showModal();
  }, [choices]);

  const mapFailure = useCallback(() => {
    setControls(null);
    setMapFailed(true);
  }, []);

  function openPlace(place: Place, anchor?: Coordinates, trigger?: HTMLElement | null) {
    if (trigger && !panel.current?.contains(trigger)) returnFocus.current = trigger;
    const depth = route.depth + 1;
    if (place.id !== route.id) {
      history.replaceState({
        atlas: true, depth: route.depth, camera: controls?.snapshot(), scroll: panelScroll.current?.scrollTop, sheet,
      } satisfies ViewState, '');
      history.pushState({ atlas: true, depth } satisfies ViewState, '', `#/place/${place.id}`);
      setSheet('peek');
    }
    setRoute({ id: place.id, depth: place.id === route.id ? route.depth : depth, anchor, focus: !anchor });
  }

  function clearSelection(reset = false) {
    history.replaceState({ atlas: true, depth: route.depth } satisfies ViewState, '', location.pathname + location.search);
    setRoute({ id: null, depth: route.depth, preserveCamera: !reset });
    setSheet('peek');
    const trigger = returnFocus.current?.isConnected ? returnFocus.current : searchInput.current;
    if (!reset) trigger?.focus();
  }

  function setPanelSize(size: SheetSize) {
    setSheet(size);
    if (size !== 'full' && selected) {
      requestAnimationFrame(() => controls?.locate(selected, size === 'half' ? undefined : selected.center, false));
    }
  }

  const selectFromSearch = (place: Place) => openPlace(place, undefined, searchInput.current);
  function handleMapPick(ids: string[], anchor: Coordinates) {
    const hits = ids.flatMap((id) => {
      const place = byId.get(id);
      return place ? [place] : [];
    });
    const distinct = hits.filter((place) => !place.city || !hits.some((other) =>
      other.id === place.city?.parent && other.name === place.name));
    if (distinct.length > 1) setChoices({ places: distinct, anchor });
    else if (distinct[0]) openPlace(distinct[0], anchor);
  }

  function closeDirectory() {
    setDirectoryOpen(false);
    requestAnimationFrame(() => directoryReturn.current?.focus());
  }

  return (
    <>
      <a className="skipLink" href="#place-search" onClick={(event) => {
        event.preventDefault();
        searchInput.current?.focus();
      }}>Skip to place search</a>
      <main className="atlas" ref={atlas} aria-label="Atlas world explorer"
        data-map-state={mapFailed ? 'unavailable' : mapReady ? 'ready' : 'loading'}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || directoryOpen || choices || travelOpen || backupOpen) return;
          if (layerMenu) {
            setLayerMenu(false);
            layerTrigger.current?.focus();
          } else if (selected) clearSelection();
        }}>
        {!mapFailed && <Suspense fallback={null}>
          <MapView selected={selected} cities={cities} layers={layers} getPadding={padding} travel={marks} places={byId}
            placeName={(id) => byId.get(id)?.name} onPick={handleMapPick} onReady={setControls}
            onExploreCities={requestCities} onFailure={mapFailure} />
        </Suspense>}

        <header className={styles.masthead}>
          <button type="button" className="wordmark" aria-label="Atlas world view" onClick={() => clearSelection(true)}>
            <Compass size={24} strokeWidth={1.5} aria-hidden="true" /><span>Atlas</span>
          </button>
          <div id="place-search" className={styles.searchWrapper}>
            <PlaceSearch inputRef={searchInput} search={search} countries={countries} cityStatus={cityStatus}
              onActivate={requestCities} onRetry={retryCities} onPick={selectFromSearch}
              onDirectory={() => { directoryReturn.current = searchInput.current; setDirectoryOpen(true); }} />
          </div>
          <button type="button" id="directory-button" ref={directoryTrigger} className={styles.directoryButton}
            aria-label="Country directory" disabled={!catalogue} onClick={() => {
              directoryReturn.current = directoryTrigger.current;
              setDirectoryOpen(true);
            }}>
            <List size={18} aria-hidden="true" /><span>Directory</span>
          </button>
          <button type="button" className={`iconButton ${styles.backupButton}`} aria-label="Journal backups"
            title="Journal backups" onClick={() => setBackupOpen(true)}>
            <Archive size={18} aria-hidden="true" />
          </button>
        </header>

        {!selected && mapReady && <section className="intro" aria-labelledby="world-title">
          <h1 id="world-title">Explore the world</h1>
          <p>Select a country or city on the map.</p>
        </section>}

        {mapReady && <div className={styles.mapTools} role="group" aria-label="Map controls">
          <div className="zoomTools">
            <button type="button" className="iconButton" aria-label="Zoom in" onClick={() => controls?.zoom(1)}><Plus size={19} /></button>
            <button type="button" className="iconButton" aria-label="Zoom out" onClick={() => controls?.zoom(-1)}><Minus size={19} /></button>
          </div>
          <button type="button" className="iconButton resetButton" aria-label="Reset world view" onClick={() => controls?.reset()}><RotateCcw size={18} /></button>
          <button type="button" className="iconButton resetButton" aria-label="Map layers" ref={layerTrigger}
            aria-expanded={layerMenu} aria-controls={layerMenu ? 'map-layers' : undefined}
            onClick={() => setLayerMenu(!layerMenu)}><Layers3 size={18} /></button>
          {layerMenu && <fieldset id="map-layers" className={styles.layerMenu}>
            <legend>Map layers</legend>
            {layerOptions.map(([key, label]) => <label key={key}>
              <input type="checkbox" checked={layers[key]} onChange={(event) => {
                if (key === 'cities' && event.target.checked) requestCities();
                setLayers({ ...layers, [key]: event.target.checked });
              }} /> {label}
            </label>)}
            {cityStatus === 'error' && <button className={styles.textButton} onClick={retryCities}>Retry city labels</button>}
          </fieldset>}
        </div>}

        {!mapReady && <section className="mapNotice" aria-label="Map status">
          <Globe2 size={35} strokeWidth={1.25} aria-hidden="true" />
          <h1>{mapFailed ? 'Map unavailable' : 'Loading the world map'}</h1>
          {mapFailed && <><p>Search and the country directory still work on this device.</p>
            <button type="button" onClick={() => setMapFailed(false)}>Retry map</button></>}
        </section>}

        {countryStatus === 'error' && <div className="catalogueError" role="alert">
          <p>The country directory could not load.</p>
          <button type="button" onClick={retryCountries}>Retry directory</button>
        </div>}

        {selected && <PlacePanel key={selected.id} place={selected} countries={countries} nearby={nearby} cities={localCities}
          cityStatus={cityStatus} size={sheet} panelRef={panel} scrollRef={panelScroll} headingRef={heading}
          journalAction={<button type="button" className={styles.journalEntry}
            aria-label={journal.snapshot ? `Open travel journal · ${statusLabel(placeJournal)}` : 'Open travel journal'}
            onClick={() => setTravelOpen(true)}>
            <Bookmark size={16} aria-hidden="true" />
            {journal.snapshot ? statusLabel(placeJournal) : 'Travel journal'}
          </button>}
          canGoBack={route.depth > 0} onBack={() => history.back()} onClose={() => clearSelection()}
          onSize={setPanelSize} onFrame={controls ? () => controls.locate(selected) : undefined} onPick={(place) => openPlace(place)}
          onRetry={retryCities} />}
        <div className="visuallyHidden" role="status" aria-live="polite">{selected ? `Selected ${selected.name}` : ''}</div>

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
        {directoryOpen && catalogue && <CountryDirectory places={catalogue} activeId={route.id}
          onPick={(place) => { setDirectoryOpen(false); openPlace(place, undefined, directoryReturn.current); }}
          onClose={closeDirectory} />}
        {choices && <dialog className={styles.chooser} ref={choiceDialog} aria-labelledby="choose-place"
          onCancel={(event) => { event.preventDefault(); setChoices(null); }}>
          <h2 id="choose-place">Which place?</h2>
          {choices.places.map((place) => <button className={styles.placeLink} key={place.id} onClick={() => {
            openPlace(place, choices.anchor);
            setChoices(null);
          }}>{place.name}<small>{describePlace(place, countries)}</small></button>)}
          <button className={styles.textButton} onClick={() => setChoices(null)}>Cancel</button>
        </dialog>}
        {!travelOpen && !backupOpen && journal.feedback && <JournalFeedback feedback={journal.feedback}
          floating onUndo={() => void journal.undo()} onDismiss={() => journal.notify(undefined)} />}
        <Suspense fallback={null}>
          {travelOpen && selected && <TravelDialog key={selected.id} place={selected} journal={placeJournal}
            ready={Boolean(journal.repository)} unavailable={journal.unavailable} feedback={journal.feedback}
            onEdit={(edit) => journal.edit(selected.id, edit)} onUndo={() => void journal.undo()}
            onRetry={journal.retry} onClose={() => setTravelOpen(false)} />}
          {backupOpen && <BackupDialog repository={journal.repository} snapshot={journal.snapshot}
            knownPlace={(id) => byId.has(id)} catalogueReady={cityStatus === 'ready' && countryStatus === 'ready'}
            unavailable={journal.unavailable} onRetry={journal.retry}
            onRestored={() => journal.notify(undefined)} onClose={() => setBackupOpen(false)} />}
        </Suspense>
      </main>
    </>
  );
}
