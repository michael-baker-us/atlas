import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import styles from './Journal.module.css';

export default function JournalDialog({ title, busy, onClose, children }: {
  title: string; busy?: boolean; onClose: () => void; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element?.showModal();
    return () => {
      element?.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);

  return <dialog className={styles.dialog} ref={dialog} aria-labelledby={titleId}
    onCancel={(event) => {
      event.preventDefault();
      if (!busy) onClose();
    }}>
    <div className={styles.header}>
      <h2 id={titleId}>{title}</h2>
      <button className="iconButton" type="button" aria-label="Close dialog" disabled={busy} onClick={onClose}>
        <X size={19} aria-hidden="true" />
      </button>
    </div>
    {children}
  </dialog>;
}
