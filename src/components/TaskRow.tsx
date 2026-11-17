import {Check, TrashBin, Pencil} from './icons';
import type {Task} from '../types';

const PRIORITY_LABEL = ['None', 'Low', 'Med', 'High'];
const dateFmt = new Intl.DateTimeFormat('en', {month: 'short', day: 'numeric'});

export interface TaskRowProps {
  task: Task;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

export function TaskRow({task, onToggle, onEdit, onDelete}: TaskRowProps) {
  const action = task.completed ? 'incomplete' : 'complete';
  return (
    <div className="td-row" data-completed={task.completed || undefined}>
      <label className="td-row__check">
        <input
          type="checkbox"
          className="td-row__native-check"
          checked={task.completed}
          aria-label={`Mark ${task.title} as ${action}`}
          onChange={() => onToggle(task.id)}
        />
        <span className="td-row__box" aria-hidden="true">{task.completed && <Check size={14} />}</span>
      </label>
      <div className="td-row__body">
        <span className="td-row__title">{task.title}</span>
        <span className="td-row__subtitle">{task.notes}</span>
      </div>
      <span className="td-row__meta" aria-label={`Priority ${PRIORITY_LABEL[task.priority]}`}>
        {PRIORITY_LABEL[task.priority]}
      </span>
      {task.due_at !== null && (
        <span className="td-row__due">{dateFmt.format(new Date(task.due_at))}</span>
      )}
      <button className="td-row__action" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}>
        <Pencil size={16} />
      </button>
      <button className="td-row__action" aria-label={`Delete ${task.title}`} onClick={() => onDelete(task.id)}>
        <TrashBin size={16} />
      </button>
    </div>
  );
}
