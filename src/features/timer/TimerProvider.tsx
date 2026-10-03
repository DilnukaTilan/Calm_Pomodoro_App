import { createContext, type PropsWithChildren, useContext } from 'react';

import { useSettings } from '../settings/SettingsProvider';
import { usePomodoroTimer, type PomodoroTimerRuntime } from './usePomodoroTimer';

const TimerContext = createContext<PomodoroTimerRuntime | null>(null);

export function TimerProvider({ children }: PropsWithChildren) {
  const { settings } = useSettings();
  const timer = usePomodoroTimer(settings);

  return <TimerContext.Provider value={timer}>{children}</TimerContext.Provider>;
}

export function useTimer(): PomodoroTimerRuntime {
  const timer = useContext(TimerContext);
  if (!timer) throw new Error('useTimer must be used within TimerProvider');
  return timer;
}
