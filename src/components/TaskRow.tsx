import {useRef} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Bell, Check, TrashBin, Pencil} from './icons';
import {useReducedMotion} from '../motion/useReducedMotion';
import {animateCheckPulse} from '../motion/animeAnimations';
import {spring} from '../motion/variants';
import type {Task} from '../types';

const PRIORITY_LABEL = ['None', 'Low', 'Med', 'High'];
const dateFmt = new Intl.DateTimeFormat('en', {month: 'short', day: 'numeric'});

export interface TaskRowProps {
  task: Task;
  onToggle: (id: string) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

export function TaskRow({task, onToggle, onEdit, onDelete}: TaskRowProps) {
  const action = task.completed ? 'incomplete' : 'complete';
  const reduced = useReducedMotion();
  const boxRef = useRef<HTMLSpanElement>(null);
  return (
    <div className="td-row" data-completed={task.completed || undefined}>
      <label className="td-row__check">
        <input
          type="checkbox"
          className="td-row__native-check"
          checked={task.completed}
          aria-label={`Mark ${task.title} as ${action}`}
          onChange={() => {
            onToggle(task.id);
            if (boxRef.current) animateCheckPulse(boxRef.current);
          }}
        />
        <span ref={boxRef} className="td-row__box" aria-hidden="true">
          <AnimatePresence initial={false}>
            {task.completed && (
              <motion.span key="check"
                initial={reduced ? false : {scale: 0, rotate: -30, opacity: 0}}
                animate={{scale: 1, rotate: 0, opacity: 1}}
                exit={reduced ? undefined : {scale: 0, rotate: 30, opacity: 0}}
                transition={spring}>
                <Check size={14} />
              </motion.span>
            )}
          </AnimatePresence>
        </span>
      </label>
      <div className="td-row__body">
        <motion.span className="td-row__title"
          animate={{opacity: task.completed ? 0.6 : 1, textDecoration: task.completed ? 'line-through' : 'none'}}
          transition={reduced ? {duration: 0} : {duration: 0.2, ease: 'easeOut'}}>
          {task.title}
        </motion.span>
        <span className="td-row__subtitle">{task.notes}</span>
      </div>
      <div className="td-row__meta-group">
        <span className="td-prio-pill" data-priority={task.priority} aria-label={`Priority ${PRIORITY_LABEL[task.priority]}`}>
          {PRIORITY_LABEL[task.priority]}
        </span>
        {task.due_at !== null && (
          <span className="td-row__due">
            {dateFmt.format(new Date(task.due_at))}
            {task.remind_at ? <Bell size={13} className="td-row__bell" aria-label="Reminder set" /> : null}
          </span>
        )}
      </div>
      <div className="td-row__actions">
        <button className="td-row__action" aria-label={`Edit ${task.title}`} onClick={() => onEdit(task)}>
          <Pencil size={16} />
        </button>
        <button className="td-row__action" aria-label={`Delete ${task.title}`} onClick={() => onDelete(task.id)}>
          <TrashBin size={16} />
        </button>
      </div>
    </div>
  );
}
