import type { PomodoroSettings } from '../features/settings/settings.types.ts';
import { getNextTransition } from '../features/timer/timer.logic.ts';
import type { TimerPhase } from '../features/timer/timer.types.ts';

export interface CompletionMessage {
  title: string;
  body: string;
}

export type DeviceNotificationSound = {
  kind: 'default' | 'custom' | 'none';
  name: string | null;
};

export function formatDeviceNotificationSound(
  sound: DeviceNotificationSound | undefined,
  preference: PomodoroSettings['notificationSound'],
): string {
  if (preference === 'none' || sound?.kind === 'none') return 'None';
  if (sound?.kind === 'custom') return sound.name || 'Sound name unavailable';
  if (sound?.kind === 'default' && sound.name) return `Default (${sound.name})`;
  return 'Default';
}

export function getCompletionMessage(
  phase: TimerPhase,
  currentRound: number,
  roundsBeforeLongBreak: number,
): CompletionMessage {
  if (phase !== 'focus') {
    return { title: 'Break complete', body: 'Ready for another focus session?' };
  }

  const next = getNextTransition(phase, currentRound, roundsBeforeLongBreak);
  return {
    title: 'Focus session complete',
    body: next.phase === 'longBreak' ? 'Time for a long break.' : 'Time for a short break.',
  };
}

export function shouldPlayCompletionSound(settings: Pick<PomodoroSettings, 'silent' | 'notificationSound'>): boolean {
  return !settings.silent && settings.notificationSound === 'chime';
}

export function shouldPlayForegroundAlarm(settings: Pick<PomodoroSettings, 'foregroundAlarm' | 'silent' | 'notificationSound'>): boolean {
  return settings.foregroundAlarm && shouldPlayCompletionSound(settings);
}

export function shouldVibrateOnCompletion(settings: Pick<PomodoroSettings, 'silent' | 'vibration'>): boolean {
  return !settings.silent && settings.vibration;
}

/** Bit flags shared with the Android timer module's eighth argument. */
export function encodeAndroidCompletionFeedback(playSound: boolean, vibrate: boolean): number {
  return (playSound ? 1 : 0) | (vibrate ? 2 : 0);
}
