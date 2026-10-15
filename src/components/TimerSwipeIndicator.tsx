import { StyleSheet, View } from 'react-native';

import type { TimerPhase } from '@/features/timer/timer.types';
import { metrics, radii, spacing } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

const phases: readonly TimerPhase[] = ['focus', 'shortBreak', 'longBreak'];

export function TimerSwipeIndicator({ phase }: { phase: TimerPhase }) {
  const { colors } = useAppTheme();

  return (
    <View
      style={styles.indicator}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {phases.map((item) => (
        <View
          key={item}
          style={[
            styles.dot,
            {
              width: item === phase ? metrics.timerSwipeActiveDotWidth : metrics.timerSwipeDotSize,
              backgroundColor: item === phase ? colors.accentStrong : colors.ringTrack,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    height: metrics.timerSwipeIndicatorHeight,
    marginTop: spacing.sm,
    flexShrink: 0,
    pointerEvents: 'none',
  },
  dot: { height: metrics.timerSwipeDotSize, borderRadius: radii.pill },
});
