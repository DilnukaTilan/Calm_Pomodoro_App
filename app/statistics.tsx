import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { SettingsRow } from '@/components/SettingsRow';
import { SettingsSection } from '@/components/SettingsSection';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { MonthContributionGraph } from '@/features/statistics/MonthContributionGraph';
import { formatFocusTime, loadFocusStatistics, type DailyFocusStat, type FocusStatistics } from '@/features/statistics/statistics';
import { useSettings } from '@/features/settings/SettingsProvider';
import { useTimer } from '@/features/timer/TimerProvider';
import { borders, metrics, radii, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

function localDateFromKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function dateLabel(key: string): string {
  return new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
    .format(localDateFromKey(key));
}

function Metric({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.metric} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={[styles.metricValue, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

export default function StatisticsScreen() {
  const { colors } = useAppTheme();
  const { width, fontScale } = useWindowDimensions();
  const { settings } = useSettings();
  const { clearStatistics, completedFocusSessionsToday } = useTimer();
  const [statistics, setStatistics] = useState<FocusStatistics | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [showClearConfirmation, setShowClearConfirmation] = useState(false);
  const [clearing, setClearing] = useState(false);
  const loadRequestId = useRef(0);

  const refresh = useCallback(async () => {
    const requestId = ++loadRequestId.current;
    try {
      const next = await loadFocusStatistics();
      if (requestId !== loadRequestId.current) return;
      setStatistics(next);
      setSelectedDate((key) => key && next.days.some((day) => day.dateKey === key) ? key : next.today.dateKey);
      setError(false);
    } catch {
      if (requestId === loadRequestId.current) setError(true);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    let active = true;
    let firstLoad = true;
    const reload = () => {
      const requestId = ++loadRequestId.current;
      void loadFocusStatistics().then((next) => {
        if (!active || requestId !== loadRequestId.current) return;
        setStatistics(next);
        setSelectedDate((key) => firstLoad && completedFocusSessionsToday > 0
          ? next.today.dateKey
          : key && next.days.some((day) => day.dateKey === key) ? key : next.today.dateKey);
        firstLoad = false;
        setError(false);
      }).catch(() => { if (active && requestId === loadRequestId.current) setError(true); });
    };
    reload();
    const interval = setInterval(reload, 60_000);
    const appState = AppState.addEventListener('change', (state) => { if (state === 'active') reload(); });
    return () => {
      active = false;
      loadRequestId.current += 1;
      clearInterval(interval);
      appState.remove();
    };
  }, [completedFocusSessionsToday]));

  const clear = async () => {
    setShowClearConfirmation(false);
    setClearing(true);
    try {
      await clearStatistics();
      await refresh();
    } catch {
      setError(true);
    } finally {
      setClearing(false);
    }
  };

  const selected: DailyFocusStat | undefined = statistics?.days.find((day) => day.dateKey === selectedDate);
  const maxSessions = Math.max(1, ...(statistics?.days.map((day) => day.sessions) ?? [0]));
  const horizontalPadding = width <= 350 ? metrics.compactScreenPadding : metrics.screenPadding;
  const goalProgress = Math.min(1, (statistics?.today.sessions ?? 0) / settings.dailyGoal);

  return (
    <ScreenContainer width="settings" style={{ paddingHorizontal: horizontalPadding }}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Statistics</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Back to timer"
            onPress={() => router.dismissTo('/')}
            style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}>
            <Text style={[styles.backGlyph, { color: colors.textPrimary }]}>‹</Text>
          </Pressable>
        </View>

        {error ? (
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <Text style={[styles.body, { color: colors.textPrimary }]}>Statistics are unavailable right now.</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Retry loading statistics" onPress={() => { void refresh(); }} style={styles.retry}>
              <Text style={[styles.body, { color: colors.accentStrong }]}>Retry</Text>
            </Pressable>
          </View>
        ) : statistics ? (
          <>
            <SettingsSection title="Today">
              <View style={styles.todayCard}>
                <Text style={[styles.todayValue, { color: colors.textPrimary }]}>{statistics.today.sessions}</Text>
                <Text style={[styles.body, { color: colors.textSecondary }]}>of {settings.dailyGoal} focus sessions</Text>
                <View accessibilityRole="progressbar" accessibilityLabel="Daily focus goal" accessibilityValue={{ min: 0, max: settings.dailyGoal, now: Math.min(statistics.today.sessions, settings.dailyGoal) }}
                  style={[styles.goalTrack, { backgroundColor: colors.accentSoft }]}>
                  <View style={[styles.goalFill, { backgroundColor: colors.accent, width: `${goalProgress * 100}%` }]} />
                </View>
                <Text style={[styles.caption, { color: colors.textSecondary }]}>{formatFocusTime(statistics.today.focusSeconds)} completed focus time</Text>
              </View>
            </SettingsSection>

            <SettingsSection title="Last 7 Days">
              <View style={styles.weekCard}>
                {statistics.weekSessions === 0 ? (
                  <Text style={[styles.emptyMessage, { color: colors.textSecondary }]}>Your completed focus sessions will appear here.</Text>
                ) : null}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chart}>
                  {statistics.days.map((day) => {
                    const isSelected = day.dateKey === selectedDate;
                    const dayName = new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(localDateFromKey(day.dateKey));
                    return (
                      <Pressable key={day.dateKey} accessibilityRole="button"
                        accessibilityLabel={`${dateLabel(day.dateKey)}: ${day.sessions} completed focus sessions, ${formatFocusTime(day.focusSeconds)}`}
                        accessibilityState={{ selected: isSelected }} onPress={() => setSelectedDate(day.dateKey)}
                        style={[styles.barColumn, { width: Math.max(metrics.statisticsBarTouchWidth, Math.ceil(metrics.statisticsBarTouchWidth * fontScale)) }]}>
                        <Text style={[styles.barCount, { color: colors.textSecondary }]}>{day.sessions || ' '}</Text>
                        <View style={styles.barSlot}>
                          <View style={[styles.bar, {
                            height: day.sessions ? Math.max(metrics.statisticsBarMinHeight, Math.round(day.sessions / maxSessions * metrics.statisticsBarMaxHeight)) : 3,
                            backgroundColor: isSelected ? colors.accentStrong : day.sessions ? colors.accentMuted : colors.ringTrack,
                          }]} />
                        </View>
                        <Text style={[styles.dayLabel, { color: isSelected ? colors.textPrimary : colors.textSecondary }]}>{dayName}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                {selected ? <Text style={[styles.selectedDay, { color: colors.textSecondary }]}>
                  {dateLabel(selected.dateKey)} · {selected.sessions} sessions · {formatFocusTime(selected.focusSeconds)}
                </Text> : null}
                <View style={[styles.divider, { backgroundColor: colors.divider }]} />
                <View style={styles.metricsRow}>
                  <Metric label="Sessions" value={String(statistics.weekSessions)} />
                  <Metric label="Focus time" value={formatFocusTime(statistics.weekFocusSeconds)} />
                  <Metric label="Active days" value={`${statistics.activeDays} of 7`} />
                </View>
              </View>
            </SettingsSection>

            <SettingsSection title="This Month">
              <MonthContributionGraph days={statistics.monthDays} todayDateKey={statistics.today.dateKey} />
            </SettingsSection>

            <SettingsSection title="All Time">
              <View style={styles.metricsRow}>
                <Metric label="Sessions" value={String(statistics.allTimeSessions)} />
                <Metric label="Focus time" value={formatFocusTime(statistics.allTimeFocusSeconds)} />
              </View>
            </SettingsSection>

            <SettingsSection title="Your Data">
              <SettingsRow title="Clear statistics" subtitle="Remove completed focus history from this device" value="Clear"
                accessibilityLabel="Clear statistics from this device" onPress={() => setShowClearConfirmation(true)} />
            </SettingsSection>
            <Text style={[styles.note, { color: colors.textSecondary }]}>
              Only completed focus sessions count. Data is stored on this device.
              {statistics.hasLegacyCounts ? ' Earlier saved counts have no recorded duration.' : ''}
            </Text>
          </>
        ) : <Text style={[styles.body, { color: colors.textSecondary }]}>Loading statistics…</Text>}
      </ScrollView>

      <Modal transparent visible={showClearConfirmation} animationType="fade" onRequestClose={() => setShowClearConfirmation(false)}>
        <View style={styles.modalRoot}>
          <Pressable style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]} onPress={() => setShowClearConfirmation(false)} />
          <View accessibilityViewIsModal style={[styles.dialog, { backgroundColor: colors.surface }]}>
            <Text accessibilityRole="header" style={[styles.dialogTitle, { color: colors.textPrimary }]}>Clear statistics?</Text>
            <Text style={[styles.body, { color: colors.textSecondary }]}>This removes completed focus history and today’s count. Your timer and settings stay as they are.</Text>
            <View style={styles.dialogActions}>
              <Pressable accessibilityRole="button" onPress={() => setShowClearConfirmation(false)}
                style={[styles.dialogButton, { backgroundColor: colors.surfaceSoft }]}>
                <Text style={[styles.dialogButtonText, { color: colors.textPrimary }]}>Cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Confirm clear statistics" disabled={clearing} onPress={() => { void clear(); }}
                style={[styles.dialogButton, { backgroundColor: colors.accentStrong }]}>
                <Text style={[styles.dialogButtonText, { color: colors.primaryActionText }]}>Clear</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingTop: spacing.md, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.base },
  title: typography.screenTitle,
  backButton: { width: metrics.controlMinHeight, height: metrics.controlMinHeight, alignItems: 'center', justifyContent: 'center' },
  backGlyph: { fontSize: 34, lineHeight: 40, marginTop: -spacing.xs },
  card: { borderRadius: radii.md, padding: spacing.base },
  todayCard: { padding: spacing.base },
  todayValue: typography.statisticsDisplay,
  body: typography.body,
  caption: { ...typography.caption, marginTop: spacing.md },
  goalTrack: { height: spacing.sm, borderRadius: radii.pill, overflow: 'hidden', marginTop: spacing.base },
  goalFill: { height: '100%', borderRadius: radii.pill },
  weekCard: { padding: spacing.base },
  emptyMessage: { ...typography.caption, marginBottom: spacing.sm },
  chart: { flexDirection: 'row', gap: spacing.xs, justifyContent: 'space-between', flexGrow: 1 },
  barColumn: { minHeight: metrics.statisticsBarColumnHeight, alignItems: 'center', justifyContent: 'flex-end' },
  barCount: typography.micro,
  barSlot: { height: metrics.statisticsChartHeight, width: '100%', alignItems: 'center', justifyContent: 'flex-end', paddingVertical: spacing.xs },
  bar: { width: '62%', maxWidth: metrics.statisticsBarMaxWidth, minWidth: metrics.statisticsBarMinWidth, borderRadius: radii.sm },
  dayLabel: typography.micro,
  selectedDay: { ...typography.caption, textAlign: 'center', marginTop: spacing.md },
  divider: { height: borders.hairline, marginTop: spacing.base, marginBottom: spacing.md },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: spacing.base },
  metric: { flex: 1, alignItems: 'center', paddingHorizontal: spacing.xs },
  metricValue: typography.bodyMedium,
  metricLabel: { ...typography.micro, textAlign: 'center', marginTop: spacing.xs },
  note: { ...typography.caption, marginTop: spacing.base, paddingHorizontal: spacing.sm },
  retry: { minHeight: metrics.controlMinHeight, justifyContent: 'center', alignSelf: 'flex-start' },
  modalRoot: { flex: 1, justifyContent: 'center', paddingHorizontal: metrics.screenPadding },
  modalBackdrop: StyleSheet.absoluteFill,
  dialog: { width: '100%', maxWidth: metrics.contentMaxWidth - spacing.display, alignSelf: 'center', borderRadius: radii.md, padding: spacing.base },
  dialogTitle: { ...typography.bodyMedium, marginBottom: spacing.sm },
  dialogActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  dialogButton: { flex: 1, minHeight: metrics.controlMinHeight, alignItems: 'center', justifyContent: 'center', borderRadius: radii.sm },
  dialogButtonText: typography.bodyMedium,
});
