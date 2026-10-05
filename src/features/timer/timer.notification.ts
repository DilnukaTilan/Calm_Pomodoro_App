import type { PomodoroSettings } from '../settings/settings.types.ts';
import { getRemainingSeconds } from './timer.logic.ts';
import { timerReducer } from './timer.reducer.ts';
import type { TimerPhase, TimerState } from './timer.types.ts';

export interface NativeTimerSnapshot {
  sessionId: string;
  phase: TimerPhase;
  status: 'running' | 'paused' | 'canceled' | 'expired';
  durationSeconds: number;
  timeMs: number;
}

/** Reconciles a notification action taken while React Native was suspended. */
export function applyNativeTimerSnapshot(
  state: TimerState,
  snapshot: NativeTimerSnapshot | null,
  settings: PomodoroSettings,
  nowMs: number,
): TimerState {
  if (!snapshot || state.sessionId !== snapshot.sessionId || state.phase !== snapshot.phase
    || state.durationSeconds !== snapshot.durationSeconds
    || (state.status !== 'running' && state.status !== 'paused' && state.status !== 'completed')) return state;

  if (snapshot.status === 'canceled') return timerReducer(state, { type: 'RESET', settings });
  if (snapshot.status === 'expired') return state.status === 'running'
    ? timerReducer(state, { type: 'TICK', nowMs: Math.max(nowMs, state.endAtMs ?? nowMs) }) : state;
  if (!Number.isSafeInteger(snapshot.timeMs) || snapshot.timeMs <= 0) return state;

  if (snapshot.status === 'paused') {
    const remainingMs = Math.min(state.durationSeconds * 1000, snapshot.timeMs);
    return {
      ...state,
      status: 'paused',
      remainingMs,
      remainingSeconds: Math.ceil(remainingMs / 1000),
      endAtMs: null,
    };
  }

  if (snapshot.timeMs <= nowMs) {
    return {
      ...state,
      status: 'completed',
      remainingMs: 0,
      remainingSeconds: 0,
      endAtMs: null,
      completedAtMs: snapshot.timeMs,
      completionHandled: false,
    };
  }
  return {
    ...state,
    status: 'running',
    remainingMs: snapshot.timeMs - nowMs,
    remainingSeconds: getRemainingSeconds(snapshot.timeMs, nowMs),
    endAtMs: snapshot.timeMs,
  };
}
