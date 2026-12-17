import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, MapPin, X } from 'lucide-react';
import { useRef } from 'react';
import type { ReactNode, Ref } from 'react';
import { describePlace, formatCoordinates } from '../../data/places';
import type { Place } from '../../data/places';
import styles from './Explore.module.css';

export type SheetSize = 'peek' | 'half' | 'full';
interface Nearby { place: Place; distance: number }

interface Props {
  place: Place;
  countries: Map<string, Place>;
  nearby: Nearby[];
  cities: Place[];
  cityStatus: 'idle' | 'loading' | 'ready' | 'error';
  size: SheetSize;
  panelRef: Ref<HTMLElement>;
  scrollRef: Ref<HTMLDivElement>;
  headingRef: Ref<HTMLHeadingElement>;
  journalAction?: ReactNode;
  story?: ReactNode;
  trailAction?: ReactNode;
  canGoBack: boolean;
  onBack: () => void;
  onClose: () => void;
  onSize: (size: SheetSize) => void;
  onFrame?: () => void;
  onPick: (place: Place) => void;
  onRetry: () => void;
}

export default function PlacePanel({
  place, countries, nearby, cities, cityStatus, size, panelRef, scrollRef,
  headingRef, journalAction, story, trailAction, canGoBack, onBack, onClose, onSize, onFrame, onPick, onRetry,
}: Props) {
  const dragStart = useRef<number>(null);
  const sizeKeys: SheetSize[] = ['peek', 'half', 'full'];
  const index = sizeKeys.indexOf(size);
  const parent = place.city && countries.get(place.city.parent);
  const canExpand = index < sizeKeys.length - 1;
  return <section className={styles.panel} data-sheet={size} ref={panelRef} aria-labelledby="selected-place">
    <div className={styles.sheetHandle} aria-hidden="true"
      onPointerDown={(event) => {
        dragStart.current = event.clientY;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerCancel={() => { dragStart.current = null; }}
      onPointerUp={(event) => {
        if (dragStart.current === null) return;
        const delta = event.clientY - dragStart.current;
        dragStart.current = null;
        if (Math.abs(delta) > 30) onSize(sizeKeys[Math.min(2, Math.max(0, index - Math.sign(delta)))]);
      }}><span /></div>
    <div className={styles.panelHeader}>
      <div className={styles.panelTools}>
        {canGoBack && <button className="iconButton" aria-label="Previous place view" onClick={onBack}><ArrowLeft size={19} /></button>}
        <div className={styles.panelActions}>
          {index > 0 && <button className={`iconButton ${styles.sheetButton}`} aria-label="Collapse place panel"
            onClick={() => onSize(sizeKeys[index - 1])}><ArrowDown size={18} /></button>}
          {canExpand && <button className={`iconButton ${styles.sheetButton}`} aria-label="Expand place panel"
            onClick={() => onSize(sizeKeys[index + 1])}><ArrowUp size={18} /></button>}
          <button className="iconButton" aria-label="Close place details" onClick={onClose}><X size={19} /></button>
        </div>
      </div>
      <div className={styles.placeTitle}>
        <p>{describePlace(place, countries)}</p>
        <h2 id="selected-place" ref={headingRef} tabIndex={-1}>{place.name}</h2>
      </div>
      <div className={styles.placeActions}>
        <span><MapPin size={14} aria-hidden="true" /> {formatCoordinates(place.center)}</span>
        {onFrame && <button className="iconButton" aria-label="Frame on map" title="Frame on map"
          onClick={onFrame}><Crosshair size={18} /></button>}
      </div>
      <div className={styles.panelEntries}>{journalAction}{trailAction}</div>
    </div>
    <div className={styles.panelBody} ref={scrollRef} data-testid="place-panel-scroll">
      {story}
      {parent && <section>
        <h3>Country or territory</h3>
        <button className={styles.placeLink} onClick={() => onPick(parent)}>{parent.name}<ArrowRight size={16} /></button>
      </section>}
      {cities.length > 0 && <section>
        <h3>Explore cities</h3>
        {cities.map((city) => <button className={styles.placeLink} key={city.id} onClick={() => onPick(city)}>
          {city.name}<ArrowRight size={16} />
        </button>)}
      </section>}
      {cityStatus === 'error' && <section>
        <p role="status">Cities couldn’t load.</p><button className={styles.textButton} onClick={onRetry}>Retry cities</button>
      </section>}
      {nearby.length > 0 && <section>
        <h3>Nearby places</h3>
        {nearby.map(({ place: candidate, distance }) =>
          <button className={styles.placeLink} key={candidate.id} onClick={() => onPick(candidate)}>
            {candidate.name}<small>{Math.round(distance).toLocaleString('en')} km</small>
          </button>)}
        <p className={styles.distanceNote}>Straight-line distances between map points.</p>
      </section>}
    </div>
  </section>;
}
