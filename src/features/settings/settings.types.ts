export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  roundsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartPomodoros: boolean;
  keepAwake: boolean;
  notificationSound: 'chime' | 'none';
  foregroundAlarm: boolean;
  vibration: boolean;
  silent: boolean;
  dailyGoal: number;
  showGoalBadge: boolean;
  theme: 'light' | 'dark' | 'system';
}
