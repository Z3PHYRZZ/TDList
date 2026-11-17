import {useEffect, useState} from 'react';
import type {Repository} from '../data/repository';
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
      // Outside Tauri (e.g. browser preview) there is no database — treat as empty, not an error.
      const message = e instanceof Error ? e.message : String(e);
      if (!message.includes('Tauri runtime unavailable')) setError(message);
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
      // Best-effort widget refresh: skip entirely outside the Tauri runtime.
      try {
        const core = await import('@tauri-apps/api/core');
        if (typeof core.invoke === 'function') await core.invoke('refresh_widgets');
      } catch { /* widget bridge unavailable — tasks still work */ }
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
