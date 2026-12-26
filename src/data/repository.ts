import type {
  Attachment, CreateTaskInput, Task, UpdateTaskInput,
} from '../types';

/** Persistence boundary. The frontend never writes SQL. */
export interface Repository {
  listTasks(): Promise<Task[]>;
  createTask(input: CreateTaskInput): Promise<Task>;
  /** Restores a task from a backup file; allowed to carry past due dates. */
  restoreTask(input: CreateTaskInput & {completed?: boolean}): Promise<Task>;
  updateTask(id: string, patch: Omit<UpdateTaskInput, 'id'>): Promise<Task | null>;
  deleteTask(id: string): Promise<void>;
  listAttachments(taskId: string): Promise<Attachment[]>;
  listAllAttachments(): Promise<Attachment[]>;
  addAttachment(input: {task_id: string; mime: string | null; name?: string; path?: string; size?: number; id?: string}): Promise<Attachment>;
  openAttachment(id: string): Promise<string>;
  removeAttachment(id: string): Promise<void>;
}
