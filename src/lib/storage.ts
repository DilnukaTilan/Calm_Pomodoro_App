import type { SQLiteDatabase } from 'expo-sqlite';

import { DEFAULT_SETTINGS } from '../features/settings/settings.defaults.ts';
import type { PomodoroSettings } from '../features/settings/settings.types.ts';
import { validateSettings } from '../features/settings/settings.validation.ts';
import { createTimerRuntimeSnapshot, restoreTimerRuntime } from '../features/timer/timer.runtime.ts';
import type { TimerState } from '../features/timer/timer.types.ts';
import { getLocalDateKey } from './date.ts';
import { getDatabase, queueDatabaseWrite, SETTINGS_KEY, TIMER_RUNTIME_KEY } from './database.ts';

async function resolveDatabase(db?: SQLiteDatabase): Promise<SQLiteDatabase> {
  return db ?? getDatabase();
}

export async function loadSettings(db?: SQLiteDatabase): Promise<PomodoroSettings> {
  try {
    const row = await (await resolveDatabase(db)).getFirstAsync<{ value: string }>(
      'SELECT value FROM app_state WHERE key = ?', SETTINGS_KEY);
    return row ? validateSettings(JSON.parse(row.value) as unknown) : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: PomodoroSettings, db?: SQLiteDatabase): Promise<boolean> {
  try {
    await queueDatabaseWrite(async () => {
      await (await resolveDatabase(db)).runAsync(
        'INSERT INTO app_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        SETTINGS_KEY, JSON.stringify(validateSettings(settings)));
    });
    return true;
  } catch {
    return false;
  }
}

export async function loadTimerRuntime(
  settings: PomodoroSettings, nowMs: number, db?: SQLiteDatabase,
): Promise<TimerState> {
  try {
    const row = await (await resolveDatabase(db)).getFirstAsync<{ value: string }>(
      'SELECT value FROM app_state WHERE key = ?', TIMER_RUNTIME_KEY);
    return restoreTimerRuntime(row ? JSON.parse(row.value) as unknown : null, settings, nowMs);
  } catch {
    return restoreTimerRuntime(null, settings, nowMs);
  }
}

export async function saveTimerRuntime(
  state: TimerState, db?: SQLiteDatabase, nowMs = Date.now(),
): Promise<boolean> {
  try {
    await queueDatabaseWrite(async () => {
      await (await resolveDatabase(db)).runAsync(
        'INSERT INTO app_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        TIMER_RUNTIME_KEY, JSON.stringify(createTimerRuntimeSnapshot(state, nowMs)));
    });
    return true;
  } catch {
    return false;
  }
}

export async function loadDailyFocusCount(date: Date, db?: SQLiteDatabase): Promise<number> {
  try {
    const key = getLocalDateKey(date);
    const row = await (await resolveDatabase(db)).getFirstAsync<{ count: number }>(`
      SELECT (SELECT COUNT(*) FROM focus_sessions WHERE local_date_key = ?)
        + COALESCE((SELECT completed_sessions FROM legacy_daily_counts WHERE local_date_key = ?), 0) AS count
    `, key, key);
    return row?.count ?? 0;
  } catch {
    return 0;
  }
}

/** Record the completion and next phase together. A repeated session ID is harmless. */
export async function commitTimerCompletion(
  completed: TimerState, next: TimerState, db?: SQLiteDatabase,
): Promise<void> {
  await queueDatabaseWrite(async () => {
    const connection = await resolveDatabase(db);
    await connection.withExclusiveTransactionAsync(async (tx) => {
      if (completed.phase === 'focus' && completed.sessionId && completed.completedAtMs !== null) {
        await tx.runAsync(`
        INSERT INTO focus_sessions (session_id, completed_at_ms, local_date_key, duration_seconds)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(session_id) DO UPDATE SET
          completed_at_ms = excluded.completed_at_ms,
          duration_seconds = excluded.duration_seconds
        WHERE focus_sessions.duration_seconds IS NULL
        `, completed.sessionId, completed.completedAtMs,
        getLocalDateKey(new Date(completed.completedAtMs)), completed.durationSeconds);
      }
      await tx.runAsync(
        'INSERT INTO app_state (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        TIMER_RUNTIME_KEY, JSON.stringify(createTimerRuntimeSnapshot(next)));
    });
  });
}

export async function clearFocusStatistics(db?: SQLiteDatabase): Promise<void> {
  await queueDatabaseWrite(async () => {
    const connection = await resolveDatabase(db);
    await connection.withExclusiveTransactionAsync(async (tx) => {
      await tx.runAsync('DELETE FROM focus_sessions');
      await tx.runAsync('DELETE FROM legacy_daily_counts');
    });
  });
}
