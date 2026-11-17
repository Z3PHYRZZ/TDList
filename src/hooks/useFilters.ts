import {useState} from 'react';
import type {Priority, Task} from '../types';

export type StatusFilter = 'all' | 'active' | 'completed';
export type SortMode = 'created' | 'due' | 'priority';

export interface Filters {
  query: string;
  status: StatusFilter;
  priority: Priority | null;
  sort: SortMode;
}

export const DEFAULT_FILTERS: Filters = {query: '', status: 'all', priority: null, sort: 'created'};

/** Pure filter+sort function — no React, fully unit-testable. */
export function applyFilters(tasks: Task[], f: Filters): Task[] {
  const q = f.query.trim().toLowerCase();
  const out = tasks.filter(t => {
    if (f.status === 'active' && t.completed) return false;
    if (f.status === 'completed' && !t.completed) return false;
    if (f.priority !== null && t.priority !== f.priority) return false;
    if (q && !`${t.title} ${t.notes}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const cmp: Record<SortMode, (a: Task, b: Task) => number> = {
    created: (a, b) => a.created_at - b.created_at,
    due: (a, b) => (a.due_at ?? Infinity) - (b.due_at ?? Infinity),
    priority: (a, b) => b.priority - a.priority,
  };
  return out.sort(cmp[f.sort]);
}

export function useFilters() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) =>
    setFilters(prev => ({...prev, [key]: value}));
  return {
    ...filters,
    setQuery: (v: string) => set('query', v),
    setStatus: (v: StatusFilter) => set('status', v),
    setPriority: (v: Priority | null) => set('priority', v),
    setSort: (v: SortMode) => set('sort', v),
    reset: () => setFilters(DEFAULT_FILTERS),
    filters,
  };
}
