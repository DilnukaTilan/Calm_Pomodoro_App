import { Pressable, StyleSheet, Text, useWindowDimensions } from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { metrics, radii, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

type TimerButtonState = 'start' | 'pause' | 'resume';

type PrimaryTimerButtonProps = {
  state: TimerButtonState;
  onPress?: () => void;
  accessibilityLabel: string;
  label?: string;
  disabled?: boolean;
};

const defaultLabels: Record<TimerButtonState, string> = {
  start: 'Start',
  pause: 'Pause',
  resume: 'Resume',
};

export function PrimaryTimerButton({
  state,
  onPress,
  accessibilityLabel,
  label = defaultLabels[state],
  disabled = false,
}: PrimaryTimerButtonProps) {
  const { colors, shadows } = useAppTheme();
  const { fontScale } = useWindowDimensions();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: disabled || !onPress }}
      disabled={disabled || !onPress}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        fontScale > 1 && styles.largeTextButton,
        shadows.soft,
        { backgroundColor: colors.accentStrong },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <AppIcon name={state === 'pause' ? 'pause' : 'play'} size={24} color={colors.primaryActionText} />
      <Text style={[styles.label, { color: colors.primaryActionText }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: metrics.primaryButtonHeight,
    minWidth: metrics.controlMinHeight,
    flex: 1,
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
  },
  largeTextButton: { flexDirection: 'column', gap: spacing.xs, paddingHorizontal: spacing.base },
  label: { ...typography.button, flexShrink: 1, textAlign: 'center' },
  pressed: { opacity: 0.9 },
  disabled: { opacity: 0.5 },
});
