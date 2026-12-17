import { ArrowLeft, ArrowRight, Check, Route } from 'lucide-react';
import type { Trail, TrailPosition } from '../../data/trails';
import styles from './Discovery.module.css';

interface Props {
  trail: Trail;
  step: number;
  onGo: (position: TrailPosition) => void;
  onFinish: () => void;
}

export function TrailNavigator({ trail, step, onGo, onFinish }: Props) {
  const previous = trail.stops[step - 1];
  const next = trail.stops[step + 1];
  return <nav className={styles.navigator} aria-label={`${trail.title} stops`}>
    <div className={styles.trailContext}>
      <Route size={15} aria-hidden="true" />
      <span>{trail.title}</span>
      <small>Stop {step + 1} of {trail.stops.length}</small>
    </div>
    <div className={styles.stepActions}>
      <button className={styles.stepButton} type="button" disabled={!previous}
        aria-label={previous ? `Previous stop · ${previous.name}` : 'Previous stop'}
        onClick={() => onGo({ trailId: trail.id, step: step - 1 })}>
        <ArrowLeft size={16} aria-hidden="true" /> <span className={styles.previousText}>Previous</span>
      </button>
      {next ? <button className={styles.stepButton} type="button" aria-label={`Next stop · ${next.name}`}
        onClick={() => onGo({ trailId: trail.id, step: step + 1 })}>
        {next.name} <ArrowRight size={16} aria-hidden="true" />
      </button> : <button className={styles.stepButton} type="button" onClick={onFinish}>
        Finish trail <Check size={16} aria-hidden="true" />
      </button>}
    </div>
  </nav>;
}
