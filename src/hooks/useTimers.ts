import {useCallback, useEffect, useRef, useState} from 'react';
import {
  DEFAULT_TIMER_MS, adjustTimer, createTimer, pauseTimer, resetTimer, startTimer, tickTimers,
  type TimerItem,
} from '../lib/timers';

const KEY = 'tdlist.timers.v1';

function loadTimers(): TimerItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [createTimer('Focus', DEFAULT_TIMER_MS, 'default-timer')];
    const parsed = JSON.parse(raw) as TimerItem[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [createTimer('Focus', DEFAULT_TIMER_MS, 'default-timer')];
    const now = Date.now();
    return parsed.map(t => (t.running && t.endsAt && t.endsAt <= now) ? {...t, running: false, remainingMs: 0, endsAt: null} : t);
  } catch {
    return [createTimer('Focus')];
  }
}

export interface TimersControls {
  timers: TimerItem[];
  addTimer: (durationMs?: number) => void;
  removeTimer: (id: string) => void;
  toggleTimer: (id: string) => void;
  resetTimer: (id: string) => void;
  adjustTimer: (id: string, durationMs: number) => void;
  renameTimer: (id: string, name: string) => void;
}

export function useTimers(onFinished: (label: string) => void): TimersControls {
  const [timers, setTimers] = useState<TimerItem[]>(loadTimers);
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;
  const timersRef = useRef(timers);
  timersRef.current = timers;

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(timers)); } catch { /* ignore */ }
  }, [timers]);

  useEffect(() => {
    if (!timers.some(t => t.running)) return;
    const id = window.setInterval(() => {
      const {next, finished} = tickTimers(timersRef.current, Date.now());
      if (finished.length === 0 && next.every((t, i) => t.remainingMs === timersRef.current[i].remainingMs)) return;
      timersRef.current = next;
      setTimers(next);
      finished.forEach(label => onFinishedRef.current(label));
    }, 200);
    return () => window.clearInterval(id);
  }, [timers.some(t => t.running)]);

  const addTimer = useCallback((durationMs = DEFAULT_TIMER_MS) => {
    setTimers(prev => [...prev, createTimer(`Timer ${prev.length + 1}`, durationMs)]);
  }, []);

  const removeTimer = useCallback((id: string) => {
    setTimers(prev => prev.filter(t => t.id !== id));
  }, []);

  const toggleTimer = useCallback((id: string) => {
    const now = Date.now();
    setTimers(prev => prev.map(t => t.id === id ? (t.running ? pauseTimer(t, now) : startTimer(t, now)) : t));
  }, []);

  const resetOne = useCallback((id: string) => {
    setTimers(prev => prev.map(t => t.id === id ? resetTimer(t) : t));
  }, []);

  const adjustOne = useCallback((id: string, durationMs: number) => {
    if (!Number.isFinite(durationMs) || durationMs <= 0) return;
    setTimers(prev => prev.map(t => t.id === id ? adjustTimer(t, durationMs) : t));
  }, []);

  const renameOne = useCallback((id: string, name: string) => {
    setTimers(prev => prev.map(t => t.id === id ? {...t, name} : t));
  }, []);

  return {timers, addTimer, removeTimer, toggleTimer, resetTimer: resetOne, adjustTimer: adjustOne, renameTimer: renameOne};
}
