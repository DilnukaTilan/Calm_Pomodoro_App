import type { SQLiteDatabase } from 'expo-sqlite';

import { DEFAULT_SETTINGS } from '../features/settings/settings.defaults.ts';
import { validateSettings } from '../features/settings/settings.validation.ts';

const LEGACY_SETTINGS_KEY = '@calm-pomodoro/settings/v1';
const LEGACY_DAILY_KEY = '@calm-pomodoro/daily-progress/v1';
const LEGACY_RUNTIME_KEY = '@calm-pomodoro/timer-runtime/v1';

export const SETTINGS_KEY = 'settings';
export const TIMER_RUNTIME_KEY = 'timer-runtime';

export type LegacyValues = {
  settings: string | null;
  daily: string | null;
  runtime: string | null;
};

let databasePromise: Promise<SQLiteDatabase> | null = null;
let writeQueue: Promise<unknown> = Promise.resolve();

/** Serialize app writes so an exclusive completion transaction cannot race a settings write. */
export function queueDatabaseWrite<T>(work: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(work, work);
  writeQueue = result.then(() => undefined, () => undefined);
  return result;
}

function parseObject(raw: string | null): Record<string, unknown> | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    return typeof value === 'object' && value !== null && !Array.isArray(value)
      ? value as Record<string, unknown> : null;
  } catch {
    return null;
  }
}

/** Creates the native database and copies the old key-value state only once. */
export async function initializeDatabase(db: SQLiteDatabase, legacy: LegacyValues): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS app_state (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS focus_sessions (
      session_id TEXT PRIMARY KEY NOT NULL,
      completed_at_ms INTEGER,
      local_date_key TEXT NOT NULL,
      duration_seconds INTEGER
    );
    CREATE INDEX IF NOT EXISTS focus_sessions_date_idx ON focus_sessions(local_date_key);
    CREATE TABLE IF NOT EXISTS legacy_daily_counts (
      local_date_key TEXT PRIMARY KEY NOT NULL,
      completed_sessions INTEGER NOT NULL CHECK (completed_sessions >= 0)
    );
  `);

  const migrated = await db.getFirstAsync<{ value: string }>(
    "SELECT value FROM app_state WHERE key = 'legacy-migrated'",
  );
  if (migrated) return;

  const oldSettings = parseObject(legacy.settings);
  const settings = validateSettings(oldSettings ?? DEFAULT_SETTINGS);
  const oldDaily = parseObject(legacy.daily);
  const dateKey = oldDaily?.localDateKey;
  const count = oldDaily?.completedFocusSessions;
  const completedId = oldDaily?.lastCompletedFocusId;
  const validDaily = typeof dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)
    && typeof count === 'number' && Number.isSafeInteger(count) && count >= 0;
  const lastId = typeof completedId === 'string' && completedId.length > 0 && completedId.length <= 200
    ? completedId : null;
  const oldRuntime = parseObject(legacy.runtime);

  await db.withExclusiveTransactionAsync(async (tx) => {
    await tx.runAsync('INSERT OR IGNORE INTO app_state (key, value) VALUES (?, ?)',
      SETTINGS_KEY, JSON.stringify(settings));
    if (oldRuntime) {
      await tx.runAsync('INSERT OR IGNORE INTO app_state (key, value) VALUES (?, ?)',
        TIMER_RUNTIME_KEY, JSON.stringify(oldRuntime));
    }
    if (validDaily) {
      const historicalCount = count - (count > 0 && lastId ? 1 : 0);
      if (historicalCount > 0) {
        await tx.runAsync('INSERT OR IGNORE INTO legacy_daily_counts (local_date_key, completed_sessions) VALUES (?, ?)',
          dateKey, historicalCount);
      }
      // Preserve the last ID as a count-only row. A pending replay can fill in its duration.
      if (count > 0 && lastId) {
        await tx.runAsync('INSERT OR IGNORE INTO focus_sessions (session_id, completed_at_ms, local_date_key, duration_seconds) VALUES (?, NULL, ?, NULL)',
          lastId, dateKey);
      }
    }
    await tx.runAsync("INSERT INTO app_state (key, value) VALUES ('legacy-migrated', '1')");
  });
}

export function getDatabase(): Promise<SQLiteDatabase> {
  databasePromise ??= (async () => {
    const [{ openDatabaseAsync }, { default: AsyncStorage }] = await Promise.all([
      import('expo-sqlite'),
      import('@react-native-async-storage/async-storage'),
    ]);
    const db = await openDatabaseAsync('calm-pomodoro.db');
    const [settings, daily, runtime] = await Promise.all([
      AsyncStorage.getItem(LEGACY_SETTINGS_KEY).catch(() => null),
      AsyncStorage.getItem(LEGACY_DAILY_KEY).catch(() => null),
      AsyncStorage.getItem(LEGACY_RUNTIME_KEY).catch(() => null),
    ]);
    await initializeDatabase(db, { settings, daily, runtime });
    // The migration marker is committed before removing old copies.
    await Promise.allSettled([
      AsyncStorage.removeItem(LEGACY_SETTINGS_KEY),
      AsyncStorage.removeItem(LEGACY_DAILY_KEY),
      AsyncStorage.removeItem(LEGACY_RUNTIME_KEY),
    ]);
    return db;
  })().catch((error: unknown) => {
    databasePromise = null;
    throw error;
  });
  return databasePromise;
}
