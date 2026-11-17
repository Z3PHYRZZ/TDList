import {motion, AnimatePresence} from 'motion/react';
import {useAttachments} from '../hooks/useAttachments';
import {useReducedMotion} from '../motion/useReducedMotion';
import {taskRepo} from '../data/taskRepo';
import {open as openDialog} from '@tauri-apps/plugin-dialog';
import {open as openPath} from '@tauri-apps/plugin-shell';
import {Paperclip, Plus, X} from './icons';

function fmtSize(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentList({taskId}: {taskId: string}) {
  const {attachments, error, add, remove} = useAttachments(taskId, taskRepo);
  const reduced = useReducedMotion();

  const attach = async () => {
    const picked = await openDialog({multiple: false, directory: false});
    if (!picked || typeof picked !== 'string') return;
    const name = picked.split(/[\\/]/).pop() ?? 'file';
    await add({name, source_path: picked, mime: null});
  };

  const open = async (id: string) => {
    const path = await taskRepo.openAttachment(id);
    await openPath(path);
  };

  const rows = attachments.map(a => (
    <motion.div key={a.id} className="td-att__row" layout={!reduced}
      initial={reduced ? false : {opacity: 0, y: 6}} animate={{opacity: 1, y: 0}}
      exit={reduced ? undefined : {opacity: 0, x: -20}}>
      <button className="td-att__name" onClick={() => void open(a.id)} title={a.path}>
        <Paperclip size={15} /> {a.name}
      </button>
      <span className="td-att__size">{fmtSize(a.size)}</span>
      <button className="td-row__action" aria-label={`Remove ${a.name}`} onClick={() => void remove(a.id)}><X size={15} /></button>
    </motion.div>
  ));

  return (
    <div className="td-att">
      <button className="td-primary" onClick={() => void attach()}><Plus size={16} /> Attach file</button>
      {error && <div className="td-error" role="alert">{error}</div>}
      <AnimatePresence initial={false}>{rows}</AnimatePresence>
      {attachments.length === 0 && <p className="td-placeholder">No attachments yet.</p>}
    </div>
  );
}
