import { DEFAULT_SETTINGS } from './settings.defaults.ts';
import type { PomodoroSettings } from './settings.types.ts';

const NUMBER_LIMITS = {
  focusMinutes: { min: 5, max: 120, step: 5 },
  shortBreakMinutes: { min: 1, max: 30, step: 1 },
  longBreakMinutes: { min: 5, max: 60, step: 5 },
  roundsBeforeLongBreak: { min: 1, max: 10, step: 1 },
  dailyGoal: { min: 1, max: 20, step: 1 },
} as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateNumber(
  value: unknown,
  fallback: number,
  limits: { min: number; max: number; step: number },
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;

  const clamped = Math.min(limits.max, Math.max(limits.min, value));
  return limits.min + Math.round((clamped - limits.min) / limits.step) * limits.step;
}

function validateBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/** Accept partially migrated or untrusted persisted data without changing the defaults. */
export function validateSettings(value: unknown): PomodoroSettings {
  const input = isRecord(value) ? value : {};
  const silent = validateBoolean(input.silent, DEFAULT_SETTINGS.silent);

  return {
    focusMinutes: validateNumber(input.focusMinutes, DEFAULT_SETTINGS.focusMinutes, NUMBER_LIMITS.focusMinutes),
    shortBreakMinutes: validateNumber(input.shortBreakMinutes, DEFAULT_SETTINGS.shortBreakMinutes, NUMBER_LIMITS.shortBreakMinutes),
    longBreakMinutes: validateNumber(input.longBreakMinutes, DEFAULT_SETTINGS.longBreakMinutes, NUMBER_LIMITS.longBreakMinutes),
    roundsBeforeLongBreak: validateNumber(input.roundsBeforeLongBreak, DEFAULT_SETTINGS.roundsBeforeLongBreak, NUMBER_LIMITS.roundsBeforeLongBreak),
    autoStartBreaks: validateBoolean(input.autoStartBreaks, DEFAULT_SETTINGS.autoStartBreaks),
    autoStartPomodoros: validateBoolean(input.autoStartPomodoros, DEFAULT_SETTINGS.autoStartPomodoros),
    keepAwake: validateBoolean(input.keepAwake, DEFAULT_SETTINGS.keepAwake),
    notificationSound: input.notificationSound === 'chime' || input.notificationSound === 'none'
      ? input.notificationSound
      : DEFAULT_SETTINGS.notificationSound,
    foregroundAlarm: !silent && validateBoolean(input.foregroundAlarm, DEFAULT_SETTINGS.foregroundAlarm),
    vibration: !silent && validateBoolean(input.vibration, DEFAULT_SETTINGS.vibration),
    silent,
    dailyGoal: validateNumber(input.dailyGoal, DEFAULT_SETTINGS.dailyGoal, NUMBER_LIMITS.dailyGoal),
    showGoalBadge: validateBoolean(input.showGoalBadge, DEFAULT_SETTINGS.showGoalBadge),
    theme: input.theme === 'light' || input.theme === 'dark' || input.theme === 'system'
      ? input.theme
      : DEFAULT_SETTINGS.theme,
  };
}
