import {useEffect, useState} from 'react';
import type {Repository} from '../data/repository';
import {invoke} from '@tauri-apps/api/core';
import type {CreateTaskInput, Task, UpdateTaskInput} from '../types';

export function useTasks(repo: Repository) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = async () => {
    try {
      setLoading(true);
      setTasks(await repo.listTasks());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void reload(); }, []);

  const mutate = async (fn: () => Promise<unknown>, optimistic?: (prev: Task[]) => Task[]) => {
    const before = tasks;
    if (optimistic) setTasks(optimistic(before));
    try {
      await fn();
      await invoke('refresh_widgets').catch(() => {}); // best-effort: widget bridge must not break tasks
      await reload();
    } catch (e) {
      setTasks(before); // rollback
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return {
    tasks, loading, error, reload,
    create: (input: CreateTaskInput) => mutate(() => repo.createTask(input)),
    update: (id: string, patch: Omit<UpdateTaskInput, 'id'>) =>
      mutate(() => repo.updateTask(id, patch), prev => prev.map(t => t.id === id ? {...t, ...patch, tags: patch.tags ?? t.tags, due_at: patch.due_at !== undefined ? patch.due_at : t.due_at, recurrence: patch.recurrence !== undefined ? patch.recurrence : t.recurrence} : t)),
    remove: (id: string) => mutate(() => repo.deleteTask(id), prev => prev.filter(t => t.id !== id)),
    toggle: (id: string) => {
      const t = tasks.find(x => x.id === id);
      if (t) return mutate(() => repo.updateTask(id, {completed: !t.completed}), prev => prev.map(x => x.id === id ? {...x, completed: !x.completed} : x));
    },
  };
}
