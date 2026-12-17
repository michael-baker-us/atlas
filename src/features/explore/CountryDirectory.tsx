import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { filterPlaces } from '../../data/places';
import type { Place } from '../../data/places';
import styles from './Directory.module.css';

interface Props {
  places: Place[];
  activeId: string | null;
  onPick: (place: Place) => void;
  onClose: () => void;
}

export default function CountryDirectory({ places, activeId, onPick, onClose }: Props) {
  const [query, setQuery] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const matches = filterPlaces(places, query);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    input.current?.focus();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="directory-title"
      onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <div className={styles.header}>
        <h2 id="directory-title">Countries &amp; territories</h2>
        <button type="button" className="iconButton" aria-label="Close directory" onClick={onClose}><X size={18} /></button>
      </div>
      <div className={styles.filter}>
        <Search size={17} aria-hidden="true" />
        <input ref={input} type="search" aria-label="Filter countries and territories"
          placeholder="Filter by name" value={query} onChange={(event) => setQuery(event.target.value)} />
      </div>
      <p className={styles.count} role="status">{matches.length} {matches.length === 1 ? 'place' : 'places'}</p>
      <ul className={styles.list}>
        {matches.map((place) => (
          <li key={place.id}>
            <button type="button" aria-current={activeId === place.id ? 'true' : undefined}
              onClick={() => onPick(place)}>
              <span>{place.name}</span><span className={styles.continent}>{place.continent}</span>
            </button>
          </li>
        ))}
      </ul>
    </dialog>
  );
}
