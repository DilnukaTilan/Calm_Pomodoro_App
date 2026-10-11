import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { SettingsProvider } from '@/features/settings/SettingsProvider';
import { TimerProvider } from '@/features/timer/TimerProvider';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { useAppTheme } from '@/theme/useAppTheme';

function AppStack() {
  const { colors } = useAppTheme();

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="settings" />
      <Stack.Screen name="statistics" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <TimerProvider>
          <ThemeProvider>
            <AppStack />
          </ThemeProvider>
        </TimerProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
