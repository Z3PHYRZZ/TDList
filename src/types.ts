export type View = 'list' | 'calendar' | 'pomodoro' | 'attachments';
export type Priority = 0 | 1 | 2 | 3;
export type RecurrenceRule = 'daily' | 'weekly' | 'monthly' | null;

export interface Task {
  id: string;
  title: string;
  notes: string;
  due_at: number | null;
  remind_at?: number | null;
  priority: Priority;
  tags: string[];
  completed: boolean;
  completed_at: number | null;
  recurrence: RecurrenceRule;
  created_at: number;
  updated_at: number;
  sort_order: number;
}

export interface CreateTaskInput {
  title: string;
  notes?: string;
  due_at?: number | null;
  remind_at?: number | null;
  priority?: Priority;
  tags?: string[];
  recurrence?: RecurrenceRule;
}

export interface UpdateTaskInput {
  id: string;
  title?: string;
  notes?: string;
  due_at?: number | null;
  remind_at?: number | null;
  priority?: Priority;
  tags?: string[];
  completed?: boolean;
  recurrence?: RecurrenceRule;
}

export interface Attachment {
  id: string;
  task_id: string;
  name: string;
  path: string;
  mime: string | null;
  size: number;
  created_at: number;
}

/** Raw snake_case row as returned by the Rust commands. */
export interface TaskRow {
  id: string;
  title: string;
  notes: string;
  due_at: number | null;
  remind_at?: number | null;
  priority: number;
  tags_json: string;
  completed: number;
  completed_at: number | null;
  recurrence: string | null;
  created_at: number;
  updated_at: number;
  sort_order: number;
}

export class RepositoryError extends Error {
  constructor(command: string, cause: unknown) {
    super(`Command '${command}' failed: ${cause instanceof Error ? cause.message : String(cause)}`);
    this.name = 'RepositoryError';
  }
}
