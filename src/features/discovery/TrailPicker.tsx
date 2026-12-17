import { ArrowRight, Route, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { resolveTrail, trails } from '../../data/trails';
import type { TrailPosition } from '../../data/trails';
import styles from './Discovery.module.css';

export default function TrailPicker({ resume, onStart, onClose }: {
  resume?: TrailPosition;
  onStart: (place: TrailPosition) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const recent = resolveTrail(resume);
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected && !document.getElementById('selected-place')?.matches(':focus')) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, []);

  return <dialog ref={dialog} className={styles.picker} aria-labelledby="trail-picker-title"
    onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <div className={styles.pickerHeader}>
      <h2 id="trail-picker-title">Take a trail</h2>
      <button type="button" className="iconButton" aria-label="Close trails" onClick={onClose}><X size={19} /></button>
    </div>
    {recent && resume && <button className={styles.resumeCard} type="button" onClick={() => onStart(resume)}>
      <Route size={18} aria-hidden="true" />
      <span><strong>Resume {recent.trail.title}</strong><small>{recent.stop.name} · Stop {recent.step + 1}</small></span>
      <ArrowRight size={17} aria-hidden="true" />
    </button>}
    <ul className={styles.trailList}>
      {trails.map((trail) => <li key={trail.id}>
        <button type="button" onClick={() => onStart({ trailId: trail.id, step: 0 })}>
          <span>
            <small>{trail.region} · {trail.stops.length} stops</small>
            <strong>{trail.title}</strong>
            <span>{trail.description}</span>
          </span>
          <ArrowRight size={19} aria-hidden="true" />
        </button>
      </li>)}
    </ul>
  </dialog>;
}
