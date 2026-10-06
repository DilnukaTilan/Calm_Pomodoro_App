import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_SETTINGS } from '../src/features/settings/settings.defaults.ts';
import { loadSettings, saveSettings, SETTINGS_STORAGE_KEY } from '../src/lib/storage.ts';
import { createDailyProgress } from '../src/lib/date.ts';
import { createInitialTimerState, timerReducer } from '../src/features/timer/timer.reducer.ts';
import {
  DAILY_PROGRESS_STORAGE_KEY, TIMER_RUNTIME_STORAGE_KEY,
  loadDailyProgress, loadTimerRuntime, saveDailyProgress, saveTimerRuntime,
} from '../src/lib/storage.ts';

test('loadSettings validates stored data and uses the versioned key', async () => {
  const storage = {
    async getItem(key) {
      assert.equal(key, '@calm-pomodoro/settings/v1');
      return JSON.stringify({ focusMinutes: 999, silent: true, theme: 'dark' });
    },
  };

  assert.equal(SETTINGS_STORAGE_KEY, '@calm-pomodoro/settings/v1');
  assert.deepEqual(await loadSettings(storage), {
    ...DEFAULT_SETTINGS,
    focusMinutes: 120,
    vibration: false,
    silent: true,
    theme: 'dark',
  });
});

test('loadSettings falls back on missing, malformed, or unreadable storage', async () => {
  for (const getItem of [
    async () => null,
    async () => '{broken',
    async () => { throw new Error('storage unavailable'); },
  ]) {
    assert.deepEqual(await loadSettings({ getItem }), DEFAULT_SETTINGS);
  }
});

test('saveSettings validates values and reports storage failure', async () => {
  let saved;
  const writable = {
    async setItem(key, value) {
      assert.equal(key, SETTINGS_STORAGE_KEY);
      saved = value;
    },
  };

  assert.equal(await saveSettings({ ...DEFAULT_SETTINGS, focusMinutes: 999 }, writable), true);
  assert.equal(JSON.parse(saved).focusMinutes, 120);
  assert.equal(await saveSettings(DEFAULT_SETTINGS, {
    async setItem() { throw new Error('storage full'); },
  }), false);
});

test('saved settings survive a fresh load through the storage adapter', async () => {
  const values = new Map();
  const storage = {
    async getItem(key) { return values.get(key) ?? null; },
    async setItem(key, value) { values.set(key, value); },
  };
  const updated = {
    ...DEFAULT_SETTINGS,
    focusMinutes: 35,
    shortBreakMinutes: 12,
    autoStartPomodoros: true,
    notificationSound: 'none',
    foregroundAlarm: true,
    theme: 'system',
    showGoalBadge: false,
  };

  assert.equal(await saveSettings(updated, storage), true);
  assert.deepEqual(await loadSettings(storage), updated);
});

test('daily progress and runtime use versioned keys and survive reload', async () => {
  const values = new Map();
  const storage = {
    async getItem(key) { return values.get(key) ?? null; },
    async setItem(key, value) { values.set(key, value); },
  };
  const date = new Date(2026, 9, 4);
  const progress = { ...createDailyProgress(date), completedFocusSessions: 2, lastCompletedFocusId: 'focus-2' };
  const running = timerReducer(createInitialTimerState(DEFAULT_SETTINGS), {
    type: 'START', nowMs: 1_000, sessionId: 'focus-3',
  });
  assert.equal(await saveDailyProgress(progress, storage), true);
  assert.equal(await saveTimerRuntime(running, storage), true);
  assert.ok(values.has(DAILY_PROGRESS_STORAGE_KEY));
  assert.ok(values.has(TIMER_RUNTIME_STORAGE_KEY));
  assert.deepEqual(await loadDailyProgress(date, storage), progress);
  assert.equal((await loadTimerRuntime(DEFAULT_SETTINGS, 501_000, storage)).remainingSeconds, 1000);
});
