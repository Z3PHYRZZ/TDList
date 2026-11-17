import {describe, expect, it} from 'vitest';
import {applyFilters, type Filters} from './useFilters';
import type {Task} from '../types';

const task = (over: Partial<Task>): Task => ({
  id: 'x', title: 'Task', notes: '', due_at: null, priority: 0, tags: [],
  completed: false, completed_at: null, recurrence: null,
  created_at: 1000, updated_at: 1000, sort_order: 0, ...over,
});

const all: Filters = {query: '', status: 'all', priority: null, sort: 'created'};

describe('applyFilters', () => {
  const tasks = [
    task({id: 'a', title: 'Alpha', notes: 'milk', priority: 1, created_at: 1, due_at: null}),
    task({id: 'b', title: 'Beta', notes: 'bread', priority: 3, created_at: 2, due_at: 5000, completed: true}),
    task({id: 'c', title: 'Gamma', notes: 'MILK shake', priority: 2, created_at: 3, due_at: 3000}),
  ];

  it('filters by status active', () => {
    expect(applyFilters(tasks, {...all, status: 'active'}).map(t => t.id)).toEqual(['a', 'c']);
  });

  it('filters by status completed', () => {
    expect(applyFilters(tasks, {...all, status: 'completed'}).map(t => t.id)).toEqual(['b']);
  });

  it('filters by priority', () => {
    expect(applyFilters(tasks, {...all, priority: 3}).map(t => t.id)).toEqual(['b']);
  });

  it('searches title and notes case-insensitively', () => {
    expect(applyFilters(tasks, {...all, query: 'milk'}).map(t => t.id)).toEqual(['a', 'c']);
  });

  it('sorts by due date with nulls last', () => {
    expect(applyFilters(tasks, {...all, sort: 'due'}).map(t => t.id)).toEqual(['c', 'b', 'a']);
  });

  it('sorts by priority descending', () => {
    expect(applyFilters(tasks, {...all, sort: 'priority'}).map(t => t.id)).toEqual(['b', 'c', 'a']);
  });

  it('sorts by created ascending by default', () => {
    expect(applyFilters(tasks, all).map(t => t.id)).toEqual(['a', 'b', 'c']);
  });
});
