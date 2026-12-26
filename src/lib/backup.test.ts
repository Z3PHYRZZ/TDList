import {describe, expect, it} from 'vitest';
import {b64ToBlob, bytesToB64, remapAttachments} from './backupInternal';
import type {Attachment} from '../types';

const att = (over: Partial<Attachment>): Attachment => ({
  id: 'a1', task_id: 't1', name: 'photo.jpg', path: 'attachments/t1/a1.jpg',
  mime: 'image/jpeg', size: 12, created_at: 1, ...over,
});

describe('backup round-trip helpers', () => {
  it('base64 round-trips arbitrary bytes', async () => {
    const bytes = new Uint8Array([0, 1, 2, 250, 251, 255, 127, 128]);
    const blob = b64ToBlob(bytesToB64(bytes), 'image/jpeg');
    expect(blob.type).toBe('image/jpeg');
    const text = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    const b64 = text.slice(text.indexOf(',') + 1);
    expect(atob(b64).length).toBe(bytes.length);
    expect(Array.from(atob(b64), c => c.charCodeAt(0))).toEqual(Array.from(bytes));
  });

  it('maps attachment ids and task ids to restored rows', () => {
    const taskIds = new Map([['t1', 'new-task']]);
    const remapped = remapAttachments([att({id: 'a1'})], taskIds, a => a.task_id);
    expect(remapped[0].task_id).toBe('new-task');
    expect(remapped[0].newId).not.toBe('a1');
    expect(remapped[0].newPath).toContain('new-task');
    expect(remapped[0].newPath).toContain(remapped[0].newId);
  });

  it('drops attachments whose task failed to restore', () => {
    const remapped = remapAttachments([att({task_id: 'missing'})], new Map(), a => a.task_id);
    expect(remapped).toEqual([]);
  });
});
