import {motion} from 'motion/react';
import {usePomodoro} from '../hooks/usePomodoro';
import {useReducedMotion} from '../motion/useReducedMotion';
import {formatRemaining, durationFor} from '../lib/pomodoro';
import {taskRepo} from '../data/taskRepo';
import {Pause, Play, RotateCcw} from './icons';
import type {Task} from '../types';

const R = 54;
const CIRC = 2 * Math.PI * R;

export function PomodoroTimer({task}: {task: Task}) {
  const {phase, remainingMs, running, start, pause, reset} = usePomodoro(task.id, taskRepo);
  const reduced = useReducedMotion();
  const total = durationFor(phase);
  const progress = total > 0 ? remainingMs / total : 0;

  return (
    <div className="td-pomo">
      <div className="td-pomo__ring">
        <svg viewBox="0 0 128 128" width="128" height="128" aria-hidden="true">
          <circle cx="64" cy="64" r={R} className="td-pomo__track" />
          <motion.circle
            cx="64" cy="64" r={R} className="td-pomo__arc"
            strokeDasharray={CIRC}
            animate={{strokeDashoffset: CIRC * (1 - progress)}}
            transition={reduced ? {duration: 0} : {type: 'tween', ease: 'linear', duration: 0.9}}
            strokeLinecap="round"
          />
        </svg>
        <div className="td-pomo__time" role="timer" aria-live="off">{formatRemaining(remainingMs)}</div>
      </div>
      <div className="td-pomo__phase">{phase === 'focus' ? 'Focus' : 'Break'} · {task.title}</div>
      <div className="td-pomo__controls">
        <button className="td-primary" onClick={running ? pause : start} aria-label={running ? 'Pause timer' : 'Start timer'}>
          {running ? <Pause size={16} /> : <Play size={16} />} {running ? 'Pause' : 'Start'}
        </button>
        <button className="td-chip" onClick={reset} aria-label="Reset timer"><RotateCcw size={15} /> Reset</button>
      </div>
    </div>
  );
}
