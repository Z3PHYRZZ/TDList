import {useState} from 'react';
import {dayKey, useCalendar} from '../hooks/useCalendar';
import {PAST_DAY_MESSAGE, isPastDay} from '../lib/dates';
import type {Task} from '../types';

export function CalendarGrid({tasks, onReschedule, selectedKey, onSelectDay, onEditTask}: {
  tasks: Task[];
  onReschedule: (id: string, targetDay: number) => void;
  selectedKey: string;
  onSelectDay: (date: Date) => void;
  onEditTask: (task: Task) => void;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [dragging, setDragging] = useState<string | null>(null);
  const [overDay, setOverDay] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const {weeks, tasksByDay} = useCalendar(tasks, year, month);

  const shift = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear()); setMonth(d.getMonth());
  };

  const goToday = () => {
    setYear(now.getFullYear()); setMonth(now.getMonth());
    onSelectDay(now);
  };

  const MAX_PILLS = 4;

  return (
    <div className="td-cal">
      <div className="td-cal__head">
        <button className="td-chip" aria-label="Previous month" onClick={() => shift(-1)}>‹</button>
        <strong>{new Date(year, month, 1).toLocaleDateString('en', {month: 'long', year: 'numeric'})}</strong>
        <button className="td-chip" aria-label="Next month" onClick={() => shift(1)}>›</button>
      </div>
      <div className="td-cal__legend">
        <span><i className="td-legend-dot" data-priority="3" />High</span>
        <span><i className="td-legend-dot" data-priority="2" />Med</span>
        <span><i className="td-legend-dot" data-priority="1" />Low</span>
        <span><i className="td-legend-dot" data-priority="0" />None</span>
        <button type="button" className="td-cal__today-btn" onClick={goToday}>Today</button>
      </div>
      <div className="td-cal__weekdays" aria-hidden="true">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <span key={d}>{d}</span>)}
      </div>
      <div className="td-cal__grid">
        {weeks.flat().map(date => {
          const key = dayKey(date);
          const outside = date.getMonth() !== month;
          const past = isPastDay(date.getTime());
          const dayTasks = tasksByDay[key] ?? [];
          const isOver = overDay === key && dragging !== null && !past;
          const shown = dayTasks.slice(0, MAX_PILLS);
          return (
            <div
              key={key}
              className="td-cal__day"
              data-outside={outside || undefined}
              data-past={past || undefined}
              data-selected={selectedKey === key || undefined}
              data-over={isOver || undefined}
              onClick={() => onSelectDay(date)}
              onDragOver={e => { e.preventDefault(); setOverDay(key); }}
              onDrop={e => {
                e.preventDefault();
                if (dragging) {
                  if (isPastDay(date.getTime())) setMessage(PAST_DAY_MESSAGE);
                  else { onReschedule(dragging, date.getTime()); setMessage(null); }
                }
                setDragging(null); setOverDay(null);
              }}
            >
              <button type="button" className="td-cal__num" aria-label={`Select ${key} (${dayTasks.length} tasks)`}
                onClick={e => { e.stopPropagation(); onSelectDay(date); }}>
                {date.getDate()}
              </button>
              <div className="td-cal__pills">
                {shown.map(t => (
                  <button
                    key={t.id}
                    type="button"
                    draggable
                    onDragStart={() => setDragging(t.id)}
                    onDragEnd={() => { setDragging(null); setOverDay(null); }}
                    className="td-cal__task"
                    data-priority={t.priority}
                    data-completed={t.completed || undefined}
                    title={`${t.title} - tap to edit, drag to reschedule`}
                    onClick={e => { e.stopPropagation(); onEditTask(t); }}
                  >
                    {t.title}
                  </button>
                ))}
                {dayTasks.length > MAX_PILLS && (
                  <span className="td-cal__more">+{dayTasks.length - MAX_PILLS} more</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {message && <div className="td-error" role="alert">{message}</div>}
    </div>
  );
}
