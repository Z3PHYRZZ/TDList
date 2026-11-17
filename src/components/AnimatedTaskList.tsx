import {AnimatePresence, motion} from 'motion/react';
import {TaskRow} from './TaskRow';
import {useReducedMotion} from '../motion/useReducedMotion';
import {rowVariants} from '../motion/variants';
import type {Task} from '../types';

export interface AnimatedTaskListProps {
  tasks: Task[];
  onToggle: (id: string) => void;
  onEdit: (t: Task) => void;
  onDelete: (id: string) => void;
}

export function AnimatedTaskList({tasks, onToggle, onEdit, onDelete}: AnimatedTaskListProps) {
  const reduced = useReducedMotion();

  // Reduced motion: plain rows, no wrapper styles, no exit ghosts.
  if (reduced) {
    return (
      <div className="td-list">
        {tasks.map(t => <TaskRow key={t.id} task={t} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />)}
      </div>
    );
  }

  return (
    <div className="td-list">
      <AnimatePresence initial={false}>
      {tasks.map(t => (
        <motion.div
          key={t.id}
          layout
          variants={rowVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          transition={{layout: {type: 'spring', stiffness: 420, damping: 36}}}
        >
          <TaskRow task={t} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
        </motion.div>
      ))}
      </AnimatePresence>
    </div>
  );
}
