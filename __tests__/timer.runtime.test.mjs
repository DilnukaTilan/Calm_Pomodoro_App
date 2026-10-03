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
