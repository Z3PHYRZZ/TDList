import {invoke} from '@tauri-apps/api/core';
import {RepositoryError} from '../types';
import type {
  Attachment, CreateTaskInput, Task, TaskRow, UpdateTaskInput,
} from '../types';
import {assertNotPastDay} from '../lib/dates';
import type {Repository} from './repository';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export function mapTask(row: TaskRow): Task {
  let tags: string[] = [];
  try { tags = JSON.parse(row.tags_json ?? '[]'); } catch { tags = []; }
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    due_at: row.due_at,
    remind_at: row.remind_at ?? null,
    priority: row.priority as Task['priority'],
    tags,
    completed: row.completed === 1,
    completed_at: row.completed_at,
    recurrence: row.recurrence as Task['recurrence'],
    created_at: row.created_at,
    updated_at: row.updated_at,
    sort_order: row.sort_order,
  };
}

async function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauriRuntime()) throw new Error('Tauri runtime unavailable');
  try {
    return args ? await invoke<T>(command, args) : await invoke<T>(command);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const wrapped = new RepositoryError(command, message);
    wrapped.message = message;
    throw wrapped;
  }
}

export const taskRepo: Repository = {
  async listTasks() {
    const rows = await call<TaskRow[]>('list_tasks');
    return rows.map(mapTask);
  },
  async createTask(input: CreateTaskInput) {
    assertNotPastDay(input.due_at);
    return this.restoreTask(input);
  },
  async restoreTask(input: CreateTaskInput & {completed?: boolean}) {
    const row = await call<TaskRow>('create_task', {
      title: input.title,
      notes: input.notes ?? '',
      due_at: input.due_at ?? null,
      priority: input.priority ?? 0,
      tags: input.tags ?? [],
      recurrence: input.recurrence ?? null,
      remind_at: input.remind_at ?? null,
    });
    const task = mapTask(row);
    if (input.completed) {
      const done = await this.updateTask(task.id, {completed: true});
      return done ?? task;
    }
    return task;
  },
  async updateTask(id: string, patch: Omit<UpdateTaskInput, 'id'>) {
    assertNotPastDay(patch.due_at);
    const row = await call<TaskRow | null>('update_task', {input: {...patch, id}});
    return row ? mapTask(row) : null;
  },
  async deleteTask(id: string) {
    await call<void>('delete_task', {id});
  },
  async listAttachments(taskId: string) {
    return call<Attachment[]>('list_attachments', {task_id: taskId});
  },
  async listAllAttachments() {
    return call<Attachment[]>('list_all_attachments');
  },
  async addAttachment(input: {task_id: string; mime: string | null; name?: string; path?: string; size?: number; id?: string}) {
    return call<Attachment>('record_attachment', {
      id: input.id ?? crypto.randomUUID(),
      task_id: input.task_id,
      name: input.name ?? 'file',
      path: input.path ?? '',
      mime: input.mime,
      size: input.size ?? 0,
    });
  },
  async openAttachment(id: string) {
    return call<string>('open_attachment', {id});
  },
  async removeAttachment(id: string) {
    await call<void>('remove_attachment', {id});
  },
};
