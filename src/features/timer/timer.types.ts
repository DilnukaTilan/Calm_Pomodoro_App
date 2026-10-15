import type { PomodoroSettings } from '../settings/settings.types.ts';

export type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';
export type TimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface TimerState {
  phase: TimerPhase;
  status: TimerStatus;
  currentRound: number;
  remainingSeconds: number;
  /** Exact paused time; avoids gaining a partial second on every pause/resume. */
  remainingMs: number;
  /** Duration captured when this phase began, so later settings edits cannot change its progress. */
  durationSeconds: number;
  endAtMs: number | null;
  completedAtMs: number | null;
  sessionId: string | null;
  completionHandled: boolean;
}

export type TimerAction =
  | { type: 'START'; nowMs: number; sessionId?: string }
  | { type: 'PAUSE'; nowMs: number }
  | { type: 'RESUME'; nowMs: number }
  | { type: 'TICK'; nowMs: number }
  | { type: 'COMPLETE'; nowMs: number; settings: PomodoroSettings }
  | { type: 'RESET'; settings: PomodoroSettings }
  | { type: 'SELECT_PHASE'; phase: TimerPhase; nowMs: number; settings: PomodoroSettings }
  | { type: 'RESET_ROUND' }
  | { type: 'DAY_CHANGED' }
  | { type: 'RESTORE'; state: TimerState }
  | { type: 'SETTINGS_CHANGED'; settings: PomodoroSettings };
