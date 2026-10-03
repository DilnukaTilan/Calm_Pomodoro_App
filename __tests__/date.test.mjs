import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createDailyProgress, getLocalDateKey, recordFocusCompletion, rollDailyProgress, validateDailyProgress,
} from '../src/lib/date.ts';

test('date keys use the device local calendar date and roll over at local midnight', () => {
  const beforeMidnight = new Date(2026, 9, 4, 23, 59, 59);
  const afterMidnight = new Date(2026, 9, 5, 0, 0, 0);
  assert.equal(getLocalDateKey(beforeMidnight), '2026-10-04');
  assert.equal(getLocalDateKey(afterMidnight), '2026-10-05');
  const counted = recordFocusCompletion(createDailyProgress(beforeMidnight), beforeMidnight, 'focus-1');
  assert.equal(counted.completedFocusSessions, 1);
  assert.deepEqual(rollDailyProgress(counted, afterMidnight), createDailyProgress(afterMidnight));
});

test('a focus completion is counted once and the next session counts normally', () => {
  const now = new Date(2026, 9, 4, 12);
  const first = recordFocusCompletion(createDailyProgress(now), now, 'focus-1');
  assert.equal(recordFocusCompletion(first, now, 'focus-1'), first);
  const second = recordFocusCompletion(first, now, 'focus-2');
  assert.equal(second.completedFocusSessions, 2);
  assert.equal(second.lastCompletedFocusId, 'focus-2');
});

test('stored progress is validated before use', () => {
  const now = new Date(2026, 9, 4);
  assert.deepEqual(validateDailyProgress({ localDateKey: '2026-10-04', completedFocusSessions: -1 }, now), createDailyProgress(now));
  assert.deepEqual(validateDailyProgress({ localDateKey: '2026-10-03', completedFocusSessions: 8 }, now), createDailyProgress(now));
  assert.equal(validateDailyProgress({ localDateKey: '2026-10-04', completedFocusSessions: 3,
    lastCompletedFocusId: 'focus-3' }, now).completedFocusSessions, 3);
});
