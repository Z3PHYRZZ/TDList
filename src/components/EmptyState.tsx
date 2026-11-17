import {motion} from 'motion/react';
import {CalendarDays, Plus} from './icons';
import {fadeVariants} from '../motion/variants';
import {useReducedMotion} from '../motion/useReducedMotion';

export function EmptyState({onCreate}: {onCreate: () => void}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className="td-empty"
      variants={fadeVariants}
      initial={reduced ? false : 'initial'}
      animate="animate"
      exit="exit"
    >
      <CalendarDays size={32} />
      <strong>No tasks yet</strong>
      <span>Add your first task to get started.</span>
      <button className="td-primary" onClick={onCreate}><Plus size={16} /> Add task</button>
    </motion.div>
  );
}
