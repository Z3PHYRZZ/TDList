import {useCallback, useEffect, useRef, useState} from 'react';
import type {Repository} from '../data/repository';
import {durationFor, phaseTransition, type Phase} from '../lib/pomodoro';

export function usePomodoro(taskId: string, repo: Repository) {
  const [phase, setPhase] = useState<Phase>('focus');
  const [remainingMs, setRemainingMs] = useState(durationFor('focus'));
  const [running, setRunning] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    let alive = true;
    void repo.getPomodoro(taskId).then(state => {
      if (!alive || !state) return;
      setPhase(state.phase);
      setRemainingMs(state.remaining_ms);
    }).catch(() => {});
    loaded.current = true;
    return () => { alive = false; };
  }, [taskId, repo]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setRemainingMs(prev => {
        const next = prev - 1000;
        if (next > 0) return next;
        const nextPhase = phaseTransition(phase, 0);
        setPhase(nextPhase);
        setRunning(false);
        void repo.savePomodoro(taskId, nextPhase, durationFor(nextPhase));
        return 0;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, phase, repo, taskId]);

  const start = useCallback(() => setRunning(true), []);
  const pause = useCallback(() => {
    setRunning(false);
    void repo.savePomodoro(taskId, phase, remainingMs);
  }, [phase, remainingMs, repo, taskId]);
  const reset = useCallback(() => {
    setRunning(false);
    setPhase('focus');
    setRemainingMs(durationFor('focus'));
  }, []);

  return {phase, remainingMs, running, start, pause, reset};
}
