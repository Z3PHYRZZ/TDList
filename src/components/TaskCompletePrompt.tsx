import {Dialog} from '@animate-ui/react/primitives/radix-ui/dialog';
import type {Task} from '../types';
import {BellRing, Check, X} from './icons';

const PRIORITY_NAMES = ['None', 'Low', 'Medium', 'High'];

export function TaskCompletePrompt({task, onClose, onComplete}: {
  task: Task | null;
  onClose: () => void;
  onComplete: (id: string) => Promise<void> | void;
}) {
  return (
    <Dialog.Root open={task !== null} onOpenChange={open => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="td-overlay" />
        <Dialog.Content className="td-dialog" aria-label="Task reminder">
          {task && (
            <div className="td-panel td-complete-prompt">
              <div className="td-editor__head">
                <span className="td-prompt-badge"><BellRing size={16} /> Task reminder</span>
                <button type="button" className="td-row__action" aria-label="Dismiss reminder" onClick={onClose}><X size={16} /></button>
              </div>
              <h2 className="td-prompt-title">{task.title}</h2>
              <div className="td-prompt-meta">
                <span className="td-prio-pill" data-priority={task.priority}>Priority: {PRIORITY_NAMES[task.priority]}</span>
                {task.due_at && <span className="td-muted">{new Date(task.due_at).toLocaleString([], {month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'})}</span>}
              </div>
              {task.notes && <p className="td-muted td-prompt-notes">{task.notes}</p>}
              <p className="td-prompt-question">Do you want to mark this task as complete?</p>
              <div className="td-prompt-actions">
                <button type="button" className="td-primary" onClick={() => { void onComplete(task.id); onClose(); }}>
                  <Check size={16} /> Yes, mark complete
                </button>
                <button type="button" className="td-chip" onClick={onClose}>Not yet</button>
              </div>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
