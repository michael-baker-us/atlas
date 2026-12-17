import { Globe2, MapPin, Search, X } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import type { Ref } from 'react';
import { describePlace } from '../../data/places';
import type { Place } from '../../data/places';
import styles from './Explore.module.css';

interface Props {
  inputRef: Ref<HTMLInputElement>;
  search: (query: string) => Place[];
  countries: Map<string, Place>;
  cityStatus: 'idle' | 'loading' | 'ready' | 'error';
  onActivate: () => void;
  onRetry: () => void;
  onPick: (place: Place) => void;
  onDirectory: () => void;
}

export default function PlaceSearch({
  inputRef, search, countries, cityStatus, onActivate, onRetry, onPick, onDirectory,
}: Props) {
  const listId = useId();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const matches = useMemo(() => search(query), [search, query]);
  const showing = open && Boolean(query.trim());
  const active = matches[cursor];

  function select(place: Place) {
    setOpen(false);
    setQuery('');
    setCursor(-1);
    onPick(place);
  }

  return <div className={styles.search} onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <div className={styles.searchField}>
      <Search size={18} aria-hidden="true" />
      <input ref={inputRef} type="text" role="combobox" aria-label="Search countries and cities"
        aria-autocomplete="list" aria-expanded={showing} aria-controls={showing ? listId : undefined}
        aria-activedescendant={showing && active ? `${listId}-${active.id}` : undefined}
        autoComplete="off" placeholder="Search countries and cities" value={query}
        onFocus={() => { onActivate(); setOpen(true); }}
        onChange={(event) => { setQuery(event.target.value); setOpen(true); setCursor(-1); }}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if (event.key === 'Escape' && showing) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
            setCursor(-1);
          } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            if (matches.length === 0) return;
            event.preventDefault();
            setOpen(true);
            const next = event.key === 'ArrowDown'
              ? (cursor + 1) % matches.length : (cursor < 0 ? matches.length - 1 : (cursor - 1 + matches.length) % matches.length);
            setCursor(next);
            requestAnimationFrame(() => document.getElementById(`${listId}-${matches[next].id}`)
              ?.scrollIntoView({ block: 'nearest' }));
          } else if (event.key === 'Enter' && showing && (active || matches[0])) {
            event.preventDefault();
            select(active ?? matches[0]);
          }
        }} />
      {query && <button type="button" className="iconButton" aria-label="Clear search" onClick={(event) => {
        event.currentTarget.parentElement?.querySelector('input')?.focus();
        setQuery('');
        setCursor(-1);
      }}><X size={16} /></button>}
    </div>
    {showing && <div className={styles.searchResults} tabIndex={matches.length ? 0 : undefined}
      role="region" aria-label="Place suggestions">
      <ul id={listId} role="listbox" aria-label="Search results">
        {matches.map((place, index) => <li key={place.id} id={`${listId}-${place.id}`} role="option"
          aria-selected={cursor === index} onMouseDown={(event) => event.preventDefault()} onClick={() => select(place)}>
          {place.city ? <MapPin size={17} aria-hidden="true" /> : <Globe2 size={17} aria-hidden="true" />}
          <span><strong>{place.name}</strong><small>{describePlace(place, countries)}</small></span>
        </li>)}
      </ul>
      <p role="status" className={matches.length && cityStatus === 'ready' ? 'visuallyHidden' : styles.searchStatus}>
        {cityStatus === 'loading' ? 'Loading cities…' : cityStatus === 'error' ? 'City results are unavailable.' :
          matches.length ? `${matches.length} results shown` : 'No matching places. The city index covers selected cities.'}
      </p>
      {cityStatus === 'error' && <button className={styles.textButton} onClick={onRetry}>Retry cities</button>}
      {!matches.length && <button className={styles.textButton} onClick={() => {
        setOpen(false);
        onDirectory();
      }}>Browse country directory</button>}
    </div>}
  </div>;
}
