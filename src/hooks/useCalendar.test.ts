import {describe, expect, it} from 'vitest';
import {useCalendar, dayKey, moveDueAt, monthWeeks} from './useCalendar';
import type {Task} from '../types';

const task = (over: Partial<Task>): Task => ({
  id: 'x', title: 'Task', notes: '', due_at: null, priority: 0, tags: [],
  completed: false, completed_at: null, recurrence: null,
  created_at: 1, updated_at: 1, sort_order: 0, ...over,
});

describe('calendar math', () => {
  it('dayKey formats a local date as YYYY-MM-DD', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
  });

  it('monthWeeks covers the full month with Monday-first weeks', () => {
    const weeks = monthWeeks(2026, 0); // Jan 2026 starts Thursday
    expect(weeks.length).toBe(5);
    expect(weeks[0][0].getDate()).toBe(29); // Dec 29 2025 (Monday)
    expect(weeks[0][0].getMonth()).toBe(11);
    const last = weeks.flat().filter(d => d.getMonth() === 0);
    expect(last.at(-1)?.getDate()).toBe(31);
  });

  it('buckets tasks by local due date', () => {
    const tasks = [
      task({id: 'a', due_at: new Date(2026, 0, 5, 9).getTime()}),
      task({id: 'b', due_at: new Date(2026, 0, 5, 15).getTime()}),
      task({id: 'c', due_at: new Date(2026, 0, 6, 9).getTime()}),
    ];
    const {tasksByDay} = useCalendar(tasks, 2026, 0);
    expect(tasksByDay['2026-01-05'].map(t => t.id)).toEqual(['a', 'b']);
    expect(tasksByDay['2026-01-06'].map(t => t.id)).toEqual(['c']);
  });

  it('moveDueAt preserves the time of day from the original due date', () => {
    const from = new Date(2026, 0, 5, 9, 30).getTime();
    const target = new Date(2026, 0, 12, 0, 0).getTime();
    const moved = moveDueAt(from, target);
    expect(new Date(moved).getFullYear()).toBe(2026);
    expect(new Date(moved).getMonth()).toBe(0);
    expect(new Date(moved).getDate()).toBe(12);
    expect(new Date(moved).getHours()).toBe(9);
    expect(new Date(moved).getMinutes()).toBe(30);
  });

  it('moveTask returns a reschedule patch with the new due date', () => {
    const t = task({id: 'a', due_at: new Date(2026, 0, 5, 9).getTime()});
    const {moveTask} = useCalendar([t], 2026, 0);
    const target = new Date(2026, 0, 7, 0, 0).getTime();
    expect(moveTask('a', target)).toEqual({id: 'a', due_at: expect.any(Number)});
  });
});
