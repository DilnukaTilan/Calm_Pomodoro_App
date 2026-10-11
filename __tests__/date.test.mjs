import assert from 'node:assert/strict';
import test from 'node:test';

import { getLocalDateKey } from '../src/lib/date.ts';

test('date keys use the device local calendar date across midnight and month boundaries', () => {
  assert.equal(getLocalDateKey(new Date(2026, 8, 30, 23, 59, 59)), '2026-09-30');
  assert.equal(getLocalDateKey(new Date(2026, 9, 1, 0, 0, 0)), '2026-10-01');
});
