export function getLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface DailyProgress {
  localDateKey: string;
  completedFocusSessions: number;
  /** Prevents replaying a completion after a process restart. */
  lastCompletedFocusId: string | null;
}

export function createDailyProgress(date: Date): DailyProgress {
  return { localDateKey: getLocalDateKey(date), completedFocusSessions: 0, lastCompletedFocusId: null };
}

export function rollDailyProgress(progress: DailyProgress, date: Date): DailyProgress {
  return progress.localDateKey === getLocalDateKey(date) ? progress : createDailyProgress(date);
}

export function recordFocusCompletion(progress: DailyProgress, date: Date, sessionId: string): DailyProgress {
  const today = rollDailyProgress(progress, date);
  if (today.lastCompletedFocusId === sessionId) return today;
  return {
    ...today,
    completedFocusSessions: today.completedFocusSessions + 1,
    lastCompletedFocusId: sessionId,
  };
}

export function validateDailyProgress(value: unknown, date: Date): DailyProgress {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return createDailyProgress(date);
  const input = value as Record<string, unknown>;
  const count = input.completedFocusSessions;
  const key = input.localDateKey;
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)
    || typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) {
    return createDailyProgress(date);
  }
  const lastCompletedFocusId = typeof input.lastCompletedFocusId === 'string'
    && input.lastCompletedFocusId.length > 0 && input.lastCompletedFocusId.length <= 200
    ? input.lastCompletedFocusId : null;
  return rollDailyProgress({ localDateKey: key, completedFocusSessions: count, lastCompletedFocusId }, date);
}
