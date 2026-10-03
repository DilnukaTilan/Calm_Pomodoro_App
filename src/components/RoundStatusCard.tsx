import { StyleSheet, Text, View } from 'react-native';

import { metrics, radii, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

type RoundStatusCardProps = {
  compact?: boolean;
  currentRound: number;
  roundsBeforeLongBreak: number;
  nextPhaseLabel: string;
  nextDurationMinutes: number;
};

export function RoundStatusCard({
  compact = false,
  currentRound,
  roundsBeforeLongBreak,
  nextPhaseLabel,
  nextDurationMinutes,
}: RoundStatusCardProps) {
  const { colors } = useAppTheme();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface }]}>
      <View style={[styles.column, compact && styles.compactRoundColumn]}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Round</Text>
        <Text style={[styles.value, { color: colors.textPrimary }]}>{currentRound} of {roundsBeforeLongBreak}</Text>
      </View>
      <View style={[styles.separator, { backgroundColor: colors.divider }]} />
      <View style={[styles.column, styles.nextColumn, compact && styles.compactNextColumn]}>
        <Text style={[styles.label, { color: colors.textSecondary }]}>Next</Text>
        <Text style={[styles.value, compact && styles.compactNextValue, { color: colors.textPrimary }]} numberOfLines={2}>
          {nextPhaseLabel} · {nextDurationMinutes} min
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    minHeight: 82,
    borderRadius: radii.lg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: metrics.cardHorizontalPadding,
    paddingVertical: spacing.base,
  },
  column: { flex: 1, minWidth: 0 },
  nextColumn: { flex: 1.3, paddingLeft: spacing.xl },
  compactRoundColumn: { flex: 0.65 },
  compactNextColumn: { flex: 1.6, paddingLeft: spacing.md },
  compactNextValue: typography.compactBodyMedium,
  label: typography.caption,
  value: { ...typography.bodyMedium, marginTop: spacing.xs },
  separator: { width: 1, alignSelf: 'stretch' },
});
