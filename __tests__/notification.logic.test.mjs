import assert from 'node:assert/strict';
import test from 'node:test';

import { DEFAULT_SETTINGS } from '../src/features/settings/settings.defaults.ts';
import { encodeAndroidCompletionFeedback, formatDeviceNotificationSound, getCompletionMessage, shouldPlayCompletionSound, shouldPlayForegroundAlarm, shouldVibrateOnCompletion } from '../src/lib/notification.logic.ts';

test('focus completion names the next break for the configured round', () => {
  assert.deepEqual(getCompletionMessage('focus', 1, 4), {
    title: 'Focus session complete', body: 'Time for a short break.',
  });
  assert.deepEqual(getCompletionMessage('focus', 4, 4), {
    title: 'Focus session complete', body: 'Time for a long break.',
  });
  assert.deepEqual(getCompletionMessage('focus', 3, 2), {
    title: 'Focus session complete', body: 'Time for a long break.',
  });
});

test('both break completions use the same return-to-focus message', () => {
  const expected = { title: 'Break complete', body: 'Ready for another focus session?' };
  assert.deepEqual(getCompletionMessage('shortBreak', 1, 4), expected);
  assert.deepEqual(getCompletionMessage('longBreak', 4, 4), expected);
});

test('silent overrides notification sound', () => {
  assert.equal(shouldPlayCompletionSound(DEFAULT_SETTINGS), true);
  assert.equal(shouldPlayCompletionSound({ ...DEFAULT_SETTINGS, notificationSound: 'none' }), false);
  assert.equal(shouldPlayCompletionSound({ ...DEFAULT_SETTINGS, silent: true }), false);
});

test('foreground alarm is opt-in and follows the selected notification sound', () => {
  assert.equal(shouldPlayForegroundAlarm(DEFAULT_SETTINGS), false);
  assert.equal(shouldPlayForegroundAlarm({ ...DEFAULT_SETTINGS, foregroundAlarm: true }), true);
  assert.equal(shouldPlayForegroundAlarm({ ...DEFAULT_SETTINGS, foregroundAlarm: true, notificationSound: 'none' }), false);
  assert.equal(shouldPlayForegroundAlarm({ ...DEFAULT_SETTINGS, foregroundAlarm: true, silent: true }), false);
});

test('vibration requires its setting and is overridden by silent', () => {
  assert.equal(shouldVibrateOnCompletion(DEFAULT_SETTINGS), true);
  assert.equal(shouldVibrateOnCompletion({ ...DEFAULT_SETTINGS, vibration: false }), false);
  assert.equal(shouldVibrateOnCompletion({ ...DEFAULT_SETTINGS, silent: true }), false);
  assert.equal(shouldVibrateOnCompletion({ ...DEFAULT_SETTINGS, vibration: false, silent: true }), false);
});

test('Android completion feedback keeps sound and vibration independent', () => {
  assert.equal(encodeAndroidCompletionFeedback(true, false), 1);
  assert.equal(encodeAndroidCompletionFeedback(false, true), 2);
  assert.equal(encodeAndroidCompletionFeedback(true, true), 3);
  assert.equal(encodeAndroidCompletionFeedback(false, false), 0);
});

test('device sound label shows the selected tone', () => {
  assert.equal(formatDeviceNotificationSound({ kind: 'default', name: 'Spaceline' }, 'chime'), 'Default (Spaceline)');
  assert.equal(formatDeviceNotificationSound({ kind: 'custom', name: 'Bells' }, 'chime'), 'Bells');
  assert.equal(formatDeviceNotificationSound({ kind: 'none', name: null }, 'chime'), 'None');
  assert.equal(formatDeviceNotificationSound({ kind: 'custom', name: 'Bells' }, 'none'), 'None');
  assert.equal(formatDeviceNotificationSound({ kind: 'custom', name: null }, 'chime'), 'Sound name unavailable');
});
