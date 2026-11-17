import {describe, expect, it, vi, beforeEach} from 'vitest';
import {act, renderHook} from '@testing-library/react';
import {useAttachments} from './useAttachments';
import type {Repository} from '../data/repository';
import type {Attachment} from '../types';

const repo = {
  listAttachments: vi.fn(),
  addAttachment: vi.fn(),
  removeAttachment: vi.fn(),
} as unknown as Repository;

const att: Attachment = {
  id: 'a1', task_id: 't1', name: 'note.txt', path: 'attachments/t1/a1_note.txt',
  mime: 'text/plain', size: 42, created_at: 1,
};

describe('useAttachments', () => {
  beforeEach(() => vi.clearAllMocks());

  it('loads attachments for the task', async () => {
    vi.mocked(repo.listAttachments).mockResolvedValue([att]);
    const {result} = renderHook(() => useAttachments('t1', repo));
    await act(async () => {});
    expect(result.current.attachments).toEqual([att]);
  });

  it('remove calls removeAttachment and refreshes the list', async () => {
    vi.mocked(repo.listAttachments).mockResolvedValueOnce([att]).mockResolvedValueOnce([]);
    vi.mocked(repo.removeAttachment).mockResolvedValue(undefined);
    const {result} = renderHook(() => useAttachments('t1', repo));
    await act(async () => {});
    await act(async () => { await result.current.remove('a1'); });
    expect(repo.removeAttachment).toHaveBeenCalledWith('a1');
    expect(result.current.attachments).toEqual([]);
  });

  it('add sends a complete payload', async () => {
    vi.mocked(repo.listAttachments).mockResolvedValue([]);
    vi.mocked(repo.addAttachment).mockResolvedValue(att);
    const {result} = renderHook(() => useAttachments('t1', repo));
    await act(async () => {});
    await act(async () => {
      await result.current.add({name: 'note.txt', source_path: 'C:/tmp/note.txt', mime: 'text/plain'});
    });
    expect(repo.addAttachment).toHaveBeenCalledWith(expect.objectContaining({
      task_id: 't1', name: 'note.txt', source_path: 'C:/tmp/note.txt',
    }));
  });
});
