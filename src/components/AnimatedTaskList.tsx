import {AnimatePresence, motion} from 'motion/react';
import {TaskRow} from './TaskRow';
import {useReducedMotion} from '../motion/useReducedMotion';
import {rowVariants, listVariants} from '../motion/variants';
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
    <motion.ul className="td-list" variants={listVariants} initial="initial" animate="animate">
      <AnimatePresence initial={false} mode="popLayout">
        {tasks.map((t, i) => (
          <motion.li
            key={t.id}
            layout
            variants={rowVariants}
            initial="initial"
            animate={t.completed ? 'completed' : 'animate'}
            exit="exit"
            transition={{
              layout: {type: 'spring', stiffness: 420, damping: 36},
              delay: Math.min(i * 0.035, 0.4), // cap total stagger under 500ms
            }}
          >
            <TaskRow task={t} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
          </motion.li>
        ))}
      </AnimatePresence>
    </motion.ul>
  );
}
