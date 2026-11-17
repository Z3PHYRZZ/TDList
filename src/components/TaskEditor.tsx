import {useState} from 'react';
import type {CreateTaskInput, Task, UpdateTaskInput} from '../types';
import {Plus, X} from './icons';

export function TaskEditor({initial, onSave, onCancel}: {
  initial?: Task;
  onSave: (input: CreateTaskInput | UpdateTaskInput) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [priority, setPriority] = useState(initial?.priority ?? 0);
  const [due, setDue] = useState(initial?.due_at ? new Date(initial.due_at).toISOString().slice(0, 16) : '');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const due_at = due ? new Date(due).getTime() : null;
    if (initial) onSave({id: initial.id, title, notes, priority: priority as 0 | 1 | 2 | 3, due_at});
    else onSave({title, notes, priority: priority as 0 | 1 | 2 | 3, due_at});
  };

  return (
    <form className="td-editor" onSubmit={submit} aria-label={initial ? 'Edit task' : 'New task'}>
      <div className="td-editor__head">
        <strong>{initial ? 'Edit task' : 'New task'}</strong>
        <button type="button" className="td-row__action" aria-label="Cancel" onClick={onCancel}><X size={16} /></button>
      </div>
      <input aria-label="Title" value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs doing?" required autoFocus />
      <textarea aria-label="Notes" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Notes (optional)" rows={3} />
      <div className="td-editor__row">
        <label>Priority <select aria-label="Priority" value={priority} onChange={e => setPriority(Number(e.target.value) as 0 | 1 | 2 | 3)}>
          <option value={0}>None</option><option value={1}>Low</option><option value={2}>Med</option><option value={3}>High</option>
        </select></label>
        <label>Due <input aria-label="Due date" type="datetime-local" value={due} onChange={e => setDue(e.target.value)} /></label>
      </div>
      <button type="submit" className="td-primary"><Plus size={16} /> {initial ? 'Save' : 'Add task'}</button>
    </form>
  );
}
