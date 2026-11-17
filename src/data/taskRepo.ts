import {RepositoryError} from '../types';
import type {
  Attachment, CreateTaskInput, PomodoroState, Task, TaskRow, UpdateTaskInput,
} from '../types';
import type {Repository} from './repository';

function mapTask(row: TaskRow): Task {
  let tags: string[] = [];
  try { tags = JSON.parse(row.tags_json ?? '[]'); } catch { tags = []; }
  return {
    id: row.id,
    title: row.title,
    notes: row.notes,
    due_at: row.due_at,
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
  try {
    const api = await import('@tauri-apps/api/core');
    const invokeFn = api.invoke ?? (api as unknown as {default?: {invoke?: typeof api.invoke}}).default?.invoke;
    if (typeof invokeFn !== 'function' || !(window as unknown as {__TAURI_INTERNALS__?: unknown}).__TAURI_INTERNALS__) {
      throw new Error('Tauri runtime unavailable');
    }
    return args ? await invokeFn<T>(command, args) : await invokeFn<T>(command);
  } catch (error) {
    // Typed error with the original message — callers see the real failure, never a silent empty result.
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
    const row = await call<TaskRow>('create_task', {
      title: input.title,
      notes: input.notes ?? '',
      due_at: input.due_at ?? null,
      priority: input.priority ?? 0,
      tags: input.tags ?? [],
      recurrence: input.recurrence ?? null,
    });
    return mapTask(row);
  },
  async updateTask(id: string, patch: Omit<UpdateTaskInput, 'id'>) {
    const row = await call<TaskRow | null>('update_task', {input: {...patch, id}});
    return row ? mapTask(row) : null;
  },
  async deleteTask(id: string) {
    await call<void>('delete_task', {id});
  },
  async listAttachments(taskId: string) {
    return call<Attachment[]>('list_attachments', {task_id: taskId});
  },
  async addAttachment(input) {
    return call<Attachment>('add_attachment', {
      task_id: input.task_id, mime: input.mime,
    });
  },
  async openAttachment(id: string) {
    return call<string>('open_attachment', {id});
  },
  async removeAttachment(id: string) {
    await call<void>('remove_attachment', {id});
  },
  async getPomodoro(taskId: string) {
    return call<PomodoroState | null>('get_pomodoro', {task_id: taskId});
  },
  async savePomodoro(taskId: string, phase: 'focus' | 'break', remainingMs: number) {
    await call<void>('save_pomodoro', {task_id: taskId, phase, remaining_ms: remainingMs});
  },
};
