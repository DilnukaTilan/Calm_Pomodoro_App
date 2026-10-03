import { createContext, type PropsWithChildren, useContext, useEffect, useRef, useState } from 'react';

import { loadSettings, saveSettings } from '../../lib/storage';
import { DEFAULT_SETTINGS } from './settings.defaults';
import type { PomodoroSettings } from './settings.types';
import { validateSettings } from './settings.validation';

type SettingsContextValue = {
  settings: PomodoroSettings;
  isLoaded: boolean;
  updateSetting: <K extends keyof PomodoroSettings>(key: K, value: PomodoroSettings[K]) => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: PropsWithChildren) {
  const [settings, setSettings] = useState<PomodoroSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const settingsRef = useRef<PomodoroSettings>(DEFAULT_SETTINGS);
  const loadPromise = useRef<Promise<PomodoroSettings> | null>(null);
  const writeQueue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    let active = true;

    loadPromise.current ??= loadSettings();
    void loadPromise.current.then((storedSettings) => {
      if (!active) return;
      settingsRef.current = storedSettings;
      setSettings(storedSettings);
      setLoaded(true);
    });

    return () => { active = false; };
  }, []);

  const updateSetting: SettingsContextValue['updateSetting'] = (key, value) => {
    if (!loaded) return;
    const next = validateSettings({ ...settingsRef.current, [key]: value });
    settingsRef.current = next;
    setSettings(next);
    // Serialize writes so a rapid sequence of taps cannot leave an older value on disk.
    writeQueue.current = writeQueue.current.then(() => saveSettings(next));
  };

  return <SettingsContext.Provider value={{ settings, isLoaded: loaded, updateSetting }}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error('useSettings must be used within SettingsProvider');
  return context;
}
