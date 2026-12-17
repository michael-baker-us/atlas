import { Download, Upload } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { JournalRepository } from '../../data/journalRepository';
import type { JournalBackup, JournalSnapshot } from '../../domain/journal';
import JournalDialog from './JournalDialog';
import styles from './Journal.module.css';

interface Props {
  repository?: JournalRepository;
  snapshot?: JournalSnapshot;
  unavailable: boolean;
  knownPlace: (id: string) => boolean;
  catalogueReady: boolean;
  onRetry: () => void;
  onRestored: () => void;
  onClose: () => void;
}

interface Review {
  name: string;
  backup: JournalBackup;
  revision: string;
  currentVisits: number;
  currentPreferences: number;
}

function recordCounts(visits: number, preferences: number) {
  return `${visits} ${visits === 1 ? 'visit' : 'visits'} · ${preferences} place ${preferences === 1 ? 'record' : 'records'}`;
}

export default function BackupDialog({
  repository, snapshot, unavailable, knownPlace, catalogueReady, onRetry, onRestored, onClose,
}: Props) {
  const [review, setReview] = useState<Review>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [persistent, setPersistent] = useState<boolean>();
  const input = useRef<HTMLInputElement>(null);
  const previewHeading = useRef<HTMLHeadingElement>(null);
  const uncertainIds = review ? [...new Set([
    ...review.backup.visits.map(({ placeId }) => placeId),
    ...review.backup.preferences.map(({ placeId }) => placeId),
  ])].filter((id) => !knownPlace(id)) : [];

  useEffect(() => {
    let active = true;
    void navigator.storage?.persisted?.().then((value) => { if (active) setPersistent(value); }).catch(() => {});
    return () => { active = false; };
  }, []);

  useLayoutEffect(() => {
    if (review) previewHeading.current?.focus();
  }, [review]);

  async function download() {
    if (!repository) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const records = await repository.snapshot();
      const { makeBackup, maximumBackupBytes } = await import('../../data/journalFormat');
      const now = new Date().toISOString();
      const backup = new Blob([JSON.stringify(makeBackup(records, now), null, 2) + '\n'], { type: 'application/json' });
      const url = URL.createObjectURL(backup);
      const link = document.createElement('a');
      link.href = url;
      link.download = `atlas-journal-${now.slice(0, 10)}.json`;
      document.body.append(link);
      link.click();
      link.remove();
      // Give browsers time to hand the blob to their download subsystem.
      window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
      setMessage(backup.size > maximumBackupBytes
        ? 'Backup prepared. This file exceeds the size limit for a one-file restore.'
        : 'Backup prepared. Check your downloads folder.');
      try {
        await repository.markExport(now);
      } catch {
        setMessage('Backup prepared. Atlas couldn’t record the export time on this device.');
      }
    } catch {
      setError('Atlas couldn’t prepare a backup. Try again before changing devices.');
    } finally {
      setBusy(false);
    }
  }

  async function openFile(file: File) {
    if (!repository) return;
    setBusy(true);
    setError('');
    setMessage('');
    setReview(undefined);
    try {
      const { maximumBackupBytes, parseBackup } = await import('../../data/journalFormat');
      if (file.size > maximumBackupBytes) throw new Error('Choose an Atlas JSON backup that is 32 MiB or smaller.');
      const backup = parseBackup(await file.text());
      const current = await repository.snapshot();
      setReview({
        name: file.name, backup, revision: current.revision,
        currentVisits: current.visits.length, currentPreferences: current.preferences.length,
      });
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Atlas couldn’t read this file.');
    } finally {
      setBusy(false);
    }
  }

  async function restore() {
    if (!repository || !review) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await repository.replace(review.backup, review.revision);
      setReview(undefined);
      setMessage('Journal restored on this device.');
      onRestored();
    } catch (issue) {
      if (issue instanceof Error && issue.message === 'The journal changed after the preview.') {
        setError('The journal changed after the preview. Choose the file again to review the current records.');
        setReview(undefined);
      } else {
        setError('Your current journal is intact. Atlas couldn’t write the restored records to browser storage.');
      }
    } finally {
      setBusy(false);
    }
  }

  return <JournalDialog title="Journal backups" busy={busy} onClose={onClose}>
    <p className={styles.intro}>Your visits, wishes, and notes stay in this browser profile. Atlas sends no journal data to the host. Export before clearing site data or switching browsers, devices, or addresses.</p>
    <div className={styles.callout}>
      <p>Backups contain readable notes and memories. Keep a copy somewhere you trust. To move a journal, open Atlas in the new browser and choose that backup file.</p>
      <p>{persistent === true ? 'This browser has granted persistent storage.' : 'Keep a backup in case browser storage is cleared.'}
        {snapshot?.lastExportAt && <> Last export prepared {new Intl.DateTimeFormat(undefined, {
          dateStyle: 'medium', timeStyle: 'short',
        }).format(new Date(snapshot.lastExportAt))}.</>}
      </p>
    </div>
    {unavailable && <p role="alert" className={styles.error}>Browser storage is unavailable.</p>}
    {unavailable && <button type="button" className={styles.button} onClick={onRetry}>Retry storage</button>}
    <div className={styles.actions}>
      <button type="button" className={styles.primary} disabled={!repository || busy} onClick={() => void download()}>
        <Download size={17} aria-hidden="true" /> {review ? 'Download current backup' : 'Download backup'}
      </button>
      <button type="button" className={styles.button} disabled={!repository || busy} onClick={() => input.current?.click()}>
        <Upload size={17} aria-hidden="true" /> Choose backup file
      </button>
      <input ref={input} type="file" accept=".json,application/json" aria-label="Atlas backup file" hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void openFile(file);
        }} />
    </div>

    {review && <section className={styles.preview} aria-labelledby="restore-preview">
      <h3 id="restore-preview" tabIndex={-1} ref={previewHeading}>Restore preview</h3>
      <p className={styles.filename}>{review.name}</p>
      <dl>
        <dt>Current journal</dt><dd>{recordCounts(review.currentVisits, review.currentPreferences)}</dd>
        <dt>Backup</dt><dd>{recordCounts(review.backup.visits.length, review.backup.preferences.length)}</dd>
      </dl>
      {uncertainIds.length > 0 && <p>
        {catalogueReady ? 'Unresolved places' : 'Places Atlas could not verify'} ({uncertainIds.length}).
        Atlas will restore their original IDs and notes and include them in future backups.
        <span className={styles.filename}>{uncertainIds.slice(0, 5).join(', ')}{uncertainIds.length > 5 ? ', …' : ''}</span>
      </p>}
      <p>Replacing this journal will remove all current visits, wishes, and notes from this browser.</p>
      <div className={styles.actions}>
        <button type="button" className={styles.button} disabled={busy} onClick={() => setReview(undefined)}>Cancel restore</button>
        <button type="button" className={styles.danger} disabled={!repository || busy} onClick={() => void restore()}>Replace journal</button>
      </div>
    </section>}
    {error && <p className={styles.error} role="alert">{error}</p>}
    {message && <p role="status" className={styles.success}>{message}</p>}
  </JournalDialog>;
}
