import {useCallback, useEffect, useMemo, useState} from 'react';
import type {Attachment, Task} from '../types';
import {appRepo} from '../data/appRepo';
import {AttachmentItem, AttachmentPicker, type PendingFile} from './AttachmentPicker';

export function FilesView({tasks, onEditTask, refreshToken}: {
  tasks: Task[];
  onEditTask: (task: Task) => void;
  refreshToken: number;
}) {
  const [all, setAll] = useState<Attachment[]>([]);
  const [targetTaskId, setTargetTaskId] = useState<string>(tasks[0]?.id ?? '');
  const [filterTaskId, setFilterTaskId] = useState<string>('all');
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [localTick, setLocalTick] = useState(0);

  const reload = useCallback(() => setLocalTick(t => t + 1), []);

  useEffect(() => {
    let alive = true;
    appRepo.listAllAttachments().then(list => { if (alive) setAll(list); }).catch(() => {});
    return () => { alive = false; };
  }, [localTick, refreshToken, tasks.length]);

  useEffect(() => {
    if (!tasks.some(t => t.id === targetTaskId)) setTargetTaskId(tasks[0]?.id ?? '');
  }, [tasks, targetTaskId]);

  const taskMap = useMemo(() => new Map(tasks.map(t => [t.id, t])), [tasks]);
  const visible = filterTaskId === 'all' ? all : all.filter(a => a.task_id === filterTaskId);


  const handlePendingUpload = async (files: PendingFile[]) => {
    // Picker already saves immediately when taskId is passed; pending path only for no-task states.
    setPending(files);
  };

  return (
    <div className="td-files">
      {tasks.length > 0 ? (
        <section className="td-files__upload" aria-label="Upload attachments">
          <label className="td-select td-files__target">
            <span className="td-editor__label">Attach to task</span>
            <select aria-label="Target task for upload" value={targetTaskId} onChange={e => setTargetTaskId(e.target.value)}>
              {tasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </label>
          <AttachmentPicker
            key={targetTaskId}
            taskId={targetTaskId}
            pending={pending}
            onPendingChange={handlePendingUpload}
            saved={[]}
            onSavedChange={reload}
          />
        </section>
      ) : (
        <p className="td-muted">Create a task first to attach photos, videos, files, or voice notes.</p>
      )}

      <div className="td-files__bar">
        <h2 className="td-section-title">All files ({all.length})</h2>
        {tasks.length > 0 && (
          <label className="td-select td-files__filter">
            <select aria-label="Filter files by task" value={filterTaskId} onChange={e => setFilterTaskId(e.target.value)}>
              <option value="all">All tasks</option>
              {tasks.map(t => <option key={t.id} value={t.id}>{t.title}</option>)}
            </select>
          </label>
        )}
      </div>
      {visible.length === 0 ? (
        <p className="td-placeholder">No files yet. Photos, videos, documents, and voice notes you attach to any task show up here.</p>
      ) : (
        <div className="td-att-grid">
          {visible.map(a => (
            <div key={a.id} className="td-files__item">
              <AttachmentItem att={a} onRemoved={reload} showTaskTitle={taskMap.get(a.task_id)?.title ?? 'Deleted task'} />
              {taskMap.get(a.task_id) && (
                <button type="button" className="td-files__open-task" onClick={() => onEditTask(taskMap.get(a.task_id)!)}>
                  Open task: {taskMap.get(a.task_id)!.title}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
