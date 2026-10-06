import * as Notifications from 'expo-notifications';
import * as Application from 'expo-application';
import * as IntentLauncher from 'expo-intent-launcher';
import { requireOptionalNativeModule } from 'expo';
import { AppState, Linking, Platform } from 'react-native';

import type { PomodoroSettings } from '../features/settings/settings.types';
import type { TimerState } from '../features/timer/timer.types';
import { clearOngoingTimerNotification, showOngoingTimerNotification } from './ongoingTimerNotification';
import { getCompletionMessage, shouldPlayCompletionSound, shouldPlayForegroundAlarm, shouldVibrateOnCompletion, type DeviceNotificationSound } from './notification.logic';

const TIMER_NOTIFICATION_ID = 'calm-pomodoro-timer-completion';
const AUDIBLE_CHANNEL_ID = 'calm-pomodoro-completion-sound-v2';
const SILENT_CHANNEL_ID = 'calm-pomodoro-completion-silent-v1';

export type { DeviceNotificationSound } from './notification.logic';

type SoundNameModule = {
  getChannelSound(channelId: string): Promise<DeviceNotificationSound | null>;
  playForegroundAlarm(channelId: string): Promise<void>;
  ensureCompletionSoundChannel?(): string | null;
  pickCompletionSound?(muted: boolean): Promise<{ opened: boolean; sound?: DeviceNotificationSound }>;
};

// The timer screen handles foreground completion. Only its explicit iOS alarm
// notification may play a sound; normal scheduled completion alerts stay hidden.
if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => ({
        shouldShowBanner: false,
        shouldShowList: false,
        shouldPlaySound: Platform.OS === 'ios'
          && notification.request.content.data?.kind === 'foreground-alarm',
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Some development runtimes do not expose the native notification module.
  }
}

async function hasPermission(requestIfNeeded: boolean, playSound: boolean): Promise<boolean> {
  let permission = await Notifications.getPermissionsAsync();
  if (!permissionAllowed(permission) && requestIfNeeded && permission.canAskAgain) {
    // Android 13 needs a channel before it will show the permission prompt.
    if (Platform.OS === 'android') await ensureChannel(playSound);
    permission = await Notifications.requestPermissionsAsync();
  }
  return permissionAllowed(permission);
}

function permissionAllowed(permission: Notifications.NotificationPermissionsStatus): boolean {
  return permission.granted || (Platform.OS === 'ios' && (
    permission.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL
    || permission.ios?.status === Notifications.IosAuthorizationStatus.EPHEMERAL
  ));
}

export async function isNotificationPermissionDenied(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const permission = await Notifications.getPermissionsAsync();
  return !permissionAllowed(permission) && permission.status === Notifications.PermissionStatus.DENIED;
}

/** Opens the app's notification controls after the system permission has been denied. */
export async function openNotificationPermissionSettings(): Promise<void> {
  if (Platform.OS === 'android' && Number(Platform.Version) >= 26 && Application.applicationId) {
    try {
      await IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.APP_NOTIFICATION_SETTINGS, {
        extra: { 'android.provider.extra.APP_PACKAGE': Application.applicationId },
      });
      return;
    } catch {
      // Some Android settings apps do not support the direct notification page.
    }
  }
  await Linking.openSettings();
}

const readyChannels = new Set<string>();

async function ensureChannel(playSound: boolean): Promise<string> {
  const channelId = playSound ? AUDIBLE_CHANNEL_ID : SILENT_CHANNEL_ID;
  if (Platform.OS === 'android' && playSound) {
    try {
      const nativeId = requireOptionalNativeModule<SoundNameModule>('CalmNotificationSound')
        ?.ensureCompletionSoundChannel?.();
      if (nativeId) return nativeId;
    } catch {
      // Expo Go and older development builds use the default Expo channel.
    }
  }
  if (Platform.OS !== 'android' || readyChannels.has(channelId)) return channelId;
  await Notifications.setNotificationChannelAsync(channelId, {
    name: playSound ? 'Timer completions' : 'Silent timer completions',
    importance: Notifications.AndroidImportance.DEFAULT,
    // Omitting sound selects Android's default notification tone. Passing the
    // string "default" here is interpreted by Expo as a custom asset filename.
    ...(playSound ? {} : { sound: null }),
    enableVibrate: false,
  });
  readyChannels.add(channelId);
  return channelId;
}

export interface TimerNotificationSpec {
  phase: TimerState['phase'];
  status: 'running' | 'paused';
  sessionId: string;
  durationSeconds: number;
  timeMs: number;
  currentRound: number;
  roundsBeforeLongBreak: number;
  playSound: boolean;
  vibrate: boolean;
}

/** Serializes native calls and invalidates work made stale by a quick pause/reset. */
class TimerNotificationCoordinator {
  private revision = 0;
  private queue: Promise<void> = Promise.resolve();

  update(spec: TimerNotificationSpec | null, requestPermission: boolean): void {
    const revision = ++this.revision;
    this.queue = this.queue.then(async () => {
      if (Platform.OS === 'web') return;
      await Notifications.cancelScheduledNotificationAsync(TIMER_NOTIFICATION_ID);
      if (!spec || revision !== this.revision
        || (spec.status === 'running' && spec.timeMs <= Date.now())) {
        if (Platform.OS === 'android') clearOngoingTimerNotification();
        return;
      }
      if (!await hasPermission(requestPermission, spec.playSound) || revision !== this.revision) {
        if (Platform.OS === 'android' && revision === this.revision) clearOngoingTimerNotification();
        return;
      }
      if (Platform.OS === 'android') {
        showOngoingTimerNotification({
          sessionId: spec.sessionId,
          phase: spec.phase,
          status: spec.status,
          durationSeconds: spec.durationSeconds,
          timeMs: spec.timeMs,
        }, spec.currentRound, spec.roundsBeforeLongBreak, spec.playSound, spec.vibrate);
        return;
      }
      if (spec.status !== 'running') return;
      if (revision !== this.revision || spec.timeMs <= Date.now()) return;
      const message = getCompletionMessage(spec.phase, spec.currentRound, spec.roundsBeforeLongBreak);
      await Notifications.scheduleNotificationAsync({
        identifier: TIMER_NOTIFICATION_ID,
        content: {
          ...message,
          sound: spec.playSound ? 'default' : false,
          data: { kind: 'timer-completion' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: new Date(spec.timeMs),
        },
      });
    }).catch(() => {
      // Optional native APIs and permissions must never interrupt the timer.
    });
  }
}

const coordinator = new TimerNotificationCoordinator();

export function syncTimerCompletionNotification(
  state: TimerState,
  settings: PomodoroSettings,
  requestPermission: boolean,
): void {
  const spec = (state.status === 'running' && state.endAtMs !== null
    || state.status === 'paused') && state.sessionId
    ? {
      phase: state.phase,
      status: state.status as 'running' | 'paused',
      sessionId: state.sessionId,
      durationSeconds: state.durationSeconds,
      timeMs: state.status === 'running' ? state.endAtMs! : state.remainingMs,
      currentRound: state.currentRound,
      roundsBeforeLongBreak: settings.roundsBeforeLongBreak,
      playSound: shouldPlayCompletionSound(settings),
      vibrate: shouldVibrateOnCompletion(settings),
    }
    : null;
  coordinator.update(spec, requestPermission);
}

/** Plays the selected notification tone once for a completion handled in-app. */
export async function playForegroundCompletionAlarm(
  state: TimerState,
  settings: PomodoroSettings,
): Promise<void> {
  if (!shouldPlayForegroundAlarm(settings) || Platform.OS === 'web') return;
  try {
    if (Platform.OS === 'android') {
      await requireOptionalNativeModule<SoundNameModule>('CalmNotificationSound')
        ?.playForegroundAlarm(AUDIBLE_CHANNEL_ID);
      return;
    }
    // iOS exposes its default notification tone only through a notification.
    // This immediate foreground delivery uses that same tone without a banner.
    if (Platform.OS === 'ios' && await hasPermission(false, true)
      && AppState.currentState === 'active') {
      const message = getCompletionMessage(state.phase, state.currentRound, settings.roundsBeforeLongBreak);
      await Notifications.scheduleNotificationAsync({
        identifier: `calm-pomodoro-foreground-alarm-${state.sessionId}`,
        content: { ...message, sound: 'default', data: { kind: 'foreground-alarm' } },
        trigger: null,
      });
    }
  } catch {
    // Sound is optional; timer completion must still advance.
  }
}

/** Opens this app's audible timer channel, where Android offers device sounds. */
export async function getDeviceNotificationSound(): Promise<DeviceNotificationSound | undefined> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 26) return undefined;
  try {
    const soundNameModule = requireOptionalNativeModule<SoundNameModule>('CalmNotificationSound');
    if (soundNameModule) {
      try {
        const namedSound = await soundNameModule.getChannelSound(AUDIBLE_CHANNEL_ID);
        if (namedSound) return namedSound;
      } catch {
        // Older development builds may lack the new native sound-title lookup.
      }
    }
    const channel = await Notifications.getNotificationChannelAsync(AUDIBLE_CHANNEL_ID);
    return channel ? { kind: channel.sound === null ? 'none' : channel.sound === 'custom' ? 'custom' : 'default', name: null } : undefined;
  } catch {
    return undefined;
  }
}

export async function chooseDeviceNotificationSound(muted: boolean): Promise<{ opened: boolean; sound?: DeviceNotificationSound }> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 26) return { opened: false };
  try {
    const picker = requireOptionalNativeModule<SoundNameModule>('CalmNotificationSound')?.pickCompletionSound;
    return picker ? await picker(muted) : { opened: false };
  } catch {
    return { opened: false };
  }
}
