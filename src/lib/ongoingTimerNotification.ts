import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

import type { NativeTimerSnapshot } from '../features/timer/timer.notification';
import { encodeAndroidCompletionFeedback } from './notification.logic';

interface OngoingTimerModule {
  getTimerSnapshot(): NativeTimerSnapshot | null;
  showTimerNotification(
    sessionId: string, phase: string, status: 'running' | 'paused',
    durationSeconds: number, timeMs: number, currentRound: number,
    roundsBeforeLongBreak: number, feedbackFlags: number,
  ): void;
  clearTimerNotification(): void;
  addListener(event: 'onTimerAction', listener: (snapshot: NativeTimerSnapshot) => void): { remove(): void };
}

function getModule(): OngoingTimerModule | null {
  return Platform.OS === 'android'
    ? requireOptionalNativeModule<OngoingTimerModule>('CalmNotificationSound') : null;
}

export function getNativeTimerSnapshot(): NativeTimerSnapshot | null {
  try { return getModule()?.getTimerSnapshot() ?? null; } catch { return null; }
}

export function listenForNativeTimerActions(listener: (snapshot: NativeTimerSnapshot) => void): () => void {
  try {
    const subscription = getModule()?.addListener('onTimerAction', listener);
    return () => subscription?.remove();
  } catch { return () => {}; }
}

export function showOngoingTimerNotification(
  snapshot: NativeTimerSnapshot, currentRound: number,
  roundsBeforeLongBreak: number, playSound: boolean, vibrate: boolean,
): void {
  if (snapshot.status !== 'running' && snapshot.status !== 'paused') return;
  try {
    getModule()?.showTimerNotification(
      snapshot.sessionId, snapshot.phase, snapshot.status,
      snapshot.durationSeconds, snapshot.timeMs, currentRound,
      // The native Expo function supports eight arguments; encode both preferences in the last one.
      roundsBeforeLongBreak, encodeAndroidCompletionFeedback(playSound, vibrate),
    );
  } catch { /* Native notifications are optional to the timer. */ }
}

export function clearOngoingTimerNotification(): void {
  try { getModule()?.clearTimerNotification(); } catch { /* Timer remains usable. */ }
}
