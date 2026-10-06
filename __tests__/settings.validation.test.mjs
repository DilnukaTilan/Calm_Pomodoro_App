import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_SETTINGS } from '../src/features/settings/settings.defaults.ts';
import { validateSettings } from '../src/features/settings/settings.validation.ts';

test('defaults are used for absent, invalid, and non-object settings', () => {
  assert.deepEqual(validateSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(validateSettings([]), DEFAULT_SETTINGS);
  assert.deepEqual(validateSettings({ focusMinutes: '30', silent: 'true', theme: 'blue' }), DEFAULT_SETTINGS);
});

test('numeric settings clamp to their bounds and allowed steps', () => {
  assert.deepEqual(validateSettings({
    focusMinutes: 2,
    shortBreakMinutes: 100,
    longBreakMinutes: 58,
    roundsBeforeLongBreak: 0,
    dailyGoal: 7.8,
  }), {
    ...DEFAULT_SETTINGS,
    focusMinutes: 5,
    shortBreakMinutes: 30,
    longBreakMinutes: 60,
    roundsBeforeLongBreak: 1,
    dailyGoal: 8,
  });

  assert.deepEqual(validateSettings({
    focusMinutes: 122,
    shortBreakMinutes: -5,
    longBreakMinutes: -10,
    roundsBeforeLongBreak: 11,
    dailyGoal: 21,
  }), {
    ...DEFAULT_SETTINGS,
    focusMinutes: 120,
    shortBreakMinutes: 1,
    longBreakMinutes: 5,
    roundsBeforeLongBreak: 10,
    dailyGoal: 20,
  });
});

test('invalid numeric values fall back while valid preferences survive', () => {
  assert.deepEqual(validateSettings({
    focusMinutes: Number.POSITIVE_INFINITY,
    shortBreakMinutes: Number.NaN,
    autoStartBreaks: false,
    notificationSound: 'none',
    vibration: false,
    silent: true,
    theme: 'system',
  }), {
    ...DEFAULT_SETTINGS,
    autoStartBreaks: false,
    notificationSound: 'none',
    vibration: false,
    silent: true,
    theme: 'system',
  });
});

test('silent turns vibration off and it stays off after silent is disabled', () => {
  const silenced = validateSettings({ ...DEFAULT_SETTINGS, silent: true });
  assert.equal(silenced.vibration, false);
  assert.equal(silenced.silent, true);
  assert.equal(validateSettings({ ...silenced, silent: false }).vibration, false);
  assert.equal(validateSettings({ ...silenced, silent: false, vibration: true }).vibration, true);
});

test('goal badge preference defaults on and validates persisted changes', () => {
  assert.equal(validateSettings({}).showGoalBadge, true);
  assert.equal(validateSettings({ showGoalBadge: false }).showGoalBadge, false);
  assert.equal(validateSettings({ showGoalBadge: 'false' }).showGoalBadge, true);
});

test('foreground alarm defaults off and survives storage validation', () => {
  assert.equal(validateSettings({}).foregroundAlarm, false);
  assert.equal(validateSettings({ foregroundAlarm: true }).foregroundAlarm, true);
  assert.equal(validateSettings({ foregroundAlarm: 'true' }).foregroundAlarm, false);
});

test('silent turns alarm off and it stays off after silent is disabled', () => {
  const silenced = validateSettings({ ...DEFAULT_SETTINGS, foregroundAlarm: true, silent: true });
  assert.equal(silenced.foregroundAlarm, false);
  assert.equal(validateSettings({ ...silenced, silent: false }).foregroundAlarm, false);
  assert.equal(validateSettings({ ...silenced, silent: false, foregroundAlarm: true }).foregroundAlarm, true);
});
