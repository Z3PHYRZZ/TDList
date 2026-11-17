import {CalendarGrid} from '../components/CalendarGrid';
import type {Task} from '../types';

export function CalendarView({tasks, onReschedule}: {
  tasks: Task[];
  onReschedule: (id: string, dueAt: number) => void;
}) {
  return <CalendarGrid tasks={tasks} onReschedule={onReschedule} />;
}
