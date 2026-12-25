import {useEffect, useRef, useState} from 'react';
import {animateEditorFields} from '../motion/animeAnimations';
import {PAST_DAY_MESSAGE, defaultDueTimestamp, isPastDay, startOfToday, toLocalInputValue} from '../lib/dates';
import {appRepo} from '../data/appRepo';
import type {Attachment, CreateTaskInput, Task, UpdateTaskInput} from '../types';
import {Plus, X} from './icons';
import {AttachmentPicker, type PendingFile} from './AttachmentPicker';

export function TaskEditor({initial, defaultDueAt, onSave, onCancel}: {
  initial?: Task;
  defaultDueAt?: number;
  onSave: (input: CreateTaskInput | UpdateTaskInput, pendingFiles: PendingFile[]) => Promise<boolean> | boolean;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [priority, setPriority] = useState(initial?.priority ?? 0);
  const initialDue = initial?.due_at ?? defaultDueAt ?? defaultDueTimestamp();
  const [due, setDue] = useState(toLocalInputValue(initialDue));
  const [remindEnabled, setRemindEnabled] = useState(initial ? initial.remind_at !== null : true);
  const [remind, setRemind] = useState(toLocalInputValue(initial?.remind_at ?? initialDue));
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [savedAtts, setSavedAtts] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  const reloadSaved = () => {
    if (!initial) return;
    void appRepo.listAttachments(initial.id).then(setSavedAtts).catch(() => {});
  };

  useEffect(() => { reloadSaved(); }, [initial?.id]);

  useEffect(() => {
    const el = formRef.current;
    if (!el) return;
    return animateEditorFields(el);
  }, []);

  const minDueInput = `${toLocalInputValue(startOfToday()).slice(0, 10)}T00:00`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) { setError('Task title is required.'); return; }
    const due_at = due ? new Date(due).getTime() : defaultDueTimestamp();
    if (!Number.isFinite(due_at) || isPastDay(due_at)) {
      setError(PAST_DAY_MESSAGE);
      return;
    }
    const remind_at = remindEnabled && remind ? new Date(remind).getTime() : null;
    if (remind_at !== null && (!Number.isFinite(remind_at) || isPastDay(remind_at))) {
      setError('Reminder cannot be set on a previous day.');
      return;
    }
    setSaving(true);
    try {
      const ok = await onSave(
        initial
          ? {id: initial.id, title: title.trim(), notes, priority: priority as 0 | 1 | 2 | 3, due_at, remind_at}
          : {title: title.trim(), notes, priority: priority as 0 | 1 | 2 | 3, due_at, remind_at},
        pending,
      );
      if (!ok) setSaving(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  };

  return (
    <form ref={formRef} className="td-editor" onSubmit={e => void submit(e)} aria-label={initial ? 'Edit task' : 'New task'} noValidate>
      <div className="td-editor__head">
        <strong>{initial ? 'Edit task' : 'New task'}</strong>
        <button type="button" className="td-row__action" aria-label="Cancel" onClick={onCancel}><X size={16} /></button>
      </div>
      <input aria-label="Title" value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs doing?" required autoFocus />
      <textarea aria-label="Notes" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes (optional)" rows={2} />
      <div className="td-editor__row">
        <label>Priority
          <select aria-label="Priority" value={priority} onChange={e => setPriority(Number(e.target.value) as 0 | 1 | 2 | 3)}>
            <option value={0}>None</option><option value={1}>Low</option><option value={2}>Med</option><option value={3}>High</option>
          </select>
        </label>
        <label>Due
          <input aria-label="Due date" type="datetime-local" min={minDueInput} value={due}
            onChange={e => {
              setDue(e.target.value);
              if (remindEnabled && !initial) setRemind(e.target.value);
            }} required />
        </label>
      </div>
      <div className="td-remind-block">
        <label className="td-remind-toggle">
          <input type="checkbox" checked={remindEnabled} onChange={e => {
            const on = e.target.checked;
            setRemindEnabled(on);
            if (on && (!remind || remind < minDueInput)) setRemind(due || toLocalInputValue(defaultDueTimestamp()));
          }} />
          <span>Remind me with a notification</span>
        </label>
        {remindEnabled && (
          <label className="td-remind-when">Reminder time
            <input type="datetime-local" aria-label="Reminder time" min={minDueInput} value={remind}
              onChange={e => setRemind(e.target.value)} required />
          </label>
        )}
      </div>
      <AttachmentPicker taskId={initial?.id} pending={pending} onPendingChange={setPending} saved={savedAtts} onSavedChange={reloadSaved} />
      {error && <div className="td-error" role="alert">{error}</div>}
      <button type="submit" className="td-primary" disabled={saving}>
        <Plus size={16} /> {saving ? 'Saving…' : initial ? 'Save' : 'Add task'}
      </button>
    </form>
  );
}
