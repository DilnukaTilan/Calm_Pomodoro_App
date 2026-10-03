import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { metrics, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export default function SettingsScreen() {
  const { colors } = useAppTheme();

  return (
    <ScreenContainer width="settings">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to timer"
        onPress={() => router.back()}
        style={styles.navigationAction}
      >
        <Text style={[styles.text, { color: colors.textPrimary }]}>Back</Text>
      </Pressable>
      <Text style={[styles.text, { color: colors.textPrimary }]}>Settings</Text>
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
