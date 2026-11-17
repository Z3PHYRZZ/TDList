import {describe, expect, it, vi, beforeEach, afterEach} from 'vitest';
import {act, renderHook} from '@testing-library/react';
import {usePomodoro} from './usePomodoro';
import type {Repository} from '../data/repository';
import {PomodoroState} from '../types';

const repo = {
  getPomodoro: vi.fn(),
  savePomodoro: vi.fn(),
} as unknown as Repository;

describe('usePomodoro', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.clearAllMocks(); });
  afterEach(() => { vi.useRealTimers(); });

  it('starts paused at focus 25:00 and ticks down when started', async () => {
    vi.mocked(repo.getPomodoro).mockResolvedValue(null);
    const {result} = renderHook(() => usePomodoro('t1', repo));
    await act(async () => {});
    expect(result.current.phase).toBe('focus');
    expect(result.current.remainingMs).toBe(25 * 60 * 1000);
    expect(result.current.running).toBe(false);

    act(() => result.current.start());
    expect(result.current.running).toBe(true);
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.remainingMs).toBe(25 * 60 * 1000 - 1000);
  });

  it('pauses and persists the current state', async () => {
    vi.mocked(repo.getPomodoro).mockResolvedValue(null);
    const {result} = renderHook(() => usePomodoro('t1', repo));
    await act(async () => {});
    act(() => result.current.start());
    act(() => vi.advanceTimersByTime(2000));
    act(() => result.current.pause());
    expect(result.current.running).toBe(false);
    expect(vi.mocked(repo.savePomodoro)).toHaveBeenCalledWith('t1', 'focus', 25 * 60 * 1000 - 2000);
  });

  it('loads persisted state from the repository', async () => {
    const persisted: PomodoroState = {task_id: 't1', phase: 'break', remaining_ms: 120000, updated_at: 1};
    vi.mocked(repo.getPomodoro).mockResolvedValue(persisted);
    const {result} = renderHook(() => usePomodoro('t1', repo));
    await act(async () => {});
    expect(result.current.phase).toBe('break');
    expect(result.current.remainingMs).toBe(120000);
  });

  it('reset returns to focus 25:00 and pauses', async () => {
    vi.mocked(repo.getPomodoro).mockResolvedValue(null);
    const {result} = renderHook(() => usePomodoro('t1', repo));
    await act(async () => {});
    act(() => result.current.start());
    act(() => result.current.reset());
    expect(result.current.phase).toBe('focus');
    expect(result.current.remainingMs).toBe(25 * 60 * 1000);
    expect(result.current.running).toBe(false);
  });
});
