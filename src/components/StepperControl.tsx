import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { borders, metrics, radii, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

type StepperControlProps = {
  value: number;
  min: number;
  max: number;
  step?: number;
  valueLabel?: string;
  accessibilityLabel: string;
  onChange: (value: number) => void;
};

export function StepperControl({
  value,
  min,
  max,
  step = 1,
  valueLabel,
  accessibilityLabel,
  onChange,
}: StepperControlProps) {
  const { colors } = useAppTheme();
  const canDecrease = value > min;
  const canIncrease = value < max;

  return (
    <View style={styles.container}>
      <Text style={[styles.value, { color: colors.textSecondary }]}>{valueLabel ?? value}</Text>
      <View style={[styles.shell, { backgroundColor: colors.controlFill }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${accessibilityLabel}`}
          accessibilityState={{ disabled: !canDecrease }}
          disabled={!canDecrease}
          onPress={() => onChange(Math.max(min, value - step))}
          style={({ pressed }) => [styles.action, pressed && { backgroundColor: colors.surfacePressed }]}
        >
          <View style={!canDecrease && styles.disabled}>
            <AppIcon name="minus" size={20} />
          </View>
        </Pressable>
        <View style={[styles.divider, { backgroundColor: colors.divider }]} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${accessibilityLabel}`}
          accessibilityState={{ disabled: !canIncrease }}
          disabled={!canIncrease}
          onPress={() => onChange(Math.min(max, value + step))}
          style={({ pressed }) => [styles.action, pressed && { backgroundColor: colors.surfacePressed }]}
        >
          <View style={!canIncrease && styles.disabled}>
            <AppIcon name="plus" size={20} />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  value: { ...typography.caption, textAlign: 'right' },
  shell: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.sm,
    overflow: 'hidden',
  },
  action: {
    width: metrics.controlMinHeight,
    height: metrics.controlMinHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: { width: borders.hairline, height: metrics.controlMinHeight - spacing.md * 2 },
  disabled: { opacity: 0.35 },
});
