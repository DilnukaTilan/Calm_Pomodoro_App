import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_SETTINGS } from '../src/features/settings/settings.defaults.ts';
import { applyNativeTimerSnapshot } from '../src/features/timer/timer.notification.ts';
import { createInitialTimerState, timerReducer } from '../src/features/timer/timer.reducer.ts';

const start = () => timerReducer(createInitialTimerState(DEFAULT_SETTINGS), {
  type: 'START', nowMs: 10_000, sessionId: 'focus-1',
});
const notification = (status, timeMs) => ({
  sessionId: 'focus-1', phase: 'focus', status, durationSeconds: 1500, timeMs,
});

test('background notification pause preserves exact remaining time', () => {
  const paused = applyNativeTimerSnapshot(start(), notification('paused', 1_234_567), DEFAULT_SETTINGS, 900_000);
  assert.equal(paused.status, 'paused');
  assert.equal(paused.remainingMs, 1_234_567);
  assert.equal(paused.remainingSeconds, 1235);
  assert.equal(paused.endAtMs, null);
});

test('notification resume restores its native deadline', () => {
  const paused = applyNativeTimerSnapshot(start(), notification('paused', 1_000_000), DEFAULT_SETTINGS, 100_000);
  const running = applyNativeTimerSnapshot(paused, notification('running', 1_200_000), DEFAULT_SETTINGS, 500_000);
  assert.equal(running.status, 'running');
  assert.equal(running.endAtMs, 1_200_000);
  assert.equal(running.remainingSeconds, 700);
});

test('notification cancel resets the current phase without changing its round', () => {
  const running = { ...start(), phase: 'shortBreak', currentRound: 3, durationSeconds: 300 };
  const canceled = applyNativeTimerSnapshot(running, {
    ...notification('canceled', 0), phase: 'shortBreak', durationSeconds: 300,
  }, DEFAULT_SETTINGS, 30_000);
  assert.equal(canceled.status, 'idle');
  assert.equal(canceled.phase, 'shortBreak');
  assert.equal(canceled.currentRound, 3);
  assert.equal(canceled.remainingSeconds, 300);
});

test('stale actions from a previous session cannot change the current timer', () => {
  const running = start();
  assert.equal(applyNativeTimerSnapshot(running, {
    ...notification('canceled', 0), sessionId: 'old-session',
  }, DEFAULT_SETTINGS, 30_000), running);
});

test('expired native countdown completes only once', () => {
  const running = start();
  const completed = applyNativeTimerSnapshot(running, notification('expired', running.endAtMs),
    DEFAULT_SETTINGS, running.endAtMs + 100);
  assert.equal(completed.status, 'completed');
  assert.equal(completed.completedAtMs, running.endAtMs);
  assert.equal(applyNativeTimerSnapshot(completed, notification('expired', running.endAtMs),
    DEFAULT_SETTINGS, running.endAtMs + 200), completed);
});
