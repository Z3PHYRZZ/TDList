export const FOCUS_MS = 25 * 60 * 1000;
export const BREAK_MS = 5 * 60 * 1000;

export type Phase = 'focus' | 'break';

/** A phase advances only when its remaining time reaches zero. */
export function phaseTransition(phase: Phase, remainingMs: number): Phase {
  return remainingMs > 0 ? phase : phase === 'focus' ? 'break' : 'focus';
}

export function durationFor(phase: Phase): number {
  return phase === 'focus' ? FOCUS_MS : BREAK_MS;
}

export function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
