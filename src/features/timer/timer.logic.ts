import type { PomodoroSettings } from '../settings/settings.types.ts';
import type { TimerPhase } from './timer.types.ts';

export interface PhaseTransition {
  phase: TimerPhase;
  currentRound: number;
}

export function getPhaseDurationSeconds(phase: TimerPhase, settings: PomodoroSettings): number {
  switch (phase) {
    case 'focus': return settings.focusMinutes * 60;
    case 'shortBreak': return settings.shortBreakMinutes * 60;
    case 'longBreak': return settings.longBreakMinutes * 60;
  }
}

export function clampRound(round: number, roundsBeforeLongBreak: number): number {
  return Math.min(Math.max(1, Math.trunc(round)), roundsBeforeLongBreak);
}

export function getNextTransition(
  phase: TimerPhase,
  currentRound: number,
  roundsBeforeLongBreak: number,
): PhaseTransition {
  const round = clampRound(currentRound, roundsBeforeLongBreak);

  switch (phase) {
    case 'focus':
      return { phase: round >= roundsBeforeLongBreak ? 'longBreak' : 'shortBreak', currentRound: round };
    case 'shortBreak':
      return { phase: 'focus', currentRound: Math.min(round + 1, roundsBeforeLongBreak) };
    case 'longBreak':
      return { phase: 'focus', currentRound: 1 };
  }
}

export function shouldAutoStart(completedPhase: TimerPhase, settings: PomodoroSettings): boolean {
  return completedPhase === 'focus' ? settings.autoStartBreaks : settings.autoStartPomodoros;
}

/** Round up fractional seconds so the display reaches 00:00 at the actual deadline. */
export function getRemainingSeconds(endAtMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil((endAtMs - nowMs) / 1000));
}
