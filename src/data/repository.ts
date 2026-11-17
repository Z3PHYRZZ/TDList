import type {
  Attachment, CreateTaskInput, PomodoroState, Task, UpdateTaskInput,
} from '../types';

/** Persistence boundary. The frontend never writes SQL. */
export interface Repository {
  listTasks(): Promise<Task[]>;
  createTask(input: CreateTaskInput): Promise<Task>;
  updateTask(id: string, patch: Omit<UpdateTaskInput, 'id'>): Promise<Task | null>;
  deleteTask(id: string): Promise<void>;
  listAttachments(taskId: string): Promise<Attachment[]>;
  addAttachment(input: {task_id: string; name: string; source_path: string; mime: string | null}): Promise<Attachment>;
  openAttachment(id: string): Promise<string>;
  removeAttachment(id: string): Promise<void>;
  getPomodoro(taskId: string): Promise<PomodoroState | null>;
  savePomodoro(taskId: string, phase: 'focus' | 'break', remainingMs: number): Promise<void>;
}
