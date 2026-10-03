import { createContext, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';
import { StatusBar } from 'expo-status-bar';

import { useSettings } from '../features/settings/SettingsProvider';
import { darkTheme, lightTheme, type AppTheme } from './tokens';

export const ThemeContext = createContext<AppTheme>(lightTheme);

export function ThemeProvider({ children }: PropsWithChildren) {
  const { settings } = useSettings();
  const deviceScheme = useColorScheme();
  const mode = settings.theme === 'system' ? deviceScheme : settings.theme;
  const theme = mode === 'dark' ? darkTheme : lightTheme;

  return (
    <ThemeContext.Provider value={theme}>
      <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
      {children}
    </ThemeContext.Provider>
  );
}
