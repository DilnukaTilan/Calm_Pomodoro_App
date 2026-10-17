import assert from 'node:assert/strict';
import test from 'node:test';

import { contributionLevel, currentMonthLocalDateKeys } from '../src/features/statistics/statistics.ts';

test('current month includes every local calendar day, including future days', () => {
  for (const [year, month, length] of [[2026, 0, 31], [2026, 1, 28], [2024, 1, 29], [2026, 3, 30], [2026, 11, 31]]) {
    const keys = currentMonthLocalDateKeys(new Date(year, month, 2, 0, 1));
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    assert.equal(keys.length, length);
    assert.equal(new Set(keys).size, length);
    assert.equal(keys[0], `${prefix}-01`);
    assert.equal(keys.at(-1), `${prefix}-${length}`);
    assert.ok(keys.every((key, index) => key === `${prefix}-${String(index + 1).padStart(2, '0')}`));
  }
});

test('contribution intensity uses fixed completed-focus time bands at exact hour boundaries', () => {
  assert.equal(contributionLevel(0), 0);
  assert.deepEqual([1, 3599, 3600, 7199, 7200, 10799, 10800, 14400].map(contributionLevel), [1, 1, 2, 2, 3, 3, 4, 4]);
  assert.equal(contributionLevel(Number.MAX_SAFE_INTEGER), 4);
});
