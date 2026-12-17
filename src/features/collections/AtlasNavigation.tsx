import { Bookmark, Compass, MapPinned } from 'lucide-react';
import type { CollectionView } from '../../domain/collections';
import styles from './Navigation.module.css';

export default function AtlasNavigation({ current, onChange }: {
  current?: CollectionView;
  onChange: (view?: CollectionView) => void;
}) {
  return <nav className={styles.nav} aria-label="Atlas views">
    <button type="button" aria-current={!current ? 'page' : undefined} onClick={() => onChange()}>
      <Compass aria-hidden="true" size={17} /> Explore
    </button>
    <button type="button" aria-current={current === 'travels' ? 'page' : undefined} onClick={() => onChange('travels')}>
      <MapPinned aria-hidden="true" size={17} /> My Travels
    </button>
    <button type="button" aria-current={current === 'bucket-list' ? 'page' : undefined} onClick={() => onChange('bucket-list')}>
      <Bookmark aria-hidden="true" size={17} /> Bucket List
    </button>
  </nav>;
}
