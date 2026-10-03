import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { metrics, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export default function TimerScreen() {
  const { colors } = useAppTheme();

  return (
    <ScreenContainer>
      <Text style={[styles.text, { color: colors.textPrimary }]}>Pomodoro Timer</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open settings"
        onPress={() => router.push('./settings')}
        style={styles.navigationAction}
      >
        <Text style={[styles.text, { color: colors.textPrimary }]}>Settings</Text>
      </Pressable>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  text: typography.body,
  navigationAction: {
    minHeight: metrics.controlMinHeight,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
});
