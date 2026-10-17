import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { borders, metrics, radii, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

import { contributionLevel, formatFocusTime, type DailyFocusStat } from './statistics';

type MonthContributionGraphProps = {
  days: DailyFocusStat[];
  todayDateKey: string;
};

function localDate(dateKey: string): Date {
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function MonthContributionGraph({ days, todayDateKey }: MonthContributionGraphProps) {
  const { colors } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  const [selectedDate, setSelectedDate] = useState(todayDateKey);
  const firstDate = localDate(days[0].dateKey);
  const monthLabel = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(firstDate);
  const dateFormatter = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  const weekdayFormatter = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
  const totalSessions = days.reduce((sum, day) => sum + day.sessions, 0);
  const totalFocusSeconds = days.reduce((sum, day) => sum + day.focusSeconds, 0);
  const activeDays = days.filter((day) => day.sessions > 0).length;
  const selected = days.find((day) => day.dateKey === selectedDate)
    ?? days.find((day) => day.dateKey === todayDateKey) ?? days[0];
  const palette = [colors.ringTrack, colors.accentSoft, colors.accentMuted, colors.accent, colors.accentStrong];
  const cellSize = metrics.controlMinHeight * Math.max(1, fontScale);
  const boxSize = metrics.statisticsContributionDaySize * Math.max(1, fontScale);
  // Monday first. Calendar arithmetic stays local, including through daylight-saving changes.
  const leadingDays = (firstDate.getDay() + 6) % 7;
  const cellCount = Math.ceil((leadingDays + days.length) / 7) * 7;
  const weeks = Array.from({ length: cellCount / 7 }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => days[week * 7 + weekday - leadingDays] ?? null));

  return (
    <View style={styles.card}>
      <Text accessibilityRole="header" style={[styles.month, { color: colors.textPrimary }]}>{monthLabel}</Text>
      <Text style={[styles.summary, { color: colors.textSecondary }]}>
        {formatFocusTime(totalFocusSeconds)} focus time · {totalSessions} {totalSessions === 1 ? 'session' : 'sessions'} · {activeDays} active {activeDays === 1 ? 'day' : 'days'}
      </Text>
      {totalFocusSeconds === 0 ? (
        <Text style={[styles.emptyMessage, { color: colors.textSecondary }]}>Completed focus time adds color to your month.</Text>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={[styles.calendar, { width: cellSize * 7 + spacing.xs * 6 }]}>
          <View style={styles.row}>
            {Array.from({ length: 7 }, (_, index) => (
              <Text key={index} accessible={false} style={[styles.weekday, { color: colors.textSecondary }]}>
                {weekdayFormatter.format(new Date(2024, 0, 1 + index))}
              </Text>
            ))}
          </View>
          {weeks.map((week, index) => (
            <View key={index} style={styles.row}>
              {week.map((day, weekday) => {
                if (!day) return <View key={`blank-${weekday}`} style={styles.cell} />;
                const level = contributionLevel(day.focusSeconds);
                const isToday = day.dateKey === todayDateKey;
                const isSelected = day.dateKey === selected.dateKey;
                const isFuture = day.dateKey > todayDateKey;
                return (
                  <Pressable key={day.dateKey} accessibilityRole="button"
                    accessibilityLabel={`${dateFormatter.format(localDate(day.dateKey))}${isToday ? ', today' : ''}: ${isFuture ? 'upcoming day' : `${formatFocusTime(day.focusSeconds)} recorded completed focus time, ${day.sessions} completed focus ${day.sessions === 1 ? 'session' : 'sessions'}`}`}
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => setSelectedDate(day.dateKey)}
                    style={({ pressed }) => [styles.cell, styles.dayTarget, { opacity: pressed ? 0.7 : 1 }]}>
                    <View style={[styles.day, {
                      width: boxSize,
                      height: boxSize,
                      backgroundColor: isFuture ? colors.surfaceSoft : palette[level],
                      borderColor: isSelected ? colors.textPrimary : isToday ? colors.accentStrong : colors.surface,
                    }]}>
                      <Text style={[styles.dayNumber, {
                        color: isFuture ? colors.textSecondary : level === 4 ? colors.primaryActionText
                          : level >= 2 ? colors.contributionText : colors.textPrimary,
                      }]}>{Number(day.dateKey.slice(-2))}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      </ScrollView>
      <View accessible accessibilityLabel="Recorded completed focus time color scale: no time, more than zero and less than 1 hour, 1 to less than 2 hours, 2 to less than 3 hours, and 3 hours or more" style={styles.legend}>
        <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>Less</Text>
        {palette.map((color, index) => <View key={index} style={[styles.swatch, { backgroundColor: color }]} />)}
        <Text style={[styles.legendLabel, { color: colors.textSecondary }]}>More</Text>
      </View>
      <Text accessibilityLiveRegion="polite" style={[styles.detail, { color: colors.textSecondary }]}>
        {dateFormatter.format(localDate(selected.dateKey))} · {selected.dateKey > todayDateKey
          ? 'Upcoming day' : `${formatFocusTime(selected.focusSeconds)} focus time · ${selected.sessions} ${selected.sessions === 1 ? 'session' : 'sessions'}`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: spacing.base },
  month: typography.bodyMedium,
  summary: { ...typography.caption, marginTop: spacing.xs, marginBottom: spacing.base },
  emptyMessage: { ...typography.caption, marginBottom: spacing.md },
  scrollContent: { flexGrow: 1, justifyContent: 'center' },
  calendar: { gap: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.xs },
  weekday: { ...typography.micro, flex: 1, textAlign: 'center', marginBottom: spacing.xs },
  cell: { flex: 1, minWidth: metrics.controlMinHeight, aspectRatio: 1 },
  dayTarget: { alignItems: 'center', justifyContent: 'center' },
  day: { borderRadius: radii.xs, borderWidth: borders.control, alignItems: 'center', justifyContent: 'center' },
  dayNumber: { ...typography.micro, fontVariant: ['tabular-nums'] },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: spacing.xs, marginTop: spacing.md },
  legendLabel: typography.micro,
  swatch: { width: metrics.statisticsContributionSwatchSize, height: metrics.statisticsContributionSwatchSize, borderRadius: borders.control * 2 },
  detail: { ...typography.caption, marginTop: spacing.md },
});
