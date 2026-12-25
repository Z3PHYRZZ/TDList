import {describe, expect, it} from 'vitest';
import {adjustTimer, createTimer, formatTimer, pauseTimer, resetTimer, startTimer, tickTimers} from './timers';

describe('multi-timer logic', () => {
  it('runs multiple timers independently at the same time', () => {
    const t1 = createTimer('A', 10 * 60000, 'a');
    const t2 = createTimer('B', 20 * 60000, 'b');
    let list = [startTimer(t1, 1000), t2];
    list = list.map(t => startTimer(t, 1000));
    const {next} = tickTimers(list, 4000); // 3s elapsed
    expect(next[0].remainingMs).toBe(10 * 60000 - 3000);
    expect(next[1].remainingMs).toBe(20 * 60000 - 3000);
    expect(next.every(t => t.running)).toBe(true);
  });

  it('reset restores configured duration and stops, adjust changes duration', () => {
    let t = startTimer(createTimer('X', 15 * 60000), 0);
    t = tickTimers([t], 60000).next[0];
    t = pauseTimer(t, 60000);
    expect(t.remainingMs).toBe(14 * 60000);
    t = resetTimer(t);
    expect(t).toMatchObject({remainingMs: 15 * 60000, durationMs: 15 * 60000, running: false});
    t = adjustTimer(t, 5 * 60000);
    expect(t).toMatchObject({remainingMs: 5 * 60000, durationMs: 5 * 60000, running: false});
  });

  it('finishes once at zero and reports the label', () => {
    const t = startTimer(createTimer('Boil egg', 60000), 1000);
    const done = tickTimers([t], 62000);
    expect(done.finished).toEqual(['Boil egg']);
    expect(done.next[0]).toMatchObject({running: false, remainingMs: 0});
    expect(formatTimer(done.next[0].remainingMs)).toBe('00:00');
  });
});
