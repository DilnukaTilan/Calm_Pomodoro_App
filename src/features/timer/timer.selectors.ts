import type { PomodoroSettings } from '../settings/settings.types.ts';
import { formatDuration } from '../../utils/formatDuration.ts';
import { getNextTransition, getPhaseDurationSeconds, getRemainingSeconds } from './timer.logic.ts';
import type { TimerState } from './timer.types.ts';

export function selectRemainingSeconds(state: TimerState, nowMs: number): number {
  return state.status === 'running' && state.endAtMs !== null
    ? getRemainingSeconds(state.endAtMs, nowMs)
    : state.remainingSeconds;
}

export function selectFormattedTime(state: TimerState, nowMs: number): string {
  return formatDuration(selectRemainingSeconds(state, nowMs));
}

export function selectProgress(state: TimerState, nowMs: number): number {
  if (state.durationSeconds <= 0) return 0;
  return Math.min(1, Math.max(0, selectRemainingSeconds(state, nowMs) / state.durationSeconds));
}

export function selectShowGoalBadge(completedFocusSessionsToday: number, settings: PomodoroSettings): boolean {
  return settings.showGoalBadge && completedFocusSessionsToday >= settings.dailyGoal;
}

export function selectNextPhase(state: TimerState, settings: PomodoroSettings): {
  phase: TimerState['phase'];
  durationSeconds: number;
} {
  const { phase } = getNextTransition(state.phase, state.currentRound, settings.roundsBeforeLongBreak);
  return { phase, durationSeconds: getPhaseDurationSeconds(phase, settings) };
}
