import type { PomodoroSettings } from './settings.types.ts';

export const DEFAULT_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  roundsBeforeLongBreak: 4,
  autoStartBreaks: true,
  autoStartPomodoros: false,
  keepAwake: true,
  notificationSound: 'chime',
  foregroundAlarm: false,
  vibration: true,
  silent: false,
  dailyGoal: 8,
  showGoalBadge: true,
  theme: 'light',
};
