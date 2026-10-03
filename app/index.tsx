import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BotanicalLeaf } from '@/components/BotanicalLeaf';
import { NatureFooter } from '@/components/NatureFooter';
import { PrimaryTimerButton } from '@/components/PrimaryTimerButton';
import { RoundStatusCard } from '@/components/RoundStatusCard';
import { TimerRing } from '@/components/TimerRing';
import { AppIcon } from '@/components/ui/AppIcon';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { metrics, radii, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export default function TimerScreen() {
  const { colors } = useAppTheme();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableHeight = height - insets.top - insets.bottom;
  const compact = availableHeight < 690;
  const compactWidth = width <= 350;
  const horizontalPadding = compactWidth ? metrics.compactScreenPadding : metrics.screenPadding;
  const widthDiameter = Math.max(metrics.timerRingMinDiameter, Math.min(metrics.timerRingMaxDiameter, width - 80));
  const ringDiameter = Math.min(widthDiameter, Math.max(230, availableHeight - 390));
  const footerHeight = compact ? 90 : 140;

  return (
    <ScreenContainer style={{ paddingHorizontal: horizontalPadding }}>
      <View style={[styles.footer, { left: -horizontalPadding, right: -horizontalPadding }]}>
        <NatureFooter height={footerHeight} />
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: compact ? spacing.xxxl : footerHeight - spacing.sm }]}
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            onPress={() => router.push('./settings')}
            style={({ pressed }) => [styles.settingsButton, pressed && { opacity: 0.6 }]}
          >
            <AppIcon name="settings" size={27} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={[styles.ringSlot, { minHeight: ringDiameter + (compact ? spacing.base : spacing.xxl) }]}>
          <View style={!compact && styles.lowerRing}>
            <TimerRing diameter={ringDiameter} phaseLabel="FOCUS SESSION" time="25:00" progress={1} />
          </View>
        </View>

        <View style={styles.actions}>
          <PrimaryTimerButton state="start" accessibilityLabel="Start focus timer" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Reset current timer"
            accessibilityState={{ disabled: true }}
            disabled
            style={[styles.resetButton, { backgroundColor: colors.surfacePressed }]}
          >
            <AppIcon name="reset" size={27} color={colors.textPrimary} />
          </Pressable>
        </View>

        <View style={[styles.status, { marginTop: compact ? spacing.base : spacing.xxl }]}>
          <RoundStatusCard compact={compactWidth} />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingTop: spacing.md },
  footer: { position: 'absolute', bottom: 0, pointerEvents: 'none' },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, minWidth: 0 },
  headerLeaf: { marginTop: spacing.xs, marginRight: spacing.sm },
  brandCopy: { flex: 1, minWidth: 0 },
  title: typography.appTitle,
  compactTitle: typography.compactAppTitle,
  subtitle: { ...typography.appSubtitle, marginTop: spacing.xs },
  compactSubtitle: typography.compactAppSubtitle,
  settingsButton: {
    width: metrics.controlMinHeight,
    height: metrics.controlMinHeight,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: spacing.sm,
  },
  ringSlot: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  lowerRing: { transform: [{ translateY: spacing.base }] },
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
