import type {Task} from '../types';

export interface CalendarBucket { [dayKey: string]: Task[] }

/** Local-date key YYYY-MM-DD (not UTC — calendar days are user-local). */
export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Monday-first weeks covering the whole month, including spill days. */
export function monthWeeks(year: number, month: number): Date[][] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7; // 0 = Monday
  const start = new Date(year, month, 1 - offset);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const total = offset + daysInMonth;
  const weeks: Date[][] = [];
  for (let i = 0; i < total; i += 7) {
    const week: Date[] = [];
    for (let j = 0; j < 7; j++) week.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i + j));
    weeks.push(week);
  }
  return weeks;
}

/** Move a task's due date to the target day, keeping its original time of day. */
export function moveDueAt(originalDueAt: number, targetDay: number): number {
  const src = new Date(originalDueAt);
  const dst = new Date(targetDay);
  return new Date(dst.getFullYear(), dst.getMonth(), dst.getDate(), src.getHours(), src.getMinutes(), src.getSeconds(), src.getMilliseconds()).getTime();
}

export interface ReschedulePatch { id: string; due_at: number }

export function useCalendar(tasks: Task[], year: number, month: number) {
  const weeks = monthWeeks(year, month);
  const tasksByDay: CalendarBucket = {};
  for (const t of tasks) {
    if (t.due_at === null) continue;
    const key = dayKey(new Date(t.due_at));
    (tasksByDay[key] ??= []).push(t);
  }
  const moveTask = (id: string, targetDay: number): ReschedulePatch | null => {
    const t = tasks.find(x => x.id === id);
    if (!t || t.due_at === null) return null;
    return {id, due_at: moveDueAt(t.due_at, targetDay)};
  };
  return {weeks, tasksByDay, moveTask};
}
