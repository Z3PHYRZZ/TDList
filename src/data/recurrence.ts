export type Recurrence = 'daily' | 'weekly' | 'monthly' | null;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns the first occurrence strictly after `from`, anchored on `dueAt`.
 * Uses UTC arithmetic so DST never shifts the wall-clock time.
 */
export function nextOccurrence(dueAt: number | null, rule: Recurrence, from: number): number | null {
  if (dueAt === null || rule === null) return null;

  if (rule === 'daily' || rule === 'weekly') {
    const step = rule === 'daily' ? DAY_MS : 7 * DAY_MS;
    if (dueAt > from) return dueAt;
    const elapsed = from - dueAt;
    const jumps = Math.floor(elapsed / step) + 1;
    return dueAt + jumps * step;
  }

  // monthly: advance by calendar months, clamping the day to the target month's length
  const anchor = new Date(dueAt);
  const day = anchor.getUTCDate();
  const hour = anchor.getUTCHours();
  const minute = anchor.getUTCMinutes();
  const second = anchor.getUTCSeconds();
  const ms = anchor.getUTCMilliseconds();

  let cursor = new Date(anchor.getTime());
  // Fast-forward months until the candidate is strictly after `from`.
  while (cursor.getTime() <= from) {
    const y = cursor.getUTCFullYear();
    const m = cursor.getUTCMonth() + 1;
    const maxDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    cursor = new Date(Date.UTC(y, m, Math.min(day, maxDay), hour, minute, second, ms));
  }
  return cursor.getTime();
}
