import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { getLocalDateKey } from '../../lib/date';
import { playCompletionHaptic } from '../../lib/haptics';
import { shouldPlayForegroundAlarm, shouldVibrateOnCompletion } from '../../lib/notification.logic';
import { playForegroundCompletionAlarm, syncTimerCompletionNotification } from '../../lib/notifications';
import { getNativeTimerSnapshot, listenForNativeTimerActions } from '../../lib/ongoingTimerNotification';
import { clearFocusStatistics, commitTimerCompletion, loadDailyFocusCount, loadTimerRuntime, saveTimerRuntime } from '../../lib/storage';
import type { PomodoroSettings } from '../settings/settings.types';
import { createInitialTimerState, timerReducer } from './timer.reducer';
import { applyNativeTimerSnapshot } from './timer.notification';
import type { TimerPhase, TimerState } from './timer.types';

export interface PomodoroTimerRuntime {
  state: TimerState;
  completedFocusSessionsToday: number;
  isLoaded: boolean;
  isForeground: boolean;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  selectPhase: (phase: TimerPhase) => void;
  resetRound: () => void;
  clearStatistics: () => Promise<void>;
}

/** Coordinates the pure timer reducer with the device clock and app lifecycle. */
export function usePomodoroTimer(settings: PomodoroSettings): PomodoroTimerRuntime {
  const [state, dispatch] = useReducer(timerReducer, settings, createInitialTimerState);
  const [isLoaded, setIsLoaded] = useState(false);
  const [completedFocusSessionsToday, setCompletedFocusSessionsToday] = useState(0);
  const [isForeground, setIsForeground] = useState(AppState.currentState !== 'background');
  const previousSettings = useRef(settings);
  const stateRef = useRef(state);
  const dailyDateKey = useRef(getLocalDateKey(new Date()));
  const countRefreshId = useRef(0);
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
    const nowMs = Date.now();
    void Promise.all([loadDailyFocusCount(new Date(nowMs)), loadTimerRuntime(settings, nowMs)]).then(([count, restored]) => {
      if (!active) return;
      dailyDateKey.current = getLocalDateKey(new Date());
      setCompletedFocusSessionsToday(count);
      dispatch({ type: 'RESTORE', state: applyNativeTimerSnapshot(
        restored, getNativeTimerSnapshot(), settings, Date.now(),
      ) });
      setIsLoaded(true);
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

  const refreshDailyProgress = useCallback(() => {
    const today = new Date();
    const key = getLocalDateKey(today);
    if (key === dailyDateKey.current) return;
    dailyDateKey.current = key;
    const requestId = ++countRefreshId.current;
    setCompletedFocusSessionsToday(0);
    dispatch({ type: 'DAY_CHANGED' });
    void loadDailyFocusCount(today).then((count) => {
      if (dailyDateKey.current === key && countRefreshId.current === requestId) {
        setCompletedFocusSessionsToday(count);
      }
    });
  }, []);

  useEffect(() => {
    if (!isLoaded || !isForeground || state.status !== 'running') return;

    // The interval only refreshes state; the reducer reads the absolute deadline.
    const interval = setInterval(() => {
      refreshDailyProgress();
      const nowMs = Date.now();
      const current = stateRef.current;
      if (AppState.currentState === 'active' && current.endAtMs !== null
        && current.endAtMs <= nowMs && current.endAtMs >= foregroundSinceMs.current) {
        foregroundCompletionId.current = current.sessionId;
      }
      dispatch({ type: 'TICK', nowMs });
    }, 1000);
    return () => clearInterval(interval);
  }, [isLoaded, isForeground, state.status, refreshDailyProgress]);

  const pausedNotificationRemainingMs = state.status === 'paused' ? state.remainingMs : 0;

  useEffect(() => {
    if (!isLoaded) return;
    const requestPermission = promptForNotificationsOnStart.current;
    promptForNotificationsOnStart.current = false;
    syncTimerCompletionNotification(state, settings, requestPermission);
    // Remaining-time ticks do not change the native notification deadline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoaded, state.status, state.endAtMs, state.phase, state.currentRound,
    state.sessionId, state.durationSeconds, pausedNotificationRemainingMs,
    settings.roundsBeforeLongBreak, settings.notificationSound, settings.vibration, settings.silent]);

  const persistKey = [state.phase, state.status, state.currentRound, state.durationSeconds,
    state.endAtMs, state.completedAtMs, state.sessionId,
    state.status === 'paused' ? state.remainingMs : 0].join('|');

  useEffect(() => {
    if (!isLoaded || stateRef.current.status === 'completed') return;
    const snapshot = stateRef.current;
    const savedAtMs = Date.now();
    enqueueWrite(() => saveTimerRuntime(snapshot, undefined, savedAtMs));
  }, [isLoaded, persistKey, enqueueWrite]);

  useEffect(() => {
    if (!isLoaded) return;
    const reconcile = (nowMs: number) => {
      const current = stateRef.current;
      const nativeSnapshot = getNativeTimerSnapshot();
      const next = applyNativeTimerSnapshot(current, nativeSnapshot, settings, nowMs);
      if (next !== current) {
        if (nativeSnapshot?.status === 'expired' && next.status === 'completed'
          && AppState.currentState === 'active' && current.endAtMs !== null
          && current.endAtMs >= foregroundSinceMs.current) {
          foregroundCompletionId.current = current.sessionId;
        }
        stateRef.current = next;
        dispatch({ type: 'RESTORE', state: next });
      } else {
        dispatch({ type: 'TICK', nowMs });
      }
    };
    const removeNativeListener = listenForNativeTimerActions(() => reconcile(Date.now()));
    const subscription = AppState.addEventListener('change', (appState) => {
      const active = appState === 'active';
      foregroundSinceMs.current = active ? Date.now() : Number.POSITIVE_INFINITY;
      setIsForeground(active);
      if (active) {
        refreshDailyProgress();
        reconcile(Date.now());
        // Permission may have changed in system settings while the app was away.
        syncTimerCompletionNotification(stateRef.current, settings, false);
      }
    });
    return () => { subscription.remove(); removeNativeListener(); };
  }, [isLoaded, refreshDailyProgress, settings]);

  useEffect(() => {
    if (!isLoaded) return;
    const interval = setInterval(refreshDailyProgress, 60_000);
    return () => clearInterval(interval);
  }, [isLoaded, refreshDailyProgress]);

  useEffect(() => {
    if (!isLoaded) return;
    let timeout: ReturnType<typeof setTimeout>;
    const scheduleMidnight = () => {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timeout = setTimeout(() => {
        refreshDailyProgress();
        scheduleMidnight();
      }, Math.max(1, nextMidnight.getTime() - now.getTime()));
    };
    scheduleMidnight();
    return () => clearTimeout(timeout);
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
    if (completedInForeground && shouldPlayForegroundAlarm(settings)) {
      void playForegroundCompletionAlarm(completed, settings);
    }
    enqueueWrite(async () => {
      // The unique session row and next runtime snapshot commit as one SQLite transaction.
      const next = timerReducer(completed, { type: 'COMPLETE', nowMs: Date.now(), settings });
      try {
        await commitTimerCompletion(completed, next);
        if (completed.phase === 'focus') {
          const requestId = ++countRefreshId.current;
          const count = await loadDailyFocusCount(new Date());
          if (countRefreshId.current === requestId) setCompletedFocusSessionsToday(count);
        }
      } catch {
        // Storage failure must not trap the user on a completed phase.
        if (completed.phase === 'focus' && completed.completedAtMs !== null
          && getLocalDateKey(new Date(completed.completedAtMs)) === dailyDateKey.current) {
          setCompletedFocusSessionsToday((count) => count + 1);
        }
      }
      dispatch({ type: 'RESTORE', state: next });
    });
  }, [isLoaded, state, settings, enqueueWrite]);

  const start = useCallback(() => {
    if (stateRef.current.status !== 'idle') return;
    refreshDailyProgress();
    if (!notificationPermissionCheckedOnStart.current) {
      notificationPermissionCheckedOnStart.current = true;
      promptForNotificationsOnStart.current = true;
    }
    dispatch({ type: 'START', nowMs: Date.now(),
      sessionId: `${Date.now()}-${Math.random().toString(36).slice(2)}` });
  }, [refreshDailyProgress]);
  const pause = useCallback(() => {
    refreshDailyProgress();
    const nowMs = Date.now();
    const current = stateRef.current;
    if (current.status === 'running' && current.endAtMs !== null
      && current.endAtMs <= nowMs && current.endAtMs >= foregroundSinceMs.current
      && AppState.currentState === 'active') {
      foregroundCompletionId.current = current.sessionId;
    }
    dispatch({ type: 'PAUSE', nowMs });
  }, [refreshDailyProgress]);
  const resume = useCallback(() => {
    refreshDailyProgress();
    dispatch({ type: 'RESUME', nowMs: Date.now() });
  }, [refreshDailyProgress]);
  const reset = useCallback(() => {
    refreshDailyProgress();
    dispatch({ type: 'RESET', settings });
  }, [settings, refreshDailyProgress]);
  const selectPhase = useCallback((phase: TimerPhase) => {
    refreshDailyProgress();
    const nowMs = Date.now();
    const current = stateRef.current;
    if (current.status === 'running' && current.endAtMs !== null
      && current.endAtMs <= nowMs && current.endAtMs >= foregroundSinceMs.current
      && AppState.currentState === 'active') {
      foregroundCompletionId.current = current.sessionId;
    }
    dispatch({ type: 'SELECT_PHASE', phase, settings, nowMs });
    // Phase/status/session changes flow through the existing notification and persistence effects.
  }, [settings, refreshDailyProgress]);
  const resetRound = useCallback(() => {
    dispatch({ type: 'RESET_ROUND' });
  }, []);

  const clearStatistics = useCallback(async () => {
    const clearWork = writeQueue.current.catch(() => {}).then(async () => {
      await clearFocusStatistics();
      countRefreshId.current += 1;
      setCompletedFocusSessionsToday(0);
    });
    writeQueue.current = clearWork;
    await clearWork;
  }, []);

  return { state, completedFocusSessionsToday, isLoaded, isForeground, start, pause, resume, reset, selectPhase, resetRound, clearStatistics };
}
