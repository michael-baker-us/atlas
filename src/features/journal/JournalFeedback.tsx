import { X } from 'lucide-react';
import type { JournalFeedback as Feedback } from '../../data/useJournal';
import styles from './Journal.module.css';

export default function JournalFeedback({ feedback, onUndo, onDismiss, floating }: {
  feedback: Feedback; onUndo: () => void; onDismiss?: () => void; floating?: boolean;
}) {
  return <div className={floating ? styles.toast : styles.feedback}>
    <span role="status">{feedback.message}</span>
    {feedback.undo && <button type="button" className={styles.button} onClick={onUndo}>Undo</button>}
    {onDismiss && <button type="button" className="iconButton" aria-label="Dismiss message" onClick={onDismiss}>
      <X size={17} aria-hidden="true" />
    </button>}
  </div>;
}
