import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { metrics, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export default function TimerScreen() {
  const { colors } = useAppTheme();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.canvas }]}>
      <View style={styles.content}>
        <Text style={[styles.text, { color: colors.textPrimary }]}>Pomodoro Timer</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          onPress={() => router.push('./settings')}
          style={styles.navigationAction}
        >
          <Text style={[styles.text, { color: colors.textPrimary }]}>Settings</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: metrics.contentMaxWidth,
    alignSelf: 'center',
    paddingHorizontal: metrics.screenPadding,
  },
  text: typography.body,
  navigationAction: {
    minHeight: metrics.controlMinHeight,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
});
