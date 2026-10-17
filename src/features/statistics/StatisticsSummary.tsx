import { StyleSheet, Text, View } from 'react-native';

import { borders, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { formatFocusTime, formatStatisticsDate, type DailyFocusStat } from './statistics';

export function StatisticsMetric({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.metric} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.metricValue, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

export function StatisticsDaySummary({ day }: { day: DailyFocusStat }) {
  const { colors } = useAppTheme();
  const date = formatStatisticsDate(day.dateKey);
  const focusTime = formatFocusTime(day.focusSeconds);
  const sessions = `${day.sessions} ${day.sessions === 1 ? 'session' : 'sessions'}`;

  return (
    <Text accessibilityLiveRegion="polite"
      accessibilityLabel={`${date}: ${sessions} completed, ${focusTime} recorded completed focus time`}
      style={[styles.selectedDay, { color: colors.textSecondary }]}>
      {date} · {sessions} · {focusTime}
    </Text>
  );
}

type StatisticsPeriodSummaryProps = {
  sessions: number;
  focusSeconds: number;
  activeDays: number;
  dayCount: number;
};

export function StatisticsPeriodSummary({ sessions, focusSeconds, activeDays, dayCount }: StatisticsPeriodSummaryProps) {
  const { colors } = useAppTheme();
  return (
    <>
      <View style={[styles.divider, { backgroundColor: colors.divider }]} />
      <View style={styles.metricsRow}>
        <StatisticsMetric label="Sessions" value={String(sessions)} />
        <StatisticsMetric label="Focus time" value={formatFocusTime(focusSeconds)} />
        <StatisticsMetric label="Active days" value={`${activeDays} of ${dayCount}`} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  selectedDay: { ...typography.caption, textAlign: 'center', marginTop: spacing.md },
  divider: { height: borders.hairline, marginTop: spacing.base, marginBottom: spacing.md },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: spacing.base },
  metric: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.xs },
  metricValue: typography.bodyMedium,
  metricLabel: { ...typography.micro, textAlign: 'center', marginTop: spacing.xs },
});
