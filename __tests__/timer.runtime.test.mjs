import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_SETTINGS } from '../src/features/settings/settings.defaults.ts';
import { createInitialTimerState, timerReducer } from '../src/features/timer/timer.reducer.ts';
import { createTimerRuntimeSnapshot, restoreTimerRuntime } from '../src/features/timer/timer.runtime.ts';

test('running restore derives remaining time from the stored deadline', () => {
  const started = timerReducer(createInitialTimerState(DEFAULT_SETTINGS), {
    type: 'START', nowMs: 1_000, sessionId: 'focus-1',
  });
  const snapshot = { ...createTimerRuntimeSnapshot(started), remainingMs: 1_500_000 };
  const restored = restoreTimerRuntime(snapshot, DEFAULT_SETTINGS, 501_100);
  assert.equal(restored.status, 'running');
  assert.equal(restored.remainingSeconds, 1000);
  assert.equal(restored.remainingMs, 999_900);
  assert.equal(restored.endAtMs, 1_501_000);

  const expired = restoreTimerRuntime(snapshot, DEFAULT_SETTINGS, 1_501_001);
  assert.equal(expired.status, 'completed');
  assert.equal(expired.completedAtMs, 1_501_000);
  assert.equal(expired.sessionId, 'focus-1');
});

test('paused restore keeps the exact remaining milliseconds', () => {
  const started = timerReducer(createInitialTimerState(DEFAULT_SETTINGS), {
    type: 'START', nowMs: 1_000, sessionId: 'focus-1',
  });
  const paused = timerReducer(started, { type: 'PAUSE', nowMs: 1_101 });
  const restored = restoreTimerRuntime(createTimerRuntimeSnapshot(paused), DEFAULT_SETTINGS, 99_999_999);
  assert.equal(restored.status, 'paused');
  assert.equal(restored.remainingMs, 1_499_899);
  assert.equal(restored.endAtMs, null);
});

test('invalid snapshots fall back safely and idle restore uses current settings', () => {
  const initial = createInitialTimerState(DEFAULT_SETTINGS);
  assert.deepEqual(restoreTimerRuntime({ status: 'running', phase: 'focus' }, DEFAULT_SETTINGS, 100), initial);
  const malformed = { ...createTimerRuntimeSnapshot(initial), status: 'running', endAtMs: 'tomorrow' };
  assert.deepEqual(restoreTimerRuntime(malformed, DEFAULT_SETTINGS, 100), initial);
  assert.deepEqual(restoreTimerRuntime({ ...malformed, sessionId: 'focus-1', endAtMs: 999_999_999 },
    DEFAULT_SETTINGS, 100), initial);
  const updated = { ...DEFAULT_SETTINGS, focusMinutes: 30 };
  const idle = restoreTimerRuntime(createTimerRuntimeSnapshot(initial), updated, 100);
  assert.equal(idle.remainingSeconds, 1800);
});

test('restoring on a new local day resets the round while preserving timer state', () => {
  const beforeMidnight = new Date(2026, 9, 4, 23, 55).getTime();
  const afterMidnight = new Date(2026, 9, 5, 0, 5).getTime();
  const running = timerReducer({ ...createInitialTimerState(DEFAULT_SETTINGS), currentRound: 3 }, {
    type: 'START', nowMs: beforeMidnight, sessionId: 'focus-3',
  });
  const snapshot = createTimerRuntimeSnapshot(running, beforeMidnight);
  assert.equal(restoreTimerRuntime(snapshot, DEFAULT_SETTINGS, beforeMidnight + 1_000).currentRound, 3);

  const restored = restoreTimerRuntime(snapshot, DEFAULT_SETTINGS, afterMidnight);
  assert.equal(restored.currentRound, 1);
  assert.equal(restored.status, 'running');
  assert.equal(restored.endAtMs, running.endAtMs);
  assert.equal(restored.remainingSeconds, 900);

  const paused = timerReducer(running, { type: 'PAUSE', nowMs: beforeMidnight + 1_000 });
  const restoredPaused = restoreTimerRuntime(createTimerRuntimeSnapshot(paused, beforeMidnight),
    DEFAULT_SETTINGS, afterMidnight);
  assert.equal(restoredPaused.currentRound, 1);
  assert.equal(restoredPaused.status, 'paused');
  assert.equal(restoredPaused.remainingMs, paused.remainingMs);
});

test('legacy runtime snapshots without a date reset their round', () => {
  const nowMs = new Date(2026, 9, 5, 12).getTime();
  const state = { ...createInitialTimerState(DEFAULT_SETTINGS), currentRound: 4 };
  const legacySnapshot = { ...createTimerRuntimeSnapshot(state, nowMs) };
  delete legacySnapshot.localDateKey;
  assert.equal(restoreTimerRuntime(legacySnapshot, DEFAULT_SETTINGS, nowMs).currentRound, 1);
});

test('manually reset round is preserved in a runtime snapshot', () => {
  const nowMs = new Date(2026, 9, 5, 12).getTime();
  const running = timerReducer({ ...createInitialTimerState(DEFAULT_SETTINGS), currentRound: 3 }, {
    type: 'START', nowMs, sessionId: 'focus-3',
  });
  const resetRound = timerReducer(running, { type: 'RESET_ROUND' });
  const restored = restoreTimerRuntime(createTimerRuntimeSnapshot(resetRound, nowMs), DEFAULT_SETTINGS, nowMs + 1_000);
  assert.equal(restored.currentRound, 1);
  assert.equal(restored.status, 'running');
  assert.equal(restored.endAtMs, running.endAtMs);
});
