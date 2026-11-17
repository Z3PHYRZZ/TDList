import {useCallback, useEffect, useState} from 'react';
import type {Repository} from '../data/repository';
import type {Attachment} from '../types';

export function useAttachments(taskId: string, repo: Repository) {
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setAttachments(await repo.listAttachments(taskId));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [repo, taskId]);

  useEffect(() => { void reload(); }, [reload]);

  const add = async (input: {name: string; source_path: string; mime: string | null}) => {
    await repo.addAttachment({task_id: taskId, ...input});
    await reload();
  };

  const remove = async (id: string) => {
    await repo.removeAttachment(id);
    await reload();
  };

  return {attachments, error, add, remove, reload};
}
