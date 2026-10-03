import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { metrics } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

type ScreenContainerProps = PropsWithChildren<{
  width?: 'timer' | 'settings';
  style?: StyleProp<ViewStyle>;
}>;

export function ScreenContainer({ children, width = 'timer', style }: ScreenContainerProps) {
  const { colors } = useAppTheme();

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.canvas }]}>
      <View
        style={[
          styles.content,
          { maxWidth: width === 'settings' ? metrics.settingsMaxWidth : metrics.contentMaxWidth },
          style,
        ]}
      >
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: {
    flex: 1,
    width: '100%',
    alignSelf: 'center',
    paddingHorizontal: metrics.screenPadding,
  },
});
