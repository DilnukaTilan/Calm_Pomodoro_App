import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_SETTINGS } from '../features/settings/settings.defaults.ts';
import type { PomodoroSettings } from '../features/settings/settings.types.ts';
import { validateSettings } from '../features/settings/settings.validation.ts';
import { createTimerRuntimeSnapshot, restoreTimerRuntime } from '../features/timer/timer.runtime.ts';
import type { TimerState } from '../features/timer/timer.types.ts';
import { createDailyProgress, type DailyProgress, validateDailyProgress } from './date.ts';

export const SETTINGS_STORAGE_KEY = '@calm-pomodoro/settings/v1';
export const DAILY_PROGRESS_STORAGE_KEY = '@calm-pomodoro/daily-progress/v1';
export const TIMER_RUNTIME_STORAGE_KEY = '@calm-pomodoro/timer-runtime/v1';

type SettingsReader = Pick<typeof AsyncStorage, 'getItem'>;
type SettingsWriter = Pick<typeof AsyncStorage, 'setItem'>;

export async function loadSettings(storage: SettingsReader = AsyncStorage): Promise<PomodoroSettings> {
  try {
    const raw = await storage.getItem(SETTINGS_STORAGE_KEY);
    return raw === null ? { ...DEFAULT_SETTINGS } : validateSettings(JSON.parse(raw) as unknown);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

/** Returns false when persistence is unavailable; callers can still use the validated value in memory. */
export async function saveSettings(
  settings: PomodoroSettings,
  storage: SettingsWriter = AsyncStorage,
): Promise<boolean> {
  try {
    await storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(validateSettings(settings)));
    return true;
  } catch {
    return false;
  }
}

export async function loadDailyProgress(
  date: Date,
  storage: SettingsReader = AsyncStorage,
): Promise<DailyProgress> {
  try {
    const raw = await storage.getItem(DAILY_PROGRESS_STORAGE_KEY);
    return raw === null ? createDailyProgress(date) : validateDailyProgress(JSON.parse(raw) as unknown, date);
  } catch {
    return createDailyProgress(date);
  }
}

export async function saveDailyProgress(
  progress: DailyProgress,
  storage: SettingsWriter = AsyncStorage,
): Promise<boolean> {
  try {
    await storage.setItem(DAILY_PROGRESS_STORAGE_KEY, JSON.stringify(progress));
    return true;
  } catch {
    return false;
  }
}

export async function loadTimerRuntime(
  settings: PomodoroSettings,
  nowMs: number,
  storage: SettingsReader = AsyncStorage,
): Promise<TimerState> {
  try {
    const raw = await storage.getItem(TIMER_RUNTIME_STORAGE_KEY);
    return restoreTimerRuntime(raw === null ? null : JSON.parse(raw) as unknown, settings, nowMs);
  } catch {
    return restoreTimerRuntime(null, settings, nowMs);
  }
}

export async function saveTimerRuntime(
  state: TimerState,
  storage: SettingsWriter = AsyncStorage,
  nowMs = Date.now(),
): Promise<boolean> {
  try {
    await storage.setItem(TIMER_RUNTIME_STORAGE_KEY, JSON.stringify(createTimerRuntimeSnapshot(state, nowMs)));
    return true;
  } catch {
    return false;
  }
}
