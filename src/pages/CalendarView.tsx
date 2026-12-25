import {useState} from 'react';
import {CalendarGrid} from '../components/CalendarGrid';
import {dayKey} from '../hooks/useCalendar';
import {PAST_DAY_MESSAGE, isPastDay, startOfToday} from '../lib/dates';
import type {Task} from '../types';
import {Plus} from '../components/icons';

const PRIORITY_NAMES = ['None', 'Low', 'Med', 'High'];

export function CalendarView({tasks, onReschedule, onToggle, onEdit, onAddForDay}: {
  tasks: Task[];
  onReschedule: (id: string, dueAt: number) => void;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onAddForDay: (dayTimestamp: number) => void;
}) {
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const key = dayKey(selectedDate);
  const dayStart = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate()).getTime();
  const past = isPastDay(dayStart);
  const dayTasks = tasks
    .filter(t => t.due_at !== null && dayKey(new Date(t.due_at)) === key)
    .sort((a, b) => (b.priority - a.priority) || ((a.due_at ?? 0) - (b.due_at ?? 0)));

  const defaultDueForDay = () => {
    const base = Math.max(dayStart, startOfToday());
    const due = new Date(base);
    due.setHours(12, 0, 0, 0);
    return due.getTime();
  };

  return (
    <div className="td-calendar-view">
      <CalendarGrid
        tasks={tasks}
        onReschedule={onReschedule}
        selectedKey={key}
        onSelectDay={setSelectedDate}
        onEditTask={onEdit}
      />
      <section className="td-day-panel" aria-label="Tasks for selected day">
        <div className="td-day-panel__head">
          <div>
            <h2>{selectedDate.toLocaleDateString('en', {weekday: 'long', month: 'long', day: 'numeric'})}</h2>
            <span className="td-muted">{dayTasks.length} {dayTasks.length === 1 ? 'task' : 'tasks'} on this day</span>
          </div>
          <button type="button" className="td-primary" disabled={past}
            title={past ? PAST_DAY_MESSAGE : undefined}
            aria-disabled={past}
            onClick={() => onAddForDay(defaultDueForDay())}>
            <Plus size={16} /> Add task
          </button>
        </div>
        {past && <p className="td-muted td-past-note">{PAST_DAY_MESSAGE} Existing tasks are shown below.</p>}
        {dayTasks.length === 0 ? (
          <p className="td-placeholder">No tasks scheduled for this day.</p>
        ) : (
          <ul className="td-day-list">
            {dayTasks.map(t => (
              <li key={t.id} className="td-day-item" data-completed={t.completed || undefined}>
                <label className="td-day-item__check">
                  <input type="checkbox" checked={t.completed} aria-label={`Mark ${t.title} as ${t.completed ? 'incomplete' : 'complete'}`}
                    onChange={() => onToggle(t.id)} />
                </label>
                <button type="button" className="td-day-item__body" onClick={() => onEdit(t)}>
                  <span className="td-day-item__title">{t.title}</span>
                  <span className="td-day-item__meta">
                    {t.due_at ? new Date(t.due_at).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}) : ''}
                    {t.remind_at ? ' · reminder on' : ''}
                  </span>
                </button>
                <span className="td-prio-pill" data-priority={t.priority}>{PRIORITY_NAMES[t.priority]}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
