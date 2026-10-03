import { createContext, type PropsWithChildren } from 'react';

import { lightTheme, type AppTheme } from './tokens';

export const ThemeContext = createContext<AppTheme>(lightTheme);

export function ThemeProvider({ children }: PropsWithChildren) {
  return <ThemeContext.Provider value={lightTheme}>{children}</ThemeContext.Provider>;
}
