import type {Attachment, CreateTaskInput, Task, UpdateTaskInput} from '../types';
import {assertNotPastDay} from '../lib/dates';
import type {Repository} from './repository';

const TASKS_KEY = 'tdlist.local.tasks.v1';
const ATTS_KEY = 'tdlist.local.attachments.v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage full */ }
}

/** Browser fallback repository used outside the Tauri shell so the web build is fully usable. */
export const localRepo: Repository = {
  async listTasks() {
    return readJson<Task[]>(TASKS_KEY, []);
  },
  async createTask(input: CreateTaskInput) {
    assertNotPastDay(input.due_at);
    return this.restoreTask(input);
  },
  async restoreTask(input: CreateTaskInput & {completed?: boolean}) {
    const tasks = readJson<Task[]>(TASKS_KEY, []);
    const now = Date.now();
    const task: Task = {
      id: crypto.randomUUID(),
      title: input.title,
      notes: input.notes ?? '',
      due_at: input.due_at ?? null,
      remind_at: input.remind_at ?? null,
      priority: input.priority ?? 0,
      tags: input.tags ?? [],
      completed: input.completed ?? false,
      completed_at: input.completed ? now : null,
      recurrence: input.recurrence ?? null,
      created_at: now,
      updated_at: now,
      sort_order: tasks.length + 1,
    };
    writeJson(TASKS_KEY, [...tasks, task]);
    return task;
  },
  async updateTask(id: string, patch: Omit<UpdateTaskInput, 'id'>) {
    assertNotPastDay(patch.due_at);
    const tasks = readJson<Task[]>(TASKS_KEY, []);
    const idx = tasks.findIndex(t => t.id === id);
    if (idx === -1) return null;
    const prev = tasks[idx];
    const updated: Task = {
      ...prev, ...patch,
      tags: patch.tags ?? prev.tags,
      due_at: patch.due_at !== undefined ? patch.due_at : prev.due_at,
      remind_at: patch.remind_at !== undefined ? patch.remind_at : prev.remind_at,
      completed: patch.completed ?? prev.completed,
      completed_at: patch.completed === undefined ? prev.completed_at : patch.completed ? Date.now() : null,
      updated_at: Date.now(),
    };
    tasks[idx] = updated;
    writeJson(TASKS_KEY, tasks);
    return updated;
  },
  async deleteTask(id: string) {
    writeJson(TASKS_KEY, readJson<Task[]>(TASKS_KEY, []).filter(t => t.id !== id));
    writeJson(ATTS_KEY, readJson<Attachment[]>(ATTS_KEY, []).filter(a => a.task_id !== id));
  },
  async listAttachments(taskId: string) {
    return readJson<Attachment[]>(ATTS_KEY, []).filter(a => a.task_id === taskId);
  },
  async listAllAttachments() {
    return readJson<Attachment[]>(ATTS_KEY, []).sort((a, b) => b.created_at - a.created_at);
  },
  async addAttachment(input: {task_id: string; mime: string | null; name?: string; path?: string; size?: number; id?: string}) {
    const list = readJson<Attachment[]>(ATTS_KEY, []);
    const att: Attachment = {
      id: input.id ?? crypto.randomUUID(),
      task_id: input.task_id,
      name: input.name ?? 'file',
      path: input.path ?? '',
      mime: input.mime,
      size: input.size ?? 0,
      created_at: Date.now(),
    };
    writeJson(ATTS_KEY, [...list, att]);
    return att;
  },
  async openAttachment() { return ''; },
  async removeAttachment(id: string) {
    writeJson(ATTS_KEY, readJson<Attachment[]>(ATTS_KEY, []).filter(a => a.id !== id));
  },
};
