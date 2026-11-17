import type {Task} from '../types';
import {TaskRow} from './TaskRow';

export function TaskList({tasks, onToggle, onEdit, onDelete}: {
  tasks: Task[];
  onToggle: (id: string) => void;
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
}) {
  return <div className="td-list">{tasks.map(t => (
    <TaskRow key={t.id} task={t} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
  ))}</div>;
}
