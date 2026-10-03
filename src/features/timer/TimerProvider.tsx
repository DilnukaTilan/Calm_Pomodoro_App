import { createContext, type PropsWithChildren, useContext } from 'react';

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
  return <TimerContext.Provider value={timer}>{children}</TimerContext.Provider>;
}

export function useTimer(): PomodoroTimerRuntime {
  const timer = useContext(TimerContext);
  if (!timer) throw new Error('useTimer must be used within TimerProvider');
  return timer;
}
