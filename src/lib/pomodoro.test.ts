import {describe, expect, it} from 'vitest';
import {phaseTransition, formatRemaining, FOCUS_MS, BREAK_MS} from './pomodoro';

describe('pomodoro library', () => {
  it('focus completes into break, break into focus', () => {
    expect(phaseTransition('focus', 0)).toBe('break');
    expect(phaseTransition('break', 0)).toBe('focus');
    expect(phaseTransition('focus', 1000)).toBe('focus');
  });

  it('formats remaining time as mm:ss', () => {
    expect(formatRemaining(FOCUS_MS)).toBe('25:00');
    expect(formatRemaining(BREAK_MS)).toBe('05:00');
    expect(formatRemaining(61000)).toBe('01:01');
    expect(formatRemaining(0)).toBe('00:00');
  });

  it('clamps negative remaining to zero', () => {
    expect(formatRemaining(-500)).toBe('00:00');
  });
});
