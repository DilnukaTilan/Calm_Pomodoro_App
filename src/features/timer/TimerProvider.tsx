import { createContext, type PropsWithChildren, useContext } from 'react';
import { useKeepAwake } from 'expo-keep-awake';
import { AppState } from 'react-native';

import { useSettings } from '../settings/SettingsProvider';
import { usePomodoroTimer, type PomodoroTimerRuntime } from './usePomodoroTimer';

const TimerContext = createContext<PomodoroTimerRuntime | null>(null);

export function TimerProvider({ children }: PropsWithChildren) {
  const { settings, isLoaded } = useSettings();
  if (!isLoaded) return null;
  return <LoadedTimerProvider settings={settings}>{children}</LoadedTimerProvider>;
}

function LoadedTimerProvider({ children, settings }: PropsWithChildren<{ settings: ReturnType<typeof useSettings>['settings'] }>) {
  const timer = usePomodoroTimer(settings);
  if (!timer.isLoaded) return null;
  return (
    <TimerContext.Provider value={timer}>
      {settings.keepAwake && timer.state.status === 'running' && timer.isForeground
        && AppState.currentState === 'active' && <RunningKeepAwake />}
      {children}
    </TimerContext.Provider>
  );
}

function RunningKeepAwake() {
  useKeepAwake(undefined, { suppressDeactivateWarnings: true });
  return null;
}

export function useTimer(): PomodoroTimerRuntime {
  const timer = useContext(TimerContext);
  if (!timer) throw new Error('useTimer must be used within TimerProvider');
  return timer;
}
