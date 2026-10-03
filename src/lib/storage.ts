import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_SETTINGS } from '../features/settings/settings.defaults.ts';
import type { PomodoroSettings } from '../features/settings/settings.types.ts';
import { validateSettings } from '../features/settings/settings.validation.ts';

export const SETTINGS_STORAGE_KEY = '@calm-pomodoro/settings/v1';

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
