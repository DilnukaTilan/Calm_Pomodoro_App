import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_SETTINGS } from '../src/features/settings/settings.defaults.ts';
import {
  canCapturePhaseSwipe, getAdjacentPhase, getPhaseSwipeDirection, isTouchInsideTimerRing,
} from '../src/features/timer/timer.phaseSelection.ts';
import { applyNativeTimerSnapshot } from '../src/features/timer/timer.notification.ts';
import { createInitialTimerState, timerReducer } from '../src/features/timer/timer.reducer.ts';
import { createTimerRuntimeSnapshot, restoreTimerRuntime } from '../src/features/timer/timer.runtime.ts';

const settings = { ...DEFAULT_SETTINGS, focusMinutes: 35, shortBreakMinutes: 7, longBreakMinutes: 20,
  autoStartBreaks: true, autoStartPomodoros: true };
const durations = { focus: 2100, shortBreak: 420, longBreak: 1200 };
const initial = () => ({ ...createInitialTimerState(settings), currentRound: 3 });
const select = (state, phase, nowMs = 20_000) => timerReducer(state, {
  type: 'SELECT_PHASE', phase, settings, nowMs,
});

test('left and right swipes cycle all three phases, including wraparound', () => {
  assert.equal(getPhaseSwipeDirection(-80, 5), 'next');
  assert.equal(getPhaseSwipeDirection(80, -5), 'previous');
  assert.equal(getAdjacentPhase('focus', 'next'), 'shortBreak');
  assert.equal(getAdjacentPhase('shortBreak', 'next'), 'longBreak');
  assert.equal(getAdjacentPhase('longBreak', 'next'), 'focus');
  assert.equal(getAdjacentPhase('focus', 'previous'), 'longBreak');
  assert.equal(getAdjacentPhase('longBreak', 'previous'), 'shortBreak');
  assert.equal(getAdjacentPhase('shortBreak', 'previous'), 'focus');
});

test('tap jitter, vertical scrolling, diagonal movement and multitouch do not select a phase', () => {
  for (const [dx, dy] of [[0, 0], [10, 1], [39, 0], [5, 100], [80, 80], [-60, 45], [NaN, 0]]) {
    assert.equal(getPhaseSwipeDirection(dx, dy), null);
  }
  assert.equal(canCapturePhaseSwipe(15, 2, 1), true);
  assert.equal(canCapturePhaseSwipe(11, 0, 1), false);
  assert.equal(canCapturePhaseSwipe(15, 25, 1), false);
  assert.equal(canCapturePhaseSwipe(50, 0, 2), false);
  assert.equal(canCapturePhaseSwipe(50, 0, 0), false);
  assert.equal(getPhaseSwipeDirection(-40, 0), 'next');
});

test('a swipe must start inside the circular ring, not its bounding-square corners', () => {
  for (const diameter of [230, 277, 330]) {
    assert.equal(isTouchInsideTimerRing(diameter / 2, diameter / 2, diameter), true);
    assert.equal(isTouchInsideTimerRing(diameter / 2, 0, diameter), true);
    assert.equal(isTouchInsideTimerRing(0, 0, diameter), false);
    assert.equal(isTouchInsideTimerRing(diameter, diameter, diameter), false);
  }
});

test('manual phase selection uses configured durations and preserves the round without auto-start', () => {
  for (const source of Object.keys(durations)) {
    for (const target of Object.keys(durations).filter(phase => phase !== source)) {
      const idle = { ...initial(), phase: source, durationSeconds: durations[source],
        remainingSeconds: durations[source], remainingMs: durations[source] * 1000 };
      const running = timerReducer(idle, { type: 'START', nowMs: 10_000, sessionId: 'unfinished' });
      const paused = timerReducer(running, { type: 'PAUSE', nowMs: 10_123 });
      for (const state of [idle, running, paused]) {
        const selected = select(state, target);
        assert.deepEqual(selected, {
          ...initial(), phase: target, status: 'idle', remainingSeconds: durations[target],
          remainingMs: durations[target] * 1000, durationSeconds: durations[target],
        });
      }
    }
  }
});

test('stale ticks, completion dispatches and native actions cannot complete an abandoned session', () => {
  const running = timerReducer(initial(), { type: 'START', nowMs: 10_000, sessionId: 'abandoned' });
  const selected = select(running, 'shortBreak');
  assert.equal(timerReducer(selected, { type: 'TICK', nowMs: running.endAtMs }), selected);
  assert.equal(timerReducer(selected, { type: 'COMPLETE', nowMs: running.endAtMs, settings }), selected);
  for (const status of ['running', 'paused', 'canceled', 'expired']) {
    assert.equal(applyNativeTimerSnapshot(selected, {
      sessionId: running.sessionId, phase: running.phase, status,
      durationSeconds: running.durationSeconds, timeMs: running.endAtMs,
    }, settings, running.endAtMs), selected);
  }
  const restarted = timerReducer(select(selected, 'focus'), {
    type: 'START', nowMs: 30_000, sessionId: 'fresh-focus',
  });
  assert.notEqual(restarted.sessionId, running.sessionId);
  assert.equal(applyNativeTimerSnapshot(restarted, {
    sessionId: running.sessionId, phase: running.phase, status: 'expired',
    durationSeconds: running.durationSeconds, timeMs: running.endAtMs,
  }, settings, 30_000), restarted);
});

test('an already expired phase completes once before accepting a manual selection', () => {
  const running = timerReducer(initial(), { type: 'START', nowMs: 10_000, sessionId: 'finished' });
  const completed = select(running, 'longBreak', running.endAtMs);
  assert.equal(completed.status, 'completed');
  assert.equal(completed.phase, 'focus');
  assert.equal(completed.completedAtMs, running.endAtMs);
  assert.equal(completed.sessionId, 'finished');
  assert.equal(select(completed, 'shortBreak', running.endAtMs + 1), completed);
  const next = timerReducer(completed, { type: 'COMPLETE', nowMs: running.endAtMs + 1, settings });
  const selected = select(next, 'longBreak', running.endAtMs + 2);
  assert.equal(selected.phase, 'longBreak');
  assert.equal(selected.status, 'idle');
  assert.equal(selected.currentRound, 3);
  assert.equal(timerReducer(selected, { type: 'COMPLETE', nowMs: running.endAtMs + 3, settings }), selected);
});

test('reselecting the active phase leaves its countdown untouched', () => {
  const running = timerReducer(initial(), { type: 'START', nowMs: 10_000, sessionId: 'focus-3' });
  assert.equal(select(running, 'focus'), running);
});

test('a manually selected phase survives restore with no previous countdown or completion ID', () => {
  const nowMs = new Date(2026, 9, 15, 12).getTime();
  const running = timerReducer(initial(), { type: 'START', nowMs, sessionId: 'old-focus' });
  for (const phase of ['shortBreak', 'longBreak']) {
    const selected = select(running, phase, nowMs + 1000);
    const restored = restoreTimerRuntime(createTimerRuntimeSnapshot(selected, nowMs), settings, nowMs + 2000);
    assert.deepEqual(restored, selected);
  }
});
