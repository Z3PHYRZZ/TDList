import {describe, expect, it} from 'vitest';
import {nextOccurrence} from './recurrence';

const UTC = (s: string) => Date.parse(s);

describe('nextOccurrence', () => {
  it('adds one day for a daily rule when from is the due instant', () => {
    const due = UTC('2026-01-10T09:00:00Z');
    expect(nextOccurrence(due, 'daily', due)).toBe(UTC('2026-01-11T09:00:00Z'));
  });

  it('adds seven days for a weekly rule when from is the due instant', () => {
    const due = UTC('2026-01-10T09:00:00Z');
    expect(nextOccurrence(due, 'weekly', due)).toBe(UTC('2026-01-17T09:00:00Z'));
  });

  it('adds one calendar month for a monthly rule, clamping month end', () => {
    const jan31 = UTC('2026-01-31T09:00:00Z');
    expect(nextOccurrence(jan31, 'monthly', jan31)).toBe(UTC('2026-02-28T09:00:00Z'));
  });

  it('returns null for a null rule', () => {
    expect(nextOccurrence(UTC('2026-01-10T09:00:00Z'), null, Date.now())).toBeNull();
  });

  it('returns null for a null due date', () => {
    expect(nextOccurrence(null, 'daily', Date.now())).toBeNull();
  });

  it('skips forward past `from` to the first future occurrence', () => {
    const due = UTC('2026-01-10T09:00:00Z');
    expect(nextOccurrence(due, 'daily', UTC('2026-01-15T00:00:00Z'))).toBe(UTC('2026-01-15T09:00:00Z'));
  });
});
