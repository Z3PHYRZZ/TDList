import {useState} from 'react';
import {motion} from 'motion/react';
import {useReducedMotion} from '../motion/useReducedMotion';
import {dayKey, useCalendar} from '../hooks/useCalendar';
import type {Task} from '../types';

export function CalendarGrid({tasks, onReschedule}: {
  tasks: Task[];
  onReschedule: (id: string, targetDay: number) => void;
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [dragging, setDragging] = useState<string | null>(null);
  const [overDay, setOverDay] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const {weeks, tasksByDay} = useCalendar(tasks, year, month);

  const shift = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear()); setMonth(d.getMonth());
  };

  return (
    <div className="td-cal">
      <div className="td-cal__head">
        <button className="td-chip" aria-label="Previous month" onClick={() => shift(-1)}>‹</button>
        <strong>{new Date(year, month, 1).toLocaleDateString('en', {month: 'long', year: 'numeric'})}</strong>
        <button className="td-chip" aria-label="Next month" onClick={() => shift(1)}>›</button>
      </div>
      <div className="td-cal__weekdays" aria-hidden="true">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => <span key={d}>{d}</span>)}
      </div>
      <div className="td-cal__grid">
        {weeks.flat().map((date, i) => {
          const key = dayKey(date);
          const outside = date.getMonth() !== month;
          const dayTasks = tasksByDay[key] ?? [];
          const isOver = overDay === key && dragging !== null;
          return (
            <motion.div
              key={key}
              layout={!reduced}
              className="td-cal__day"
              data-outside={outside || undefined}
              data-over={isOver || undefined}
              onDragOver={e => { e.preventDefault(); setOverDay(key); }}
              onDrop={e => { e.preventDefault(); if (dragging) onReschedule(dragging, date.getTime()); setDragging(null); setOverDay(null); }}
            >
              <span className="td-cal__num">{date.getDate()}</span>
              {dayTasks.map(t => (
                <motion.div
                  key={t.id}
                  layout={!reduced}
                  draggable
                  onDragStart={() => setDragging(t.id)}
                  onDragEnd={() => { setDragging(null); setOverDay(null); }}
                  className="td-cal__task"
                  data-completed={t.completed || undefined}
                  title={`${t.title} — drag to reschedule`}
                  initial={reduced ? false : {opacity: 0, y: 4}}
                  animate={{opacity: 1, y: 0}}
                >
                  {t.title}
                </motion.div>
              ))}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
