import { useCallback, useEffect, useReducer, useRef } from 'react';
import { AppState } from 'react-native';

import type { PomodoroSettings } from '../settings/settings.types';
import { createInitialTimerState, timerReducer } from './timer.reducer';
import type { TimerState } from './timer.types';

export interface PomodoroTimerRuntime {
  state: TimerState;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
}

/** Coordinates the pure timer reducer with the device clock and app lifecycle. */
export function usePomodoroTimer(settings: PomodoroSettings): PomodoroTimerRuntime {
  const [state, dispatch] = useReducer(timerReducer, settings, createInitialTimerState);
  const previousSettings = useRef(settings);

  useEffect(() => {
    if (previousSettings.current === settings) return;
    previousSettings.current = settings;
    dispatch({ type: 'SETTINGS_CHANGED', settings });
  }, [settings]);

  useEffect(() => {
    if (state.status !== 'running') return;

    // The interval only refreshes state; the reducer reads the absolute deadline.
    const interval = setInterval(() => dispatch({ type: 'TICK', nowMs: Date.now() }), 1000);
    return () => clearInterval(interval);
  }, [state.status]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (appState) => {
      if (appState === 'active') dispatch({ type: 'TICK', nowMs: Date.now() });
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (state.status === 'completed' && !state.completionHandled) {
      dispatch({ type: 'COMPLETE', nowMs: Date.now(), settings });
    }
  }, [state.status, state.completionHandled, settings]);

  const start = useCallback(() => dispatch({ type: 'START', nowMs: Date.now() }), []);
  const pause = useCallback(() => dispatch({ type: 'PAUSE', nowMs: Date.now() }), []);
  const resume = useCallback(() => dispatch({ type: 'RESUME', nowMs: Date.now() }), []);
  const reset = useCallback(() => dispatch({ type: 'RESET', settings }), [settings]);

  return { state, start, pause, resume, reset };
}
