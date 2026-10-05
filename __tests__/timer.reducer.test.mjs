import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_SETTINGS } from '../src/features/settings/settings.defaults.ts';
import { createInitialTimerState, timerReducer } from '../src/features/timer/timer.reducer.ts';

const settings = DEFAULT_SETTINGS;

function completedState(phase, currentRound, currentSettings = settings) {
  const initial = createInitialTimerState(currentSettings);
  const durationSeconds = phase === 'focus' ? currentSettings.focusMinutes * 60
    : phase === 'shortBreak' ? currentSettings.shortBreakMinutes * 60
      : currentSettings.longBreakMinutes * 60;
  return {
    ...initial,
    phase,
    currentRound,
    status: 'completed',
    durationSeconds,
    remainingSeconds: 0,
    remainingMs: 0,
  };
}

test('start, tick, pause, resume and expiry use the deadline', () => {
  const initial = createInitialTimerState(settings);
  const running = timerReducer(initial, { type: 'START', nowMs: 10_000 });
  assert.equal(running.status, 'running');
  assert.equal(running.endAtMs, 1_510_000);
  assert.equal(timerReducer(running, { type: 'START', nowMs: 20_000 }), running);

  const ticked = timerReducer(running, { type: 'TICK', nowMs: 20_100 });
  assert.equal(ticked.remainingSeconds, 1490);
  const paused = timerReducer(ticked, { type: 'PAUSE', nowMs: 20_100 });
  assert.equal(paused.status, 'paused');
  assert.equal(paused.remainingSeconds, 1490);
  assert.equal(paused.remainingMs, 1_489_900);
  assert.equal(paused.endAtMs, null);
  assert.equal(timerReducer(paused, { type: 'TICK', nowMs: 100_000 }), paused);

  const resumed = timerReducer(paused, { type: 'RESUME', nowMs: 100_000 });
  assert.equal(resumed.endAtMs, 1_589_900);
  assert.equal(timerReducer(resumed, { type: 'TICK', nowMs: 1_600_000 }).status, 'completed');
  const completed = timerReducer(resumed, { type: 'TICK', nowMs: 1_600_000 });
  assert.equal(completed.remainingSeconds, 0);
  assert.equal(completed.endAtMs, null);
  assert.equal(timerReducer(completed, { type: 'TICK', nowMs: 1_700_000 }), completed);
});

test('repeated pauses preserve sub-second time instead of extending the session', () => {
  const started = timerReducer(createInitialTimerState(settings), { type: 'START', nowMs: 0 });
  const firstPause = timerReducer(started, { type: 'PAUSE', nowMs: 100 });
  const firstResume = timerReducer(firstPause, { type: 'RESUME', nowMs: 200 });
  const secondPause = timerReducer(firstResume, { type: 'PAUSE', nowMs: 300 });
  const secondResume = timerReducer(secondPause, { type: 'RESUME', nowMs: 400 });
  assert.equal(secondResume.endAtMs, 1_500_200);
});

test('a pause after the deadline completes rather than preserving extra time', () => {
  const running = timerReducer(createInitialTimerState(settings), { type: 'START', nowMs: 0 });
  const completed = timerReducer(running, { type: 'PAUSE', nowMs: 1_500_000 });
  assert.equal(completed.status, 'completed');
  assert.equal(completed.remainingSeconds, 0);
});

test('a delayed foreground tick catches up from the original deadline', () => {
  const started = timerReducer(createInitialTimerState(settings), { type: 'START', nowMs: 10_000 });
  const afterBackground = timerReducer(started, { type: 'TICK', nowMs: 1_000_250 });
  assert.equal(afterBackground.remainingSeconds, 510);
  assert.equal(afterBackground.endAtMs, 1_510_000);

  const expired = timerReducer(afterBackground, { type: 'TICK', nowMs: 1_510_001 });
  assert.equal(expired.status, 'completed');
  assert.equal(expired.remainingSeconds, 0);
});

test('each phase transition is handled once even after repeated completion dispatches', () => {
  const started = timerReducer(createInitialTimerState(settings), { type: 'START', nowMs: 0 });
  const expiredFocus = timerReducer(started, { type: 'TICK', nowMs: 1_500_000 });
  const breakRunning = timerReducer(expiredFocus, { type: 'COMPLETE', nowMs: 1_500_000, settings });
  assert.equal(breakRunning.phase, 'shortBreak');
  assert.equal(breakRunning.currentRound, 1);
  assert.equal(timerReducer(breakRunning, { type: 'COMPLETE', nowMs: 1_500_001, settings }), breakRunning);

  const expiredBreak = timerReducer(breakRunning, { type: 'TICK', nowMs: 1_800_000 });
  const nextFocus = timerReducer(expiredBreak, { type: 'COMPLETE', nowMs: 1_800_000, settings });
  assert.equal(nextFocus.phase, 'focus');
  assert.equal(nextFocus.currentRound, 2);
  assert.equal(timerReducer(nextFocus, { type: 'COMPLETE', nowMs: 1_800_001, settings }), nextFocus);
});

test('focus completion chooses short or long break and applies auto-start', () => {
  const shortBreak = timerReducer(completedState('focus', 1), { type: 'COMPLETE', nowMs: 10, settings });
  assert.equal(shortBreak.phase, 'shortBreak');
  assert.equal(shortBreak.currentRound, 1);
  assert.equal(shortBreak.status, 'running');
  assert.equal(shortBreak.endAtMs, 300_010);
  assert.equal(shortBreak.completionHandled, true);
  assert.equal(timerReducer(shortBreak, { type: 'COMPLETE', nowMs: 20, settings }), shortBreak);

  const longBreak = timerReducer(completedState('focus', 4), { type: 'COMPLETE', nowMs: 10, settings });
  assert.equal(longBreak.phase, 'longBreak');
  assert.equal(longBreak.currentRound, 4);
  assert.equal(longBreak.remainingSeconds, 900);

  const manualSettings = { ...settings, autoStartBreaks: false };
  const idle = timerReducer(completedState('focus', 1, manualSettings), {
    type: 'COMPLETE', nowMs: 10, settings: manualSettings,
  });
  assert.equal(idle.status, 'idle');
  assert.equal(idle.endAtMs, null);
});

test('break completion advances the cycle and honors auto-start Pomodoros', () => {
  const shortBreak = timerReducer(completedState('shortBreak', 2), { type: 'COMPLETE', nowMs: 100, settings });
  assert.equal(shortBreak.phase, 'focus');
  assert.equal(shortBreak.currentRound, 3);
  assert.equal(shortBreak.status, 'idle');

  const autoSettings = { ...settings, autoStartPomodoros: true };
  const longBreak = timerReducer(completedState('longBreak', 4, autoSettings), {
    type: 'COMPLETE', nowMs: 100, settings: autoSettings,
  });
  assert.equal(longBreak.phase, 'focus');
  assert.equal(longBreak.currentRound, 1);
  assert.equal(longBreak.status, 'running');
  assert.equal(longBreak.endAtMs, 1_500_100);
});

test('reset restores only the current phase and keeps the round', () => {
  const state = {
    ...completedState('shortBreak', 3), status: 'running', remainingSeconds: 17,
    remainingMs: 17_000, endAtMs: 8_000,
  };
  const reset = timerReducer(state, { type: 'RESET', settings });
  assert.equal(reset.phase, 'shortBreak');
  assert.equal(reset.currentRound, 3);
  assert.equal(reset.status, 'idle');
  assert.equal(reset.remainingSeconds, 300);
  assert.equal(reset.durationSeconds, 300);
  assert.equal(reset.endAtMs, null);
  assert.equal(reset.completionHandled, false);
});

test('round reset returns to round 1 without altering the timer or phase', () => {
  const running = timerReducer({ ...createInitialTimerState(settings), currentRound: 3 }, {
    type: 'START', nowMs: 10_000, sessionId: 'focus-3',
  });
  const resetRound = timerReducer(running, { type: 'RESET_ROUND' });
  assert.deepEqual(resetRound, { ...running, currentRound: 1 });
  assert.equal(timerReducer(resetRound, { type: 'RESET_ROUND' }), resetRound);

  const paused = timerReducer(running, { type: 'PAUSE', nowMs: 20_000 });
  assert.deepEqual(timerReducer(paused, { type: 'RESET_ROUND' }), { ...paused, currentRound: 1 });
  const idle = { ...createInitialTimerState(settings), currentRound: 4 };
  assert.deepEqual(timerReducer(idle, { type: 'RESET_ROUND' }), { ...idle, currentRound: 1 });
});

test('day change resets only the round and preserves an active countdown', () => {
  const running = timerReducer({ ...createInitialTimerState(settings), currentRound: 3 }, {
    type: 'START', nowMs: 10_000, sessionId: 'focus-3',
  });
  const nextDay = timerReducer(running, { type: 'DAY_CHANGED' });
  assert.equal(nextDay.currentRound, 1);
  assert.equal(nextDay.phase, 'focus');
  assert.equal(nextDay.status, 'running');
  assert.equal(nextDay.endAtMs, running.endAtMs);
  assert.equal(nextDay.remainingMs, running.remainingMs);
  assert.equal(nextDay.sessionId, running.sessionId);
  assert.equal(timerReducer(nextDay, { type: 'DAY_CHANGED' }), nextDay);
});

test('settings update idle duration and clamp round without changing an active countdown', () => {
  const updated = { ...settings, focusMinutes: 30, roundsBeforeLongBreak: 2 };
  const idle = timerReducer({ ...createInitialTimerState(settings), currentRound: 4 }, {
    type: 'SETTINGS_CHANGED', settings: updated,
  });
  assert.equal(idle.currentRound, 2);
  assert.equal(idle.remainingSeconds, 1800);
  assert.equal(idle.durationSeconds, 1800);

  const running = timerReducer(createInitialTimerState(settings), { type: 'START', nowMs: 0 });
  const unchanged = timerReducer({ ...running, currentRound: 4 }, { type: 'SETTINGS_CHANGED', settings: updated });
  assert.equal(unchanged.currentRound, 2);
  assert.equal(unchanged.remainingSeconds, 1500);
  assert.equal(unchanged.durationSeconds, 1500);
  assert.equal(unchanged.endAtMs, 1_500_000);

  const paused = timerReducer(running, { type: 'PAUSE', nowMs: 100_000 });
  const pausedAfterSettings = timerReducer(paused, { type: 'SETTINGS_CHANGED', settings: updated });
  assert.equal(pausedAfterSettings.remainingSeconds, 1400);
  assert.equal(pausedAfterSettings.durationSeconds, 1500);
  assert.equal(pausedAfterSettings.endAtMs, null);
});
