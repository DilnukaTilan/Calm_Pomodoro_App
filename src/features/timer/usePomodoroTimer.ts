import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { createDailyProgress, recordFocusCompletion, rollDailyProgress } from '../../lib/date';
import { playCompletionHaptic } from '../../lib/haptics';
import { shouldVibrateOnCompletion } from '../../lib/notification.logic';
import { syncTimerCompletionNotification } from '../../lib/notifications';
import { loadDailyProgress, loadTimerRuntime, saveDailyProgress, saveTimerRuntime } from '../../lib/storage';
import type { PomodoroSettings } from '../settings/settings.types';
import { createInitialTimerState, timerReducer } from './timer.reducer';
import type { TimerState } from './timer.types';

export interface PomodoroTimerRuntime {
  state: TimerState;
  completedFocusSessionsToday: number;
  isLoaded: boolean;
  isForeground: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
}

/** Coordinates the pure timer reducer with the device clock and app lifecycle. */
export function usePomodoroTimer(settings: PomodoroSettings): PomodoroTimerRuntime {
  const [state, dispatch] = useReducer(timerReducer, settings, createInitialTimerState);
  const [isLoaded, setIsLoaded] = useState(false);
  const [completedFocusSessionsToday, setCompletedFocusSessionsToday] = useState(0);
  const [isForeground, setIsForeground] = useState(AppState.currentState !== 'background');
  const previousSettings = useRef(settings);
  const stateRef = useRef(state);
  const dailyProgress = useRef(createDailyProgress(new Date()));
  const writeQueue = useRef<Promise<unknown>>(Promise.resolve());
  const completionInFlight = useRef<string | null>(null);
  const foregroundCompletionId = useRef<string | null>(null);
  const foregroundSinceMs = useRef(AppState.currentState === 'active' ? 0 : Number.POSITIVE_INFINITY);
  const promptForNotificationsOnStart = useRef(false);
  const notificationPermissionCheckedOnStart = useRef(false);

  useEffect(() => { stateRef.current = state; }, [state]);

  const enqueueWrite = useCallback((work: () => Promise<unknown>) => {
    writeQueue.current = writeQueue.current.then(work, work);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([loadDailyProgress(new Date()), loadTimerRuntime(settings, Date.now())]).then(([progress, restored]) => {
      if (!active) return;
      dailyProgress.current = progress;
      setCompletedFocusSessionsToday(progress.completedFocusSessions);
      dispatch({ type: 'RESTORE', state: restored });
      setIsLoaded(true);
      enqueueWrite(() => saveDailyProgress(progress));
    });
    return () => { active = false; };
    // Settings are already loaded before this hook mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (previousSettings.current === settings) return;
    previousSettings.current = settings;
    dispatch({ type: 'SETTINGS_CHANGED', settings });
  }, [settings]);

  useEffect(() => {
    if (!isLoaded || !isForeground || state.status !== 'running') return;

    // The interval only refreshes state; the reducer reads the absolute deadline.
    const interval = setInterval(() => {
      const nowMs = Date.now();
      const current = stateRef.current;
      if (AppState.currentState === 'active' && current.endAtMs !== null
        && current.endAtMs <= nowMs && current.endAtMs >= foregroundSinceMs.current) {
        foregroundCompletionId.current = current.sessionId;
      }
      dispatch({ type: 'TICK', nowMs });
    }, 1000);
    return () => clearInterval(interval);
  }, [isLoaded, isForeground, state.status]);

  useEffect(() => {
    if (!isLoaded) return;
    const requestPermission = promptForNotificationsOnStart.current;
    promptForNotificationsOnStart.current = false;
    syncTimerCompletionNotification(state, settings, requestPermission);
    // Remaining-time ticks do not change the native notification deadline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, state.status, state.endAtMs, state.phase, state.currentRound,
    settings.roundsBeforeLongBreak, settings.notificationSound, settings.silent]);

  const persistKey = [state.phase, state.status, state.currentRound, state.durationSeconds,
    state.endAtMs, state.completedAtMs, state.sessionId,
    state.status === 'paused' ? state.remainingMs : 0].join('|');

  useEffect(() => {
    if (!isLoaded || stateRef.current.status === 'completed') return;
    const snapshot = stateRef.current;
    enqueueWrite(() => saveTimerRuntime(snapshot));
  }, [isLoaded, persistKey, enqueueWrite]);

  const refreshDailyProgress = useCallback(() => {
    const next = rollDailyProgress(dailyProgress.current, new Date());
    if (next === dailyProgress.current) return;
    dailyProgress.current = next;
    setCompletedFocusSessionsToday(next.completedFocusSessions);
    enqueueWrite(() => saveDailyProgress(next));
  }, [enqueueWrite]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (appState) => {
      const active = appState === 'active';
      foregroundSinceMs.current = active ? Date.now() : Number.POSITIVE_INFINITY;
      setIsForeground(active);
      if (active) {
        dispatch({ type: 'TICK', nowMs: Date.now() });
        refreshDailyProgress();
      }
    });
    return () => subscription.remove();
  }, [refreshDailyProgress]);

  useEffect(() => {
    if (!isLoaded) return;
    const interval = setInterval(refreshDailyProgress, 60_000);
    return () => clearInterval(interval);
  }, [isLoaded, refreshDailyProgress]);

  useEffect(() => {
    if (!isLoaded || state.status !== 'completed' || state.completionHandled || !state.sessionId) return;
    if (completionInFlight.current === state.sessionId) return;
    completionInFlight.current = state.sessionId;
    const completed = state;
    const completedInForeground = foregroundCompletionId.current === completed.sessionId
      && AppState.currentState === 'active';
    foregroundCompletionId.current = null;
    if (completedInForeground && shouldVibrateOnCompletion(settings)) {
      void playCompletionHaptic();
    }
    enqueueWrite(async () => {
      // Commit the pending completion before the count, then the next phase. A restart
      // at either boundary replays safely using the stored session ID.
      await saveTimerRuntime(completed);
      if (completed.phase === 'focus') {
        const completedAt = new Date(completed.completedAtMs ?? Date.now());
        const next = rollDailyProgress(
          recordFocusCompletion(dailyProgress.current, completedAt, completed.sessionId!), new Date(),
        );
        dailyProgress.current = next;
        setCompletedFocusSessionsToday(next.completedFocusSessions);
        await saveDailyProgress(next);
      }
      dispatch({ type: 'COMPLETE', nowMs: Date.now(), settings });
    });
  }, [isLoaded, state, settings, enqueueWrite]);

  const start = useCallback(() => {
    if (stateRef.current.status !== 'idle') return;
    if (!notificationPermissionCheckedOnStart.current) {
      notificationPermissionCheckedOnStart.current = true;
      promptForNotificationsOnStart.current = true;
    }
    dispatch({ type: 'START', nowMs: Date.now(),
      sessionId: `${Date.now()}-${Math.random().toString(36).slice(2)}` });
  }, []);
  const pause = useCallback(() => {
    const nowMs = Date.now();
    const current = stateRef.current;
    if (current.status === 'running' && current.endAtMs !== null
      && current.endAtMs <= nowMs && current.endAtMs >= foregroundSinceMs.current
      && AppState.currentState === 'active') {
      foregroundCompletionId.current = current.sessionId;
    }
    dispatch({ type: 'PAUSE', nowMs });
  }, []);
  const resume = useCallback(() => dispatch({ type: 'RESUME', nowMs: Date.now() }), []);
  const reset = useCallback(() => dispatch({ type: 'RESET', settings }), [settings]);

  return { state, completedFocusSessionsToday, isLoaded, isForeground, start, pause, resume, reset };
}
