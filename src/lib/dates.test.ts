import {describe, expect, it} from 'vitest';
import {defaultDueTimestamp, isPastDay, startOfToday, toLocalInputValue} from './dates';

describe('past-day guards and local datetime formatting', () => {
  const now = new Date(2026, 11, 25, 14, 30, 0, 0); // Dec 25 2026 local

  it('blocks yesterday, last month, and last year but allows today and future', () => {
    expect(isPastDay(new Date(2026, 11, 24, 23, 59).getTime(), now)).toBe(true);
    expect(isPastDay(new Date(2026, 10, 10, 9, 0).getTime(), now)).toBe(true);
    expect(isPastDay(new Date(2025, 11, 25, 9, 0).getTime(), now)).toBe(true);
    expect(isPastDay(startOfToday(now), now)).toBe(false);
    expect(isPastDay(new Date(2026, 11, 26, 0, 0).getTime(), now)).toBe(false);
  });

  it('formats datetime-local in local time (round trip) and defaults due to the future', () => {
    const ts = new Date(2026, 11, 26, 9, 5).getTime();
    expect(toLocalInputValue(ts)).toBe('2026-12-26T09:05');
    expect(defaultDueTimestamp(now)).toBeGreaterThan(now.getTime());
    expect(isPastDay(defaultDueTimestamp(now), now)).toBe(false);
  });
});
