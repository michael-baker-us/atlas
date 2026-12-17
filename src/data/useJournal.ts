import { useEffect, useRef, useState } from 'react';
import type { Edit, JournalSnapshot } from '../domain/journal';
import type { JournalRepository, UndoReceipt } from './journalRepository';

export interface JournalFeedback {
  message: string;
  undo?: UndoReceipt;
}

export function storageError(error: unknown) {
  const name = error instanceof Error ? error.name : '';
  if (name === 'QuotaExceededError') return 'This browser is out of space for Atlas. Your draft is still available to copy.';
  return 'Atlas couldn’t write to browser storage. Your draft is still available to copy.';
}

export function useJournal(enabled: boolean) {
  const [repository, setRepository] = useState<JournalRepository>();
  const [snapshot, setSnapshot] = useState<JournalSnapshot>();
  const [unavailable, setUnavailable] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [feedback, setFeedback] = useState<JournalFeedback>();
  const askedToPersist = useRef(false);
  const active = enabled || Boolean(repository) || unavailable;

  useEffect(() => {
    if (!active) return;
    let subscribed = true;
    let database: JournalRepository | undefined;
    let unsubscribe: (() => void) | undefined;
    import('./journalRepository').then(({ JournalRepository: Repository }) => {
      if (!subscribed) return;
      database = new Repository();
      const subscription = database.observe().subscribe({
        next: (value) => {
          if (!subscribed) return;
          setRepository(database);
          setUnavailable(false);
          setSnapshot(value);
        },
        error: () => { if (subscribed) setUnavailable(true); },
      });
      unsubscribe = () => subscription.unsubscribe();
    }).catch(() => { if (subscribed) setUnavailable(true); });
    return () => {
      subscribed = false;
      unsubscribe?.();
      database?.close();
    };
  }, [active, attempt]);

  async function edit(placeId: string, change: Edit) {
    if (!repository || unavailable) return false;
    const undo = await repository.edit(placeId, change);
    setFeedback({ message: 'Saved on this device.', undo });
    if (!askedToPersist.current) {
      askedToPersist.current = true;
      void navigator.storage?.persist?.().catch(() => {});
    }
    return true;
  }

  async function undo() {
    const receipt = feedback?.undo;
    if (!repository || !receipt) return;
    setFeedback({ message: 'Undoing change…' });
    try {
      await repository.undo(receipt);
      setFeedback({ message: 'Change undone.' });
    } catch (error) {
      setFeedback({
        message: error instanceof Error && error.message === 'The journal changed after that edit.'
          ? 'The journal changed after that edit. Undo is unavailable.' : storageError(error),
      });
    }
  }

  return {
    repository: unavailable ? undefined : repository, snapshot, unavailable, feedback, edit, undo,
    notify: setFeedback,
    retry: () => { setUnavailable(false); setRepository(undefined); setAttempt((value) => value + 1); },
  };
}
