import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_SETTINGS } from '../src/features/settings/settings.defaults.ts';
import {
  getNextTransition,
  getPhaseDurationSeconds,
  getRemainingSeconds,
  shouldAutoStart,
} from '../src/features/timer/timer.logic.ts';
import {
  selectFormattedTime,
  selectNextPhase,
  selectProgress,
  selectRemainingSeconds,
  selectShowGoalBadge,
} from '../src/features/timer/timer.selectors.ts';
import { createInitialTimerState } from '../src/features/timer/timer.reducer.ts';
import { formatDuration } from '../src/utils/formatDuration.ts';

test('phase durations come from settings', () => {
  const settings = { ...DEFAULT_SETTINGS, focusMinutes: 35, shortBreakMinutes: 7, longBreakMinutes: 20 };
  assert.equal(getPhaseDurationSeconds('focus', settings), 2100);
  assert.equal(getPhaseDurationSeconds('shortBreak', settings), 420);
  assert.equal(getPhaseDurationSeconds('longBreak', settings), 1200);
});

test('goal badge appears at the daily target unless hidden', () => {
  assert.equal(selectShowGoalBadge(7, DEFAULT_SETTINGS), false);
  assert.equal(selectShowGoalBadge(8, DEFAULT_SETTINGS), true);
  assert.equal(selectShowGoalBadge(9, DEFAULT_SETTINGS), true);
  assert.equal(selectShowGoalBadge(8, { ...DEFAULT_SETTINGS, showGoalBadge: false }), false);
  assert.equal(selectShowGoalBadge(3, { ...DEFAULT_SETTINGS, dailyGoal: 3 }), true);
});

test('all phase transitions preserve or advance rounds as specified', () => {
  assert.deepEqual(getNextTransition('focus', 1, 4), { phase: 'shortBreak', currentRound: 1 });
  assert.deepEqual(getNextTransition('focus', 4, 4), { phase: 'longBreak', currentRound: 4 });
  assert.deepEqual(getNextTransition('shortBreak', 1, 4), { phase: 'focus', currentRound: 2 });
  assert.deepEqual(getNextTransition('longBreak', 4, 4), { phase: 'focus', currentRound: 1 });
  assert.deepEqual(getNextTransition('focus', 4, 2), { phase: 'longBreak', currentRound: 2 });
  assert.deepEqual(getNextTransition('focus', 1, 1), { phase: 'longBreak', currentRound: 1 });
});

test('auto-start setting depends on completed phase', () => {
  assert.equal(shouldAutoStart('focus', DEFAULT_SETTINGS), true);
  assert.equal(shouldAutoStart('shortBreak', DEFAULT_SETTINGS), false);
  assert.equal(shouldAutoStart('longBreak', DEFAULT_SETTINGS), false);
  const settings = { ...DEFAULT_SETTINGS, autoStartBreaks: false, autoStartPomodoros: true };
  assert.equal(shouldAutoStart('focus', settings), false);
  assert.equal(shouldAutoStart('shortBreak', settings), true);
  assert.equal(shouldAutoStart('longBreak', settings), true);
});

test('remaining seconds derive from deadline and clamp at zero', () => {
  assert.equal(getRemainingSeconds(26_000, 1_000), 25);
  assert.equal(getRemainingSeconds(26_000, 1_001), 25);
  assert.equal(getRemainingSeconds(26_000, 25_001), 1);
  assert.equal(getRemainingSeconds(26_000, 26_000), 0);
  assert.equal(getRemainingSeconds(26_000, 100_000), 0);
});

test('duration formatting uses MM:SS, including long durations', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(9), '00:09');
  assert.equal(formatDuration(65), '01:05');
  assert.equal(formatDuration(1500), '25:00');
  assert.equal(formatDuration(7200), '120:00');
  assert.equal(formatDuration(-3), '00:00');
});

test('selectors use the live deadline and captured duration', () => {
  const initial = createInitialTimerState(DEFAULT_SETTINGS);
  const running = { ...initial, status: 'running', endAtMs: 1_500_000 };
  assert.equal(selectRemainingSeconds(running, 750_000), 750);
  assert.equal(selectFormattedTime(running, 750_000), '12:30');
  assert.equal(selectProgress(running, 750_000), 0.5);
  assert.equal(selectProgress(running, 2_000_000), 0);
  assert.equal(selectProgress({ ...initial, remainingSeconds: 2_000 }, 0), 1);
  assert.deepEqual(selectNextPhase(initial, DEFAULT_SETTINGS), { phase: 'shortBreak', durationSeconds: 300 });
  assert.deepEqual(selectNextPhase({ ...initial, currentRound: 4 }, DEFAULT_SETTINGS), {
    phase: 'longBreak', durationSeconds: 900,
  });
});
