import {useCallback, useEffect, useState} from 'react';
import {invoke} from '@tauri-apps/api/core';
import type {Repository} from '../data/repository';
import {cancelScheduledReminder, syncScheduledReminder} from '../lib/notifications';
import {isTauriRuntime} from '../data/taskRepo';
import type {CreateTaskInput, Task, UpdateTaskInput} from '../types';

export function useTasks(repo: Repository) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setLoading(true);
      setTasks(await repo.listTasks());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [repo]);

  useEffect(() => { void reload(); }, [reload]);

  const refreshWidgets = async () => {
    if (!isTauriRuntime()) return;
    try { await invoke('refresh_widgets'); } catch { /* widget bridge optional */ }
  };

  const create = async (input: CreateTaskInput): Promise<Task | null> => {
    try {
      const created = await repo.createTask(input);
      await reload();
      void refreshWidgets();
      void syncScheduledReminder(created);
      return created;
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      return null;
    }
  };

  const update = async (id: string, patch: Omit<UpdateTaskInput, 'id'>): Promise<Task | null> => {
    const before = tasks;
    setTasks(prev => prev.map(t => t.id === id ? {
      ...t, ...patch,
      tags: patch.tags ?? t.tags,
      due_at: patch.due_at !== undefined ? patch.due_at : t.due_at,
      remind_at: patch.remind_at !== undefined ? patch.remind_at : (t.remind_at ?? null),
      completed: patch.completed !== undefined ? patch.completed : t.completed,
    } : t));
    try {
      const updated = await repo.updateTask(id, patch);
      if (updated) {
        if (updated.completed) cancelScheduledReminder(updated.id);
        else void syncScheduledReminder(updated);
      }
      await reload();
      void refreshWidgets();
      return updated ?? null;
    } catch (e) {
      setTasks(before);
      setError(e instanceof Error ? e.message : String(e));
      return null;
    }
  };

  const remove = (id: string) => {
    cancelScheduledReminder(id);
    const before = tasks;
    setTasks(prev => prev.filter(t => t.id !== id));
    return repo.deleteTask(id).then(async () => {
      await reload();
      void refreshWidgets();
    }).catch(e => {
      setTasks(before);
      setError(e instanceof Error ? e.message : String(e));
    });
  };

  const toggle = (id: string) => {
    const t = tasks.find(x => x.id === id);
    if (t) return update(id, {completed: !t.completed});
  };

  return {tasks, loading, error, setError, reload, create, update, remove, toggle};
}
