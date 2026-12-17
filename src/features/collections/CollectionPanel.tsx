import { ArrowRight, Bookmark, Check, ChevronDown, Globe2, Map, Star } from 'lucide-react';
import { useId, useMemo } from 'react';
import type { Ref } from 'react';
import type { Place } from '../../data/places';
import { describePlace } from '../../data/places';
import { checklistSize, checklistSources, checklistVersion, countryRegions } from '../../data/checklist';
import {
  groupVisits, selectVisits, selectWishes, summarizeTravels,
} from '../../domain/collections';
import type { CollectionState, CollectionView, PlaceFilter } from '../../domain/collections';
import { visitDateLabel } from '../../domain/journal';
import type { JournalRecords } from '../../domain/journal';
import styles from './Collections.module.css';

interface Props {
  view: CollectionView;
  state: CollectionState;
  records?: JournalRecords;
  countries: Map<string, Place>;
  places: Map<string, Place>;
  loading: boolean;
  unavailable: boolean;
  catalogueStatus: 'idle' | 'loading' | 'ready' | 'error';
  mapReady: boolean;
  panelRef: Ref<HTMLElement>;
  scrollRef: Ref<HTMLDivElement>;
  headingRef: Ref<HTMLHeadingElement>;
  onPick: (place: Place) => void;
  onState: (state: CollectionState) => void;
  onFrame: () => void;
  onExplore: () => void;
  onTrails: () => void;
  onRetry: () => void;
}

export default function CollectionPanel({
  view, state, records, countries, places, loading, unavailable, catalogueStatus, mapReady,
  panelRef, scrollRef, headingRef, onPick, onState, onFrame, onExplore, onTrails, onRetry,
}: Props) {
  const isTravels = view === 'travels';
  const filterId = useId();
  const { filters, compact, summary, region, checklist, mapScope } = state;
  const visits = records?.visits;
  const preferences = records?.preferences;
  const filteredVisits = useMemo(() => isTravels ? selectVisits(visits ?? [], places, filters) : [],
    [filters, isTravels, places, visits]);
  const dateGroups = useMemo(() => groupVisits(filteredVisits), [filteredVisits]);
  const wishes = useMemo(() => isTravels ? [] : selectWishes(preferences ?? [], places, filters),
    [isTravels, preferences, places, filters]);
  const coverage = useMemo(() => summarizeTravels(visits ?? [], places), [visits, places]);
  const visited = useMemo(() => new Set((visits ?? []).map(({ placeId }) => placeId)), [visits]);
  const results = isTravels ? filteredVisits.map(({ placeId }) => placeId)
    : wishes.map(({ placeId }) => placeId);
  const mapCount = new Set(results.filter((id) => places.has(id))).size;
  const journalEmpty = isTravels ? !visits?.length : !preferences?.some(({ wish }) => wish);
  const knownName = (id: string) => places.get(id)?.name ?? id;
  const ordered = (ids: Iterable<string>) => [...ids].sort((a, b) => knownName(a).localeCompare(knownName(b), 'en'));
  const unresolved = catalogueStatus !== 'ready' ? 'Place details unavailable' : 'Unresolved place';
  const set = (patch: Partial<CollectionState>) => onState({ ...state, ...patch });

  const row = (id: string, caption?: string, showGeography = false) => {
    const place = places.get(id);
    const geography = place ? describePlace(place, countries) : unresolved;
    const info = <>
      <span className={styles.rowText}><strong>{knownName(id)}</strong>
        <small>{caption && showGeography ? `${geography} · ${caption}` : caption ?? geography}</small></span>
    </>;
    return place ? <button type="button" className={styles.row} onClick={() => onPick(place)}>
      {info}<ArrowRight size={16} aria-hidden="true" />
    </button> : <div className={styles.row}>{info}</div>;
  };

  return <section ref={panelRef} className={styles.panel} data-compact={compact || undefined} aria-labelledby="collection-title">
    <header className={styles.header}>
      <div className={styles.title}>
        <h1 id="collection-title" ref={headingRef} tabIndex={-1}>{isTravels ? 'My Travels' : 'Bucket List'}</h1>
        {mapScope && <button type="button" className={`${styles.button} ${styles.listToggle}`}
          onClick={() => set({ compact: !compact })}>{compact ? 'Show list' : 'Collapse list'}</button>}
      </div>
      {mapScope && <div className={styles.mapScope}>
        <span role="status">{mapCount} {mapCount === 1 ? 'place' : 'places'} on the map</span>
        <button type="button" className={styles.textButton} onClick={() => set({ mapScope: false, compact: false })}>Show all marks</button>
      </div>}
    </header>
    <div ref={scrollRef} className={styles.body} data-testid="collection-scroll">
      {unavailable && <p role="alert">Atlas couldn’t open your local journal.</p>}
      {unavailable && <button type="button" className={styles.button} onClick={onRetry}>Retry storage</button>}
      {loading && !unavailable && <p role="status">Opening your journal…</p>}
      {records && !unavailable && <>
        {isTravels && <section aria-label="Travel summary" className={styles.summary}>
          <div className={styles.stats}>
            <button type="button" aria-expanded={summary === 'countries'} onClick={() => set({
              summary: summary === 'countries' ? null : 'countries',
            })}>
              <strong>{coverage.countries.size} <small>of {checklistSize}</small></strong>
              <span>Countries · {(100 * coverage.countries.size / checklistSize).toFixed(1)}% <ChevronDown size={12} aria-hidden="true" /></span>
            </button>
            <button type="button" aria-expanded={summary === 'cities'} onClick={() => set({ summary: summary === 'cities' ? null : 'cities' })}>
              <strong>{coverage.cities.length}</strong><span>Cities <ChevronDown size={12} aria-hidden="true" /></span>
            </button>
            <button type="button" aria-expanded={summary === 'other'} onClick={() => set({ summary: summary === 'other' ? null : 'other' })}>
              <strong>{coverage.other.size}</strong><span>Other places <ChevronDown size={12} aria-hidden="true" /></span>
            </button>
          </div>
          {summary === 'countries' && <section className={styles.breakdown} aria-label="Country checklist and coverage">
            <h2>Country checklist</h2>
            <p>Atlas counts 193 UN members plus the two observer states. Vatican City represents the Holy See. A city visit counts toward its mapped parent.</p>
            <p>Checklist v{checklistVersion} · <a href={checklistSources.membership}>UN members</a> · <a href={checklistSources.observers}>Observer states</a></p>
            <label><span id={`${filterId}-continent`}>Continent</span>
              <select aria-labelledby={`${filterId}-continent`} value={region} onChange={(event) => set({ region: event.target.value })}>
                <option value="">All continents</option>
                {countryRegions.map(({ name, ids }) => <option key={name} value={name}>
                  {name} ({ids.filter((id) => coverage.countries.has(id)).length}/{ids.length})
                </option>)}
              </select>
            </label>
            <label className={styles.check}>
              <input type="checkbox" checked={checklist} onChange={(event) => set({ checklist: event.target.checked })} />
              Include unexplored countries
            </label>
            {countryRegions.filter(({ name }) => !region || region === name).map(({ name, ids }) => {
              const shown = ids.filter((id) => checklist || coverage.countries.has(id));
              return <section className={styles.region} key={name}>
                <h3>{name} <span>{ids.filter((id) => coverage.countries.has(id)).length} of {ids.length}</span></h3>
                {shown.map((id) => {
                  const via = coverage.countries.get(id) ?? [];
                  const caption = !via.length ? 'Unexplored' : via.includes(id) ? 'Visited' : `Via ${ordered(via).map(knownName).join(', ')}`;
                  return <div key={id}>{row(id, caption)}</div>;
                })}
              </section>;
            })}
          </section>}
          {summary === 'cities' && <section className={styles.breakdown} aria-label="Cities visited">
            <h2>Cities visited</h2>
            {coverage.cities.length ? ordered(coverage.cities).map((id) => <div key={id}>{row(id)}</div>)
              : <p>City visits will appear here.</p>}
          </section>}
          {summary === 'other' && <section className={styles.breakdown} aria-label="Other places visited">
            <h2>Other places visited</h2>
            <p>Separately mapped territories and other destinations are listed outside the country checklist.</p>
            {coverage.other.size ? ordered(coverage.other.keys()).map((id) => {
              const via = coverage.other.get(id) ?? [];
              return <div key={id}>{row(id, via.includes(id) ? undefined : `Via ${via.map(knownName).join(', ')}`)}</div>;
            }) : <p>Visits to other destinations will appear here.</p>}
          </section>}
        </section>}

        {journalEmpty ? <section className={styles.empty}>
          {isTravels ? <Globe2 size={27} strokeWidth={1.4} aria-hidden="true" /> : <Bookmark size={27} strokeWidth={1.4} aria-hidden="true" />}
          <h2>{isTravels ? 'No visits yet' : 'No saved places yet'}</h2>
          <p>{isTravels ? 'Open a place on the map and record a visit to start your travel history.'
            : 'Save a destination from its place panel and add a note about why you want to go.'}</p>
          <button type="button" className={styles.button} onClick={isTravels ? onExplore : onTrails}>
            {isTravels ? 'Explore the map' : 'Take a trail'}
          </button>
        </section> : <>
          <div className={styles.filters} role="group" aria-label={isTravels ? 'Visit filters' : 'Bucket List filters'}>
            <label><span id={`${filterId}-place`}>Place type</span>
              <select aria-labelledby={`${filterId}-place`} value={filters.place} onChange={(event) => set({ filters: {
                ...filters, place: event.target.value as PlaceFilter,
              } })}>
                <option value="all">All places</option><option value="country">Countries</option>
                <option value="city">Cities</option><option value="other">Other places</option>
              </select>
            </label>
            {isTravels ? <label><span id={`${filterId}-date`}>Visit date</span>
              <select aria-labelledby={`${filterId}-date`} value={filters.date} onChange={(event) => set({ filters: {
                ...filters, date: event.target.value as CollectionState['filters']['date'],
              } })}>
                <option value="all">All dates</option><option value="dated">Dated</option><option value="undated">Undated</option>
              </select>
            </label> : <label><span id={`${filterId}-wish`}>Wish</span>
              <select aria-labelledby={`${filterId}-wish`} value={filters.wish} onChange={(event) => set({ filters: {
                ...filters, wish: event.target.value as CollectionState['filters']['wish'],
              } })}>
                <option value="all">All wishes</option><option value="dream">Dream</option><option value="want">Want to visit</option>
              </select>
            </label>}
            <button type="button" className={styles.button} disabled={!mapReady || !mapCount} onClick={onFrame}>
              <Map size={16} aria-hidden="true" /> Show on map
            </button>
          </div>
          {!results.length && <p role="status">No {isTravels ? 'visits' : 'wishes'} match these filters.</p>}
          {isTravels ? [...dateGroups].map(([year, entries]) => <section className={styles.group} key={year ?? 'undated'}>
            <h2>{year ?? 'Undated'}</h2>
            {[...entries].map(([id, group]) => <article key={id}>
              {row(id, group.length === 1 ? visitDateLabel(group[0].date) : `${group.length} visits`, true)}
              {group.length === 1 ? group[0].memory && <p className={styles.note}>{group[0].memory}</p>
                : <details className={styles.memories}>
                  <summary>Dates and memories</summary>
                  <ul>{group.map((visit) => <li key={visit.id}>
                    {visitDateLabel(visit.date)}
                    {visit.memory && <p className={styles.note}>{visit.memory}</p>}
                  </li>)}</ul>
                </details>}
            </article>)}
          </section>) : (['dream', 'want'] as const).map((wish) => {
            const entries = wishes.filter((entry) => entry.wish === wish);
            return entries.length > 0 && <section className={styles.group} key={wish}>
              <h2>{wish === 'dream' ? <Star size={17} aria-hidden="true" /> : <Bookmark size={17} aria-hidden="true" />}
                {wish === 'dream' ? 'Dream' : 'Want to visit'}
              </h2>
              {entries.map(({ placeId, note }) => <article key={placeId}>
                {row(placeId)}
                {visited.has(placeId) && <p className={styles.return}><Check size={14} aria-hidden="true" /> Saved for a return</p>}
                {note && <p className={styles.note}>{note}</p>}
              </article>)}
            </section>;
          })}
          {catalogueStatus === 'error' && <p>Some place details couldn’t load. Your journal records are still available.</p>}
        </>}
      </>}
    </div>
  </section>;
}
