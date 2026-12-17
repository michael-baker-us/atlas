import { Bookmark, Check, Circle, Star } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { storageError } from '../../data/useJournal';
import type { JournalFeedback as Feedback } from '../../data/useJournal';
import { noteLimit, statusLabel, validVisitDate, visitDateLabel } from '../../domain/journal';
import type { Edit, PlaceJournal, Visit, VisitDate } from '../../domain/journal';
import type { Place } from '../../data/places';
import JournalDialog from './JournalDialog';
import JournalFeedback from './JournalFeedback';
import styles from './Journal.module.css';

interface Props {
  place: Place;
  journal: PlaceJournal;
  ready: boolean;
  unavailable: boolean;
  feedback?: Feedback;
  onEdit: (edit: Edit) => Promise<boolean>;
  onUndo: () => void;
  onRetry: () => void;
  onClose: () => void;
}

export default function TravelDialog({
  place, journal, ready, unavailable, feedback, onEdit, onUndo, onRetry, onClose,
}: Props) {
  const [draft, setDraft] = useState<string>();
  const [editing, setEditing] = useState<Visit | 'new'>();
  const [removing, setRemoving] = useState<Visit>();
  const [precision, setPrecision] = useState<'none' | 'year' | 'day'>('none');
  const [date, setDate] = useState('');
  const [memory, setMemory] = useState('');
  const [keepWish, setKeepWish] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const editor = useRef<HTMLFormElement>(null);
  const removePrompt = useRef<HTMLDivElement>(null);
  const errorMessage = useRef<HTMLParagraphElement>(null);
  const note = draft ?? journal.preference?.note ?? '';
  const visited = journal.visits.length > 0;
  const wish = journal.preference?.wish;
  const disabled = busy || !ready;

  useEffect(() => {
    if (error) errorMessage.current?.scrollIntoView({ block: 'nearest' });
  }, [error]);

  function openEditor(visit: Visit | 'new') {
    setEditing(visit);
    setRemoving(undefined);
    setPrecision(visit === 'new' ? 'none' : visit.date?.precision ?? 'none');
    setDate(visit === 'new' ? '' : visit.date?.value ?? '');
    setMemory(visit === 'new' ? '' : visit.memory);
    setKeepWish(false);
    setError('');
    requestAnimationFrame(() => {
      editor.current?.scrollIntoView({ block: 'nearest' });
      editor.current?.querySelector('select')?.focus();
    });
  }

  async function save(change: Edit, done?: () => void) {
    setBusy(true);
    setError('');
    try {
      if (!await onEdit(change)) {
        setError('Browser storage is unavailable. Your draft is still available to copy.');
        return;
      }
      if ('note' in change && change.note !== undefined) setDraft(undefined);
      done?.();
    } catch (issue) {
      setError(storageError(issue));
    } finally {
      setBusy(false);
    }
  }

  function saveVisit() {
    const visitDate: VisitDate = precision === 'none' ? null : { precision, value: date };
    if (!validVisitDate(visitDate)) {
      setError('Enter a valid calendar date or choose Date unknown.');
      return;
    }
    if (!editing) return;
    void save(editing === 'new'
      ? { type: 'add-visit', date: visitDate, memory, keepWish, note: draft }
      : { type: 'edit-visit', id: editing.id, date: visitDate, memory }, () => setEditing(undefined));
  }

  return <JournalDialog title={`Travel journal · ${place.name}`} busy={busy} onClose={onClose}>
    <p className={styles.intro}>{ready ? statusLabel(journal) : unavailable ? 'Journal unavailable' : 'Opening browser storage…'}</p>

    {unavailable && <div className={styles.callout}>
      <p role="alert">Browser storage is unavailable. You can still explore the map.</p>
      <button className={styles.button} type="button" onClick={onRetry}>Retry storage</button>
    </div>}

    <fieldset className={styles.statuses} disabled={disabled}>
      <legend>Travel status</legend>
      <button type="button" className={styles.button} disabled={visited && !wish}
        onClick={() => void save({ type: 'wish', wish: null, note: draft })}>
        <Circle size={17} aria-hidden="true" /> {visited ? 'Clear wish' : 'Unexplored'}
      </button>
      <button type="button" className={styles.button} data-tone="visited" onClick={() => openEditor('new')}>
        <Check size={17} aria-hidden="true" /> {visited ? 'Add another visit' : 'Mark visited'}
      </button>
      <button type="button" className={styles.button} data-tone="want" aria-pressed={wish === 'want'}
        onClick={() => void save({ type: 'wish', wish: 'want', note: draft })}>
        <Bookmark size={17} aria-hidden="true" /> {visited ? 'Want to return' : 'Want to visit'}
      </button>
      <button type="button" className={styles.button} data-tone="dream" aria-pressed={wish === 'dream'}
        onClick={() => void save({ type: 'wish', wish: 'dream', note: draft })}>
        <Star size={17} aria-hidden="true" /> {visited ? 'Dream return' : 'Dream'}
      </button>
    </fieldset>
    {error && <p className={styles.error} role="alert" ref={errorMessage}>{error}</p>}
    {!error && !busy && feedback && <JournalFeedback feedback={feedback} onUndo={onUndo} />}

    {editing && <form ref={editor} className={styles.form} onSubmit={(event) => { event.preventDefault(); saveVisit(); }}>
      <h3>{editing === 'new' ? 'Record a visit' : 'Edit visit'}</h3>
      <label>Date precision
        <select value={precision} onChange={(event) => {
          setPrecision(event.target.value as typeof precision);
          setDate('');
        }}>
          <option value="none">Date unknown</option><option value="year">Year only</option><option value="day">Exact day</option>
        </select>
      </label>
      {precision !== 'none' && <label>{precision === 'year' ? 'Visit year' : 'Visit day'}
        <input type={precision === 'year' ? 'text' : 'date'} value={date}
          inputMode={precision === 'year' ? 'numeric' : undefined} maxLength={4} required
          onChange={(event) => setDate(event.target.value)} />
      </label>}
      <label>Visit memory<textarea maxLength={noteLimit} rows={3} value={memory}
        onChange={(event) => setMemory(event.target.value)} /></label>
      {editing === 'new' && wish && <label className={styles.checkbox}>
        <input type="checkbox" checked={keepWish} onChange={(event) => setKeepWish(event.target.checked)} /> Keep my existing wish
      </label>}
      <div className={styles.actions}>
        <button className={styles.primary} type="submit" disabled={disabled}>Save visit</button>
        <button className={styles.button} type="button" disabled={busy} onClick={() => { setEditing(undefined); setError(''); }}>Cancel visit</button>
      </div>
    </form>}

    <form className={styles.form} onSubmit={(event) => { event.preventDefault(); void save({ type: 'note', note }); }}>
      <label>Private place note<textarea placeholder="What makes this place worth remembering?" value={note}
        maxLength={noteLimit} rows={3} onChange={(event) => setDraft(event.target.value)} /></label>
      <button className={styles.button} type="submit" disabled={disabled || draft === undefined}>Save note</button>
    </form>

    {journal.visits.length > 0 && <section className={styles.visits} aria-label="Visits to this place">
      <h3>Visits</h3>
      {[...journal.visits].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((visit) => <article key={visit.id}>
        <h4>{visitDateLabel(visit.date)}</h4>
        {visit.memory && <p className={styles.memory}>{visit.memory}</p>}
        <div className={styles.actions}>
          <button type="button" className={styles.button} disabled={disabled} onClick={() => openEditor(visit)}>Edit visit</button>
          <button type="button" className={styles.button} disabled={disabled} onClick={() => {
            setRemoving(visit);
            setEditing(undefined);
            requestAnimationFrame(() => {
              removePrompt.current?.scrollIntoView({ block: 'nearest' });
              removePrompt.current?.querySelector('button')?.focus();
            });
          }}>Remove visit</button>
        </div>
      </article>)}
    </section>}

    {removing && <div className={styles.callout} ref={removePrompt}>
      <p>Remove the visit recorded as “{visitDateLabel(removing.date)}”? You can undo this change.</p>
      <div className={styles.actions}>
        <button type="button" className={styles.button} disabled={busy} onClick={() => setRemoving(undefined)}>Keep visit</button>
        <button type="button" className={styles.danger} disabled={disabled}
          onClick={() => void save({ type: 'remove-visit', id: removing.id }, () => setRemoving(undefined))}>Confirm removal</button>
      </div>
    </div>}
  </JournalDialog>;
}
