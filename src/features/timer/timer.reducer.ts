import type { PomodoroSettings } from '../settings/settings.types.ts';
import { clampRound, getNextTransition, getPhaseDurationSeconds, getRemainingSeconds, shouldAutoStart } from './timer.logic.ts';
import type { TimerAction, TimerState } from './timer.types.ts';

export function createInitialTimerState(settings: PomodoroSettings): TimerState {
  const durationSeconds = getPhaseDurationSeconds('focus', settings);
  return {
    phase: 'focus',
    status: 'idle',
    currentRound: 1,
    remainingSeconds: durationSeconds,
    remainingMs: durationSeconds * 1000,
    durationSeconds,
    endAtMs: null,
    completedAtMs: null,
    sessionId: null,
    completionHandled: false,
  };
}

export function timerReducer(state: TimerState, action: TimerAction): TimerState {
  switch (action.type) {
    case 'START':
      if (state.status !== 'idle') return state;
      return {
        ...state,
        status: 'running',
        endAtMs: action.nowMs + state.remainingMs,
        completedAtMs: null,
        sessionId: action.sessionId ?? String(action.nowMs),
        completionHandled: false,
      };

    case 'PAUSE':
      if (state.status !== 'running' || state.endAtMs === null) return state;
      if (action.nowMs >= state.endAtMs) {
        return { ...state, status: 'completed', remainingSeconds: 0, remainingMs: 0, completedAtMs: state.endAtMs, endAtMs: null, completionHandled: false };
      }
      return {
        ...state,
        status: 'paused',
        remainingSeconds: getRemainingSeconds(state.endAtMs, action.nowMs),
        remainingMs: state.endAtMs - action.nowMs,
        endAtMs: null,
      };

    case 'RESUME':
      if (state.status !== 'paused') return state;
      return { ...state, status: 'running', endAtMs: action.nowMs + state.remainingMs };

    case 'TICK':
      if (state.status !== 'running' || state.endAtMs === null) return state;
      if (action.nowMs >= state.endAtMs) {
        return { ...state, status: 'completed', remainingSeconds: 0, remainingMs: 0, completedAtMs: state.endAtMs, endAtMs: null, completionHandled: false };
      }
      return {
        ...state,
        remainingSeconds: getRemainingSeconds(state.endAtMs, action.nowMs),
        remainingMs: state.endAtMs - action.nowMs,
      };

    case 'COMPLETE': {
      if (state.status !== 'completed' || state.completionHandled) return state;
      const next = getNextTransition(state.phase, state.currentRound, action.settings.roundsBeforeLongBreak);
      const durationSeconds = getPhaseDurationSeconds(next.phase, action.settings);
      const autoStart = shouldAutoStart(state.phase, action.settings);
      return {
        phase: next.phase,
        status: autoStart ? 'running' : 'idle',
        currentRound: next.currentRound,
        remainingSeconds: durationSeconds,
        remainingMs: durationSeconds * 1000,
        durationSeconds,
        endAtMs: autoStart ? action.nowMs + durationSeconds * 1000 : null,
        completedAtMs: null,
        sessionId: autoStart ? `${action.nowMs}:${next.phase}:${next.currentRound}` : null,
        completionHandled: true,
      };
    }

    case 'SELECT_PHASE':
      // Let an actual expiry commit once before accepting another selection.
      if (state.status === 'completed') return state;
      if (state.status === 'running' && state.endAtMs !== null && action.nowMs >= state.endAtMs) {
        return timerReducer(state, { type: 'TICK', nowMs: action.nowMs });
      }
      if (action.phase === state.phase) return state;
      return timerReducer({ ...state, phase: action.phase }, { type: 'RESET', settings: action.settings });

    case 'RESET': {
      const durationSeconds = getPhaseDurationSeconds(state.phase, action.settings);
      return {
        ...state,
        status: 'idle',
        remainingSeconds: durationSeconds,
        remainingMs: durationSeconds * 1000,
        durationSeconds,
        endAtMs: null,
        completedAtMs: null,
        sessionId: null,
        completionHandled: false,
      };
    }

    case 'RESET_ROUND':
    case 'DAY_CHANGED':
      return state.currentRound === 1 ? state : { ...state, currentRound: 1 };

    case 'SETTINGS_CHANGED': {
      const currentRound = clampRound(state.currentRound, action.settings.roundsBeforeLongBreak);
      if (state.status !== 'idle') return { ...state, currentRound };
      const durationSeconds = getPhaseDurationSeconds(state.phase, action.settings);
      return { ...state, currentRound, remainingSeconds: durationSeconds, remainingMs: durationSeconds * 1000, durationSeconds };
    }

    case 'RESTORE':
      return action.state;
  }
}
