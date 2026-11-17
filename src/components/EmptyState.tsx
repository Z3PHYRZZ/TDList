import {CalendarDays, Plus} from './icons';

export function EmptyState({onCreate}: {onCreate: () => void}) {
  return (
    <div className="td-empty">
      <CalendarDays size={32} />
      <strong>No tasks yet</strong>
      <span>Add your first task to get started.</span>
      <button className="td-primary" onClick={onCreate}><Plus size={16} /> Add task</button>
    </div>
  );
}
