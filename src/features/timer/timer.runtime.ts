import type { PomodoroSettings } from '../settings/settings.types.ts';
import { getLocalDateKey } from '../../lib/date.ts';
import { clampRound, getPhaseDurationSeconds, getRemainingSeconds } from './timer.logic.ts';
import { createInitialTimerState } from './timer.reducer.ts';
import type { TimerPhase, TimerState, TimerStatus } from './timer.types.ts';

export type TimerRuntimeSnapshot = Pick<TimerState,
  'phase' | 'status' | 'currentRound' | 'durationSeconds' | 'remainingMs' | 'endAtMs' | 'completedAtMs' | 'sessionId'>
  & { localDateKey: string };

export function createTimerRuntimeSnapshot(state: TimerState, nowMs = Date.now()): TimerRuntimeSnapshot {
  const { phase, status, currentRound, durationSeconds, remainingMs, endAtMs, completedAtMs, sessionId } = state;
  return { phase, status, currentRound, durationSeconds, remainingMs, endAtMs, completedAtMs, sessionId,
    localDateKey: getLocalDateKey(new Date(nowMs)) };
}

export function restoreTimerRuntime(value: unknown, settings: PomodoroSettings, nowMs: number): TimerState {
  const fallback = createInitialTimerState(settings);
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return fallback;
  const input = value as Record<string, unknown>;
  const phase = input.phase;
  const status = input.status;
  if (phase !== 'focus' && phase !== 'shortBreak' && phase !== 'longBreak') return fallback;
  if (status !== 'idle' && status !== 'running' && status !== 'paused' && status !== 'completed') return fallback;
  const durationSeconds = input.durationSeconds;
  const remainingMs = input.remainingMs;
  const round = input.currentRound;
  if (typeof durationSeconds !== 'number' || !Number.isSafeInteger(durationSeconds)
    || durationSeconds < 1 || durationSeconds > 7200
    || typeof remainingMs !== 'number' || !Number.isFinite(remainingMs)
    || remainingMs < 0 || remainingMs > durationSeconds * 1000
    || typeof round !== 'number' || !Number.isSafeInteger(round) || round < 1 || round > 10) return fallback;
  const sessionId = typeof input.sessionId === 'string' && input.sessionId.length > 0 && input.sessionId.length <= 200
    ? input.sessionId : null;
  if (status !== 'idle' && sessionId === null) return fallback;
  // Older snapshots have no date key, so their round cannot safely carry into today.
  const normalizedRound = input.localDateKey === getLocalDateKey(new Date(nowMs))
    ? clampRound(round, settings.roundsBeforeLongBreak) : 1;
  const base = {
    phase: phase as TimerPhase,
    currentRound: normalizedRound,
    durationSeconds,
    sessionId,
  };
  if (status === 'running') {
    const endAtMs = input.endAtMs;
    if (typeof endAtMs !== 'number' || !Number.isSafeInteger(endAtMs) || endAtMs <= 0
      || endAtMs > nowMs + durationSeconds * 1000) return fallback;
    if (endAtMs <= nowMs) {
      return { ...base, status: 'completed', remainingSeconds: 0, remainingMs: 0,
        endAtMs: null, completedAtMs: endAtMs, completionHandled: false };
    }
    const remaining = Math.min(durationSeconds * 1000, endAtMs - nowMs);
    return { ...base, status: 'running', remainingSeconds: getRemainingSeconds(endAtMs, nowMs),
      remainingMs: remaining, endAtMs, completedAtMs: null, completionHandled: false };
  }
  if (status === 'completed') {
    const completedAtMs = input.completedAtMs;
    if (typeof completedAtMs !== 'number' || !Number.isSafeInteger(completedAtMs) || completedAtMs <= 0) return fallback;
    return { ...base, status: 'completed', remainingSeconds: 0, remainingMs: 0,
      endAtMs: null, completedAtMs, completionHandled: false };
  }
  if (status === 'paused' && remainingMs === 0) return fallback;
  if (status === 'idle') {
    const currentDuration = getPhaseDurationSeconds(phase, settings);
    return { ...base, status: 'idle', durationSeconds: currentDuration,
      remainingMs: currentDuration * 1000, remainingSeconds: currentDuration,
      endAtMs: null, completedAtMs: null, sessionId: null, completionHandled: false };
  }
  return { ...base, status: status as TimerStatus, remainingMs, remainingSeconds: Math.ceil(remainingMs / 1000),
    endAtMs: null, completedAtMs: null, completionHandled: false };
}
