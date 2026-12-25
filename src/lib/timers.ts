export interface TimerItem {
  id: string;
  name: string;
  durationMs: number;
  remainingMs: number;
  running: boolean;
  endsAt: number | null;
}

export const DEFAULT_TIMER_MS = 25 * 60 * 1000;

export function createTimer(name: string, durationMs: number = DEFAULT_TIMER_MS, id: string = crypto.randomUUID()): TimerItem {
  return {id, name, durationMs, remainingMs: durationMs, running: false, endsAt: null};
}

export function remainingNow(t: TimerItem, now: number): number {
  if (!t.running || t.endsAt === null) return t.remainingMs;
  return Math.max(0, t.endsAt - now);
}

export function startTimer(t: TimerItem, now: number): TimerItem {
  const base = t.remainingMs > 0 ? t.remainingMs : t.durationMs;
  return {...t, remainingMs: base, running: true, endsAt: now + base};
}

export function pauseTimer(t: TimerItem, now: number): TimerItem {
  return {...t, remainingMs: remainingNow(t, now), running: false, endsAt: null};
}

export function resetTimer(t: TimerItem): TimerItem {
  return {...t, running: false, remainingMs: t.durationMs, endsAt: null};
}

export function adjustTimer(t: TimerItem, durationMs: number): TimerItem {
  const clamped = Math.max(1000, Math.min(24 * 60 * 60 * 1000, Math.round(durationMs)));
  return {...t, durationMs: clamped, remainingMs: clamped, running: false, endsAt: null};
}

export function tickTimers(list: TimerItem[], now: number): {next: TimerItem[]; finished: string[]} {
  const finished: string[] = [];
  const next = list.map(t => {
    if (!t.running) return t;
    const rem = remainingNow(t, now);
    if (rem > 0) return {...t, remainingMs: rem};
    finished.push(t.name);
    return {...t, remainingMs: 0, running: false, endsAt: null};
  });
  return {next, finished};
}

export function formatTimer(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
