import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { metrics, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export default function SettingsScreen() {
  const { colors } = useAppTheme();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.canvas }]}>
      <View style={styles.content}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to timer"
          onPress={() => router.back()}
          style={styles.navigationAction}
        >
          <Text style={[styles.text, { color: colors.textPrimary }]}>Back</Text>
        </Pressable>
        <Text style={[styles.text, { color: colors.textPrimary }]}>Settings</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: metrics.settingsMaxWidth,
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
