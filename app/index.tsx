import { router } from 'expo-router';
import { useCallback } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotanicalLeaf } from '@/components/BotanicalLeaf';
import { PrimaryTimerButton } from '@/components/PrimaryTimerButton';
import { RoundStatusCard } from '@/components/RoundStatusCard';
import { TimerRing } from '@/components/TimerRing';
import { AppIcon } from '@/components/ui/AppIcon';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { useSettings } from '@/features/settings/SettingsProvider';
import { selectNextPhase, selectShowGoalBadge } from '@/features/timer/timer.selectors';
import { getAdjacentPhase, type PhaseSwipeDirection } from '@/features/timer/timer.phaseSelection';
import { useTimer } from '@/features/timer/TimerProvider';
import type { TimerPhase } from '@/features/timer/timer.types';
import { borders, metrics, radii, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';
import { formatDuration } from '@/utils/formatDuration';

const phaseLabels: Record<TimerPhase, string> = {
  focus: 'Focus Session',
  shortBreak: 'Short Break',
  longBreak: 'Long Break',
};

export default function TimerScreen() {
  const { colors } = useAppTheme();
  const { settings } = useSettings();
  const { state, completedFocusSessionsToday, start, pause, resume, reset, selectPhase } = useTimer();
  const handlePhaseSwipe = useCallback((direction: PhaseSwipeDirection) => {
    selectPhase(getAdjacentPhase(state.phase, direction));
  }, [state.phase, selectPhase]);
  const showGoalBadge = selectShowGoalBadge(completedFocusSessionsToday, settings);
  const sessionLabel = completedFocusSessionsToday === 1 ? 'session' : 'sessions';
  const remainingSeconds = state.remainingSeconds;
  const time = formatDuration(remainingSeconds);
  const progress = state.durationSeconds > 0
    ? Math.min(1, Math.max(0, remainingSeconds / state.durationSeconds))
    : 0;
  const next = selectNextPhase(state, settings);
  const buttonState = state.status === 'running' ? 'pause' : state.status === 'paused' ? 'resume' : 'start';
  const buttonAction = state.status === 'running' ? pause : state.status === 'paused' ? resume : start;
  const phaseLabel = phaseLabels[state.phase];
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableHeight = height - insets.top - insets.bottom;
  const compact = availableHeight < 690;
  const compactWidth = width <= 350;
  const horizontalPadding = compactWidth ? metrics.compactScreenPadding : metrics.screenPadding;
  const widthDiameter = Math.max(metrics.timerRingMinDiameter, Math.min(metrics.timerRingMaxDiameter, width - 80));
  const ringDiameter = Math.min(widthDiameter, Math.max(230, availableHeight - 390));
  const ringSlotExtraHeight = spacing.xl + spacing.base + spacing.md;

  return (
    <ScreenContainer style={{ paddingHorizontal: horizontalPadding }}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.headerLeaf} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <BotanicalLeaf size={30} />
            </View>
            <View style={styles.brandCopy}>
              <Text style={[styles.title, compactWidth && styles.compactTitle, { color: colors.textPrimary }]}>Pomodoro</Text>
              <Text style={[styles.subtitle, compactWidth && styles.compactSubtitle, { color: colors.textSecondary }]}>Focus today. A calmer tomorrow.</Text>
            </View>
          </View>
          <View style={[styles.headerActions, { gap: compactWidth ? 0 : spacing.xs }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open statistics"
              onPress={() => router.push('/statistics')}
              style={({ pressed }) => [styles.headerButton, pressed && { opacity: 0.6 }]}
            >
              <AppIcon name="stats" size={27} color={colors.textPrimary} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              onPress={() => router.push('/settings')}
              style={({ pressed }) => [styles.headerButton, pressed && { opacity: 0.6 }]}
            >
              <AppIcon name="settings" size={27} color={colors.textPrimary} />
            </Pressable>
          </View>
        </View>

        <View style={[styles.ringSlot, { minHeight: ringDiameter + ringSlotExtraHeight }]}>
          <View style={styles.dailyProgress}>
            <Text
              accessibilityRole="text"
              accessibilityLabel={`${completedFocusSessionsToday} focus ${sessionLabel} completed today`}
              style={[styles.focusCount, { color: colors.textSecondary }]}
            >
              {completedFocusSessionsToday} {sessionLabel} today
            </Text>
            {showGoalBadge ? (
              <>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={[styles.dailyProgressDivider, { backgroundColor: colors.divider }]}
                />
                <View accessible accessibilityRole="text" accessibilityLabel="Today’s Goal achieved" style={[styles.goalBadge, { backgroundColor: colors.accentSoft }]}>
                  <Image source={require('../assets/images/goal-checkmark.png')} style={styles.goalBadgeIcon} resizeMode="contain" accessible={false} />
                  <Text style={[styles.goalBadgeText, { color: colors.accentStrong }]}>Today’s Goal</Text>
                </View>
              </>
            ) : null}
          </View>
          <TimerRing
            diameter={ringDiameter}
            phase={state.phase}
            phaseLabel={phaseLabel.toUpperCase()}
            time={time}
            progress={progress}
            showStartMarker={state.status === 'running' || state.status === 'paused'}
            timeAccessibilityLabel={`${Math.floor(remainingSeconds / 60)} minutes ${remainingSeconds % 60} seconds remaining in ${phaseLabel.toLowerCase()}`}
            selectionDisabled={state.status === 'completed'}
            onPhaseSwipe={handlePhaseSwipe}
          />
        </View>

        <View style={styles.actions}>
          <PrimaryTimerButton
            state={buttonState}
            onPress={buttonAction}
            accessibilityLabel={`${buttonState === 'pause' ? 'Pause' : buttonState === 'resume' ? 'Resume' : 'Start'} ${phaseLabel.toLowerCase()} timer`}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset current timer"
            onPress={reset}
            style={({ pressed }) => [styles.resetButton, { backgroundColor: colors.surfacePressed }, pressed && { opacity: 0.8 }]}
          >
            <AppIcon name="reset" size={27} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={[styles.status, { marginTop: compact ? spacing.base : spacing.xxl }]}>
          <RoundStatusCard
            compact={compactWidth}
            currentRound={state.currentRound}
            roundsBeforeLongBreak={settings.roundsBeforeLongBreak}
            nextPhaseLabel={phaseLabels[next.phase]}
            nextDurationMinutes={next.durationSeconds / 60}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingTop: spacing.md, paddingBottom: spacing.xxxl },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, minWidth: 0 },
  headerLeaf: { marginTop: spacing.xs, marginRight: spacing.sm },
  brandCopy: { flex: 1, minWidth: 0 },
  title: typography.appTitle,
  compactTitle: typography.compactAppTitle,
  subtitle: { ...typography.appSubtitle, marginTop: spacing.xs },
  compactSubtitle: typography.compactAppSubtitle,
  headerActions: { flexDirection: 'row', marginLeft: spacing.xs },
  headerButton: {
    width: metrics.controlMinHeight,
    height: metrics.controlMinHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringSlot: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  dailyProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
    minHeight: spacing.xl + spacing.base,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  focusCount: { ...typography.caption, flexShrink: 1, textAlign: 'center', fontVariant: ['tabular-nums'] },
  dailyProgressDivider: { width: borders.hairline, height: spacing.lg },
  goalBadge: {
    alignSelf: 'center',
    flexShrink: 1,
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
  },
  goalBadgeIcon: { width: spacing.xl, height: spacing.xl },
  goalBadgeText: { ...typography.caption, flexShrink: 1, fontWeight: '600', textAlign: 'center' },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.base },
  resetButton: {
    width: metrics.resetButtonSize,
    height: metrics.resetButtonSize,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  status: { width: '100%' },
});
