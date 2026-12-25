import {describe, expect, it, vi, beforeEach} from 'vitest';
import {invoke} from '@tauri-apps/api/core';
import {taskRepo} from './taskRepo';

vi.mock('@tauri-apps/api/core', () => ({invoke: vi.fn()}));
const mocked = vi.mocked(invoke);

const ROW = {
  id: 't1', title: 'Buy milk', notes: 'from the store', due_at: 1800000000000,
  priority: 2, tags_json: '["home"]', completed: 0, completed_at: null,
  recurrence: null, sort_order: 0, created_at: 1700000000000, updated_at: 1700000000000,
  remind_at: null,
};

describe('taskRepo', () => {
  beforeEach(() => {
    mocked.mockReset();
    (window as unknown as {__TAURI_INTERNALS__?: object}).__TAURI_INTERNALS__ = {};
  });

  it('listTasks invokes list_tasks and maps rows to Task objects', async () => {
    mocked.mockResolvedValue([ROW]);
    const tasks = await taskRepo.listTasks();
    expect(mocked).toHaveBeenCalledWith('list_tasks');
    expect(tasks).toEqual([{
      id: 't1', title: 'Buy milk', notes: 'from the store', due_at: 1800000000000,
      priority: 2, tags: ['home'], completed: false, completed_at: null,
      recurrence: null, created_at: 1700000000000, updated_at: 1700000000000, sort_order: 0,
      remind_at: null,
    }]);
  });

  it('createTask sends a complete payload', async () => {
    mocked.mockResolvedValue(ROW);
    await taskRepo.createTask({title: 'Buy milk', notes: '', priority: 0});
    expect(mocked).toHaveBeenCalledWith('create_task', expect.objectContaining({
      title: 'Buy milk', notes: '', priority: 0,
    }));
  });

  it('blocks creating or moving tasks to previous days before invoking Rust', async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    await expect(taskRepo.createTask({title: 'Past', due_at: yesterday.getTime()})).rejects.toThrow(/previous days/i);
    await expect(taskRepo.updateTask('t1', {due_at: yesterday.getTime()})).rejects.toThrow(/previous days/i);
    expect(mocked).not.toHaveBeenCalledWith('create_task', expect.anything());
    expect(mocked).not.toHaveBeenCalledWith('update_task', expect.anything());
  });

  it('deleteTask invokes delete_task with the id', async () => {
    mocked.mockResolvedValue(undefined);
    await taskRepo.deleteTask('t1');
    expect(mocked).toHaveBeenCalledWith('delete_task', {id: 't1'});
  });

  it('surfaces a typed error when invoke rejects instead of returning an empty list', async () => {
    mocked.mockRejectedValueOnce(new Error('database locked'));
    let caught: unknown;
    try { await taskRepo.listTasks(); } catch (e) { caught = e; }
    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toBe('database locked');
  });
});
