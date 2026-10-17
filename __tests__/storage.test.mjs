import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

import { DEFAULT_SETTINGS } from '../src/features/settings/settings.defaults.ts';
import { contributionLevel, formatFocusTime, lastSevenLocalDateKeys, loadFocusStatistics } from '../src/features/statistics/statistics.ts';
import { createInitialTimerState, timerReducer } from '../src/features/timer/timer.reducer.ts';
import { initializeDatabase } from '../src/lib/database.ts';
import { getLocalDateKey } from '../src/lib/date.ts';
import {
  clearFocusStatistics, commitTimerCompletion, loadDailyFocusCount, loadSettings,
  loadTimerRuntime, saveSettings, saveTimerRuntime,
} from '../src/lib/storage.ts';

function memoryDatabase() {
  const sqlite = new DatabaseSync(':memory:');
  const adapter = {
    async execAsync(sql) { sqlite.exec(sql); },
    async runAsync(sql, ...params) { return sqlite.prepare(sql).run(...params); },
    async getFirstAsync(sql, ...params) { return sqlite.prepare(sql).get(...params) ?? null; },
    async getAllAsync(sql, ...params) { return sqlite.prepare(sql).all(...params); },
    async withExclusiveTransactionAsync(work) {
      sqlite.exec('BEGIN');
      try {
        await work(adapter);
        sqlite.exec('COMMIT');
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
    close() { sqlite.close(); },
  };
  return adapter;
}

test('SQLite migration preserves the old count once and validates settings', async () => {
  const db = memoryDatabase();
  const date = new Date(2026, 9, 11, 12);
  const dateKey = getLocalDateKey(date);
  const legacy = {
    settings: JSON.stringify({ focusMinutes: 999, theme: 'dark' }),
    daily: JSON.stringify({ localDateKey: dateKey, completedFocusSessions: 3, lastCompletedFocusId: 'old-3' }),
    runtime: null,
  };
  await initializeDatabase(db, legacy);
  await initializeDatabase(db, legacy);
  assert.equal((await loadSettings(db)).focusMinutes, 120);
  assert.equal((await loadSettings(db)).theme, 'dark');
  assert.equal(await loadDailyFocusCount(date, db), 3);
  const stats = await loadFocusStatistics(date, db);
  assert.equal(stats.today.sessions, 3);
  assert.equal(stats.today.focusSeconds, 0);
  assert.equal(stats.allTimeSessions, 3);
  assert.equal(stats.hasLegacyCounts, true);
  db.close();
});

test('malformed saved settings fall back safely', async () => {
  const db = memoryDatabase();
  await initializeDatabase(db, { settings: null, daily: null, runtime: null });
  await db.runAsync("UPDATE app_state SET value = '{broken' WHERE key = 'settings'");
  assert.deepEqual(await loadSettings(db), DEFAULT_SETTINGS);
  db.close();
});

test('manual phase selection persists without adding to or removing completed focus history', async () => {
  const db = memoryDatabase();
  await initializeDatabase(db, { settings: null, daily: null, runtime: null });
  const nowMs = new Date(2026, 9, 15, 12).getTime();
  const initial = createInitialTimerState(DEFAULT_SETTINGS);
  const finished = { ...initial, status: 'completed', remainingMs: 0, remainingSeconds: 0,
    sessionId: 'finished-focus', completedAtMs: nowMs - 1000 };
  const next = timerReducer(finished, { type: 'COMPLETE', nowMs, settings: DEFAULT_SETTINGS });
  await commitTimerCompletion(finished, next, db);
  const running = timerReducer({ ...initial, currentRound: 3 }, {
    type: 'START', nowMs, sessionId: 'unfinished-focus',
  });
  const selected = timerReducer(running, {
    type: 'SELECT_PHASE', phase: 'longBreak', nowMs: nowMs + 1000, settings: DEFAULT_SETTINGS,
  });
  await saveTimerRuntime(selected, db, nowMs + 1000);
  assert.deepEqual(await loadTimerRuntime(DEFAULT_SETTINGS, nowMs + 2000, db), selected);
  const stats = await loadFocusStatistics(new Date(nowMs), db);
  assert.equal(stats.today.sessions, 1);
  assert.equal(stats.today.focusSeconds, 1500);
  assert.equal(stats.allTimeSessions, 1);
  db.close();
});

test('a pending focus completion upgrades its migrated count without counting twice', async () => {
  const db = memoryDatabase();
  const startAt = new Date(2026, 9, 11, 10).getTime();
  const endAt = startAt + 25 * 60_000;
  await initializeDatabase(db, {
    settings: null,
    daily: JSON.stringify({ localDateKey: getLocalDateKey(new Date(endAt)), completedFocusSessions: 1, lastCompletedFocusId: 'focus-1' }),
    runtime: null,
  });
  const running = timerReducer(createInitialTimerState(DEFAULT_SETTINGS), { type: 'START', nowMs: startAt, sessionId: 'focus-1' });
  const completed = timerReducer(running, { type: 'TICK', nowMs: endAt });
  const next = timerReducer(completed, { type: 'COMPLETE', nowMs: endAt, settings: DEFAULT_SETTINGS });
  await commitTimerCompletion(completed, next, db);
  await commitTimerCompletion(completed, next, db);
  const stats = await loadFocusStatistics(new Date(endAt), db);
  assert.equal(stats.today.sessions, 1);
  assert.equal(stats.today.focusSeconds, 1500);
  assert.equal((await loadTimerRuntime(DEFAULT_SETTINGS, endAt, db)).phase, 'shortBreak');
  db.close();
});

test('statistics sum completed sessions by local date and clear without touching runtime or settings', async () => {
  const db = memoryDatabase();
  await initializeDatabase(db, { settings: null, daily: null, runtime: null });
  const today = new Date(2026, 9, 11, 12);
  await saveSettings({ ...DEFAULT_SETTINGS, focusMinutes: 35 }, db);
  const running = timerReducer(createInitialTimerState(DEFAULT_SETTINGS), {
    type: 'START', nowMs: today.getTime(), sessionId: 'in-progress',
  });
  await saveTimerRuntime(running, db, today.getTime());
  const sessionDay = new Date(2026, 9, 10, 11).getTime();
  for (const [id, completedAt] of [['a', sessionDay], ['b', sessionDay + 26 * 60_000], ['c', today.getTime()]]) {
    const state = { ...running, sessionId: id, status: 'completed', endAtMs: null,
      completedAtMs: completedAt, durationSeconds: 1500, remainingMs: 0, remainingSeconds: 0 };
    await commitTimerCompletion(state, createInitialTimerState(DEFAULT_SETTINGS), db);
  }
  const stats = await loadFocusStatistics(today, db);
  assert.equal(stats.weekSessions, 3);
  assert.equal(stats.weekFocusSeconds, 4500);
  assert.equal(stats.activeDays, 2);
  assert.equal(stats.today.sessions, 1);
  assert.equal(stats.allTimeSessions, 3);
  await saveTimerRuntime(running, db, today.getTime());
  const runtimeBeforeClear = await db.getFirstAsync("SELECT value FROM app_state WHERE key = 'timer-runtime'");
  await clearFocusStatistics(db);
  assert.equal((await loadFocusStatistics(today, db)).allTimeSessions, 0);
  assert.equal((await loadSettings(db)).focusMinutes, 35);
  assert.deepEqual(await db.getFirstAsync("SELECT value FROM app_state WHERE key = 'timer-runtime'"), runtimeBeforeClear);
  assert.equal((await loadTimerRuntime(DEFAULT_SETTINGS, today.getTime(), db)).sessionId, 'in-progress');
  db.close();
});

test('a focus session spanning midnight belongs to its local completion date', async () => {
  const db = memoryDatabase();
  await initializeDatabase(db, { settings: null, daily: null, runtime: null });
  const startedAt = new Date(2026, 9, 10, 23, 50).getTime();
  const endedAt = startedAt + 25 * 60_000;
  const running = timerReducer(createInitialTimerState(DEFAULT_SETTINGS), {
    type: 'START', nowMs: startedAt, sessionId: 'midnight-focus',
  });
  const completed = timerReducer(running, { type: 'TICK', nowMs: endedAt });
  const next = timerReducer(completed, { type: 'COMPLETE', nowMs: endedAt, settings: DEFAULT_SETTINGS });
  await commitTimerCompletion(completed, next, db);
  await commitTimerCompletion(completed, next, db);
  assert.equal(await loadDailyFocusCount(new Date(startedAt), db), 0);
  assert.equal(await loadDailyFocusCount(new Date(endedAt), db), 1);
  assert.equal((await loadFocusStatistics(new Date(endedAt), db)).today.focusSeconds, 1500);
  db.close();
});

test('local week keys survive month boundaries and focus time labels are concise', () => {
  const keys = lastSevenLocalDateKeys(new Date(2026, 9, 2));
  assert.deepEqual(keys, [
    '2026-09-26', '2026-09-27', '2026-09-28', '2026-09-29', '2026-09-30', '2026-10-01', '2026-10-02',
  ]);
  assert.equal(formatFocusTime(0), '0 min');
  assert.equal(formatFocusTime(75 * 60), '1 hr 15 min');
});

test('monthly statistics include the full month, legacy counts, and zero days without changing weekly totals', async () => {
  const db = memoryDatabase();
  try {
    await initializeDatabase(db, {
      settings: null,
      daily: JSON.stringify({ localDateKey: '2026-10-01', completedFocusSessions: 3, lastCompletedFocusId: 'legacy-last' }),
      runtime: null,
    });
    for (const [id, key] of [['previous', '2026-09-30'], ['first', '2026-10-01'], ['today', '2026-10-02']]) {
      await db.runAsync('INSERT INTO focus_sessions (session_id, local_date_key, duration_seconds) VALUES (?, ?, ?)', id, key, 1500);
    }
    const stats = await loadFocusStatistics(new Date(2026, 9, 2, 12), db);
    assert.equal(stats.monthDays.length, 31);
    assert.deepEqual(stats.monthDays[0], { dateKey: '2026-10-01', sessions: 4, focusSeconds: 1500 });
    assert.deepEqual(stats.monthDays[1], stats.today);
    assert.deepEqual(stats.monthDays.at(-1), { dateKey: '2026-10-31', sessions: 0, focusSeconds: 0 });
    assert.equal(stats.monthDays.reduce((sum, day) => sum + day.sessions, 0), 5);
    assert.equal(stats.weekSessions, 6);
    assert.equal(stats.allTimeSessions, 6);

    const later = await loadFocusStatistics(new Date(2026, 9, 25, 12), db);
    assert.equal(later.monthDays[0].sessions, 4);
    assert.equal(later.weekSessions, 0);

    const november = await loadFocusStatistics(new Date(2026, 10, 1), db);
    assert.equal(november.monthDays.length, 30);
    assert.equal(november.monthDays[0].dateKey, '2026-11-01');
    assert.ok(november.monthDays.every((day) => day.sessions === 0));

    await clearFocusStatistics(db);
    const cleared = await loadFocusStatistics(new Date(2026, 9, 2), db);
    assert.equal(cleared.monthDays.length, 31);
    assert.ok(cleared.monthDays.every((day) => day.sessions === 0 && day.focusSeconds === 0));
  } finally {
    db.close();
  }
});

test('monthly intensity uses recorded duration rather than session counts or estimated legacy time', async () => {
  const db = memoryDatabase();
  try {
    await initializeDatabase(db, {
      settings: null,
      daily: JSON.stringify({ localDateKey: '2026-10-01', completedFocusSessions: 10, lastCompletedFocusId: 'legacy-last' }),
      runtime: null,
    });
    for (const [id, key, seconds] of [
      ['short-a', '2026-10-02', 25 * 60], ['short-b', '2026-10-02', 25 * 60],
      ['long-a', '2026-10-03', 60 * 60], ['long-b', '2026-10-03', 60 * 60],
    ]) {
      await db.runAsync('INSERT INTO focus_sessions (session_id, local_date_key, duration_seconds) VALUES (?, ?, ?)', id, key, seconds);
    }
    const stats = await loadFocusStatistics(new Date(2026, 9, 3), db);
    const [legacy, shorter, longer] = stats.monthDays;
    assert.equal(legacy.sessions, 10);
    assert.equal(legacy.focusSeconds, 0);
    assert.equal(contributionLevel(legacy.focusSeconds), 0);
    assert.equal(shorter.sessions, longer.sessions);
    assert.equal(shorter.focusSeconds, 50 * 60);
    assert.equal(longer.focusSeconds, 2 * 60 * 60);
    assert.equal(contributionLevel(shorter.focusSeconds), 1);
    assert.equal(contributionLevel(longer.focusSeconds), 3);
    assert.equal(stats.monthDays.reduce((sum, day) => sum + day.focusSeconds, 0), 170 * 60);
    assert.equal(stats.allTimeSessions, 14);
    assert.equal(stats.hasLegacyCounts, true);
  } finally {
    db.close();
  }
});
