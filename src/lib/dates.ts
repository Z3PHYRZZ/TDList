/** Local midnight of today in epoch milliseconds. */
export function startOfToday(now: Date = new Date()): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

/** True when the timestamp falls on a calendar day before today (past day/month/year). */
export function isPastDay(ts: number, now: Date = new Date()): boolean {
  return ts < startOfToday(now);
}

/** Format a timestamp for an HTML datetime-local input in local time (not UTC). */
export function toLocalInputValue(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Default due time for a new task: one hour from now, rounded to the minute (always future). */
export function defaultDueTimestamp(now: Date = new Date()): number {
  const d = new Date(now.getTime() + 60 * 60 * 1000);
  d.setSeconds(0, 0);
  return d.getTime();
}

export const PAST_DAY_MESSAGE = 'Cannot add tasks on previous days, months, or years.';

export function assertNotPastDay(ts: number | null | undefined, now: Date = new Date()): void {
  if (ts !== null && ts !== undefined && isPastDay(ts, now)) {
    throw new Error(PAST_DAY_MESSAGE);
  }
}
