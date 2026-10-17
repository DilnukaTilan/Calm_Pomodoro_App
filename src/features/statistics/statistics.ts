import type { SQLiteDatabase } from 'expo-sqlite';

import { getDatabase } from '../../lib/database.ts';
import { getLocalDateKey } from '../../lib/date.ts';

export type DailyFocusStat = {
  dateKey: string;
  sessions: number;
  focusSeconds: number;
};

export type FocusStatistics = {
  days: DailyFocusStat[];
  monthDays: DailyFocusStat[];
  today: DailyFocusStat;
  weekSessions: number;
  weekFocusSeconds: number;
  activeDays: number;
  allTimeSessions: number;
  allTimeFocusSeconds: number;
  hasLegacyCounts: boolean;
};

type SessionDailyRow = { local_date_key: string; sessions: number; focus_seconds: number };
type LegacyDailyRow = { local_date_key: string; completed_sessions: number };
type SessionTotalRow = { sessions: number; focus_seconds: number; unknown_sessions: number };
type LegacyTotalRow = { sessions: number };

export function lastSevenLocalDateKeys(today: Date): string[] {
  return Array.from({ length: 7 }, (_, index) => getLocalDateKey(
    new Date(today.getFullYear(), today.getMonth(), today.getDate() - 6 + index),
  ));
}

export function currentMonthLocalDateKeys(today: Date): string[] {
  const year = today.getFullYear();
  const month = today.getMonth();
  const dayCount = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: dayCount }, (_, index) => getLocalDateKey(new Date(year, month, index + 1)));
}

/** Fixed bands of recorded completed-focus seconds stay consistent across months. */
export function contributionLevel(focusSeconds: number): 0 | 1 | 2 | 3 | 4 {
  if (focusSeconds <= 0) return 0;
  if (focusSeconds < 60 * 60) return 1;
  if (focusSeconds < 2 * 60 * 60) return 2;
  if (focusSeconds < 3 * 60 * 60) return 3;
  return 4;
}

export function formatFocusTime(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0 ? `${hours} hr` : `${hours} hr ${remainder} min`;
}

export function formatStatisticsDate(dateKey: string): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
    .format(new Date(year, month - 1, day));
}

export async function loadFocusStatistics(today = new Date(), db?: SQLiteDatabase): Promise<FocusStatistics> {
  const connection = db ?? await getDatabase();
  const keys = lastSevenLocalDateKeys(today);
  const monthKeys = currentMonthLocalDateKeys(today);
  // Cover the full month plus any days of the weekly chart in the previous month.
  const firstKey = keys[0] < monthKeys[0] ? keys[0] : monthKeys[0];
  const lastKey = monthKeys[monthKeys.length - 1];
  const [sessionDays, legacyDays, sessionTotal, legacyTotal] = await Promise.all([
    connection.getAllAsync<SessionDailyRow>(`
      SELECT local_date_key, COUNT(*) AS sessions,
        COALESCE(SUM(duration_seconds), 0) AS focus_seconds
      FROM focus_sessions WHERE local_date_key BETWEEN ? AND ?
      GROUP BY local_date_key
    `, firstKey, lastKey),
    connection.getAllAsync<LegacyDailyRow>(`
      SELECT local_date_key, completed_sessions FROM legacy_daily_counts
      WHERE local_date_key BETWEEN ? AND ?
    `, firstKey, lastKey),
    connection.getFirstAsync<SessionTotalRow>(`
      SELECT COUNT(*) AS sessions, COALESCE(SUM(duration_seconds), 0) AS focus_seconds,
        SUM(CASE WHEN duration_seconds IS NULL THEN 1 ELSE 0 END) AS unknown_sessions
      FROM focus_sessions
    `),
    connection.getFirstAsync<LegacyTotalRow>(`
      SELECT COALESCE(SUM(completed_sessions), 0) AS sessions FROM legacy_daily_counts
    `),
  ]);

  const byDate = new Map([...keys, ...monthKeys].map((dateKey) => [dateKey, { dateKey, sessions: 0, focusSeconds: 0 }]));
  for (const row of sessionDays) {
    const day = byDate.get(row.local_date_key);
    if (day) {
      day.sessions += row.sessions;
      day.focusSeconds += row.focus_seconds;
    }
  }
  for (const row of legacyDays) {
    const day = byDate.get(row.local_date_key);
    if (day) day.sessions += row.completed_sessions;
  }
  const days = keys.map((key) => byDate.get(key)!);
  return {
    days,
    monthDays: monthKeys.map((key) => byDate.get(key)!),
    today: days[6],
    weekSessions: days.reduce((sum, day) => sum + day.sessions, 0),
    weekFocusSeconds: days.reduce((sum, day) => sum + day.focusSeconds, 0),
    activeDays: days.filter((day) => day.sessions > 0).length,
    allTimeSessions: (sessionTotal?.sessions ?? 0) + (legacyTotal?.sessions ?? 0),
    allTimeFocusSeconds: sessionTotal?.focus_seconds ?? 0,
    hasLegacyCounts: (legacyTotal?.sessions ?? 0) > 0 || (sessionTotal?.unknown_sessions ?? 0) > 0,
  };
}
