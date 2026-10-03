import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, useWindowDimensions, View } from 'react-native';

import { SettingsRow } from '@/components/SettingsRow';
import { SettingsSection } from '@/components/SettingsSection';
import { StepperControl } from '@/components/StepperControl';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { metrics, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

const initialDurations = {
  focus: 25,
  shortBreak: 5,
  longBreak: 15,
  rounds: 4,
  dailyGoal: 8,
};

type DurationKey = keyof typeof initialDurations;

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const [values, setValues] = useState(initialDurations);
  const [autoStartBreaks, setAutoStartBreaks] = useState(true);
  const [autoStartPomodoros, setAutoStartPomodoros] = useState(false);
  const [keepPhoneAwake, setKeepPhoneAwake] = useState(true);
  const [vibration, setVibration] = useState(true);
  const [silent, setSilent] = useState(false);

  const setValue = (key: DurationKey, value: number) => {
    setValues((current) => ({ ...current, [key]: value }));
  };

  const switchColors = { false: colors.controlInactive, true: colors.accent };
  const horizontalPadding = width <= 350 ? metrics.compactScreenPadding : metrics.screenPadding;

  return (
    <ScreenContainer width="settings" style={{ paddingHorizontal: horizontalPadding }}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: colors.textPrimary }]}>Settings</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to timer"
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.6 }]}
          >
            <Text style={[styles.backGlyph, { color: colors.textPrimary }]}>‹</Text>
          </Pressable>
        </View>

        <SettingsSection title="Timer Durations">
          <SettingsRow title="Focus duration" showSeparator trailing={
            <StepperControl value={values.focus} valueLabel={`${values.focus} min`} min={5} max={120} step={5} accessibilityLabel="focus duration" onChange={(value) => setValue('focus', value)} />
          } />
          <SettingsRow title="Short break" showSeparator trailing={
            <StepperControl value={values.shortBreak} valueLabel={`${values.shortBreak} min`} min={1} max={30} accessibilityLabel="short break" onChange={(value) => setValue('shortBreak', value)} />
          } />
          <SettingsRow title="Long break" showSeparator trailing={
            <StepperControl value={values.longBreak} valueLabel={`${values.longBreak} min`} min={5} max={60} step={5} accessibilityLabel="long break" onChange={(value) => setValue('longBreak', value)} />
          } />
          <SettingsRow title="Rounds before long break" trailing={
            <StepperControl value={values.rounds} min={1} max={10} accessibilityLabel="rounds before long break" onChange={(value) => setValue('rounds', value)} />
          } />
        </SettingsSection>

        <SettingsSection title="Behavior">
          <SettingsRow title="Auto-start breaks" showSeparator trailing={
            <Switch accessibilityLabel="Auto-start breaks" value={autoStartBreaks} onValueChange={setAutoStartBreaks} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
          <SettingsRow title="Auto-start Pomodoros" showSeparator trailing={
            <Switch accessibilityLabel="Auto-start Pomodoros" value={autoStartPomodoros} onValueChange={setAutoStartPomodoros} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
          <SettingsRow title="Keep phone awake" trailing={
            <Switch accessibilityLabel="Keep phone awake" value={keepPhoneAwake} onValueChange={setKeepPhoneAwake} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
        </SettingsSection>

        <SettingsSection title="Notifications">
          <SettingsRow title="Notification sound" value="Chime" showChevron showSeparator />
          <SettingsRow title="Vibration" showSeparator trailing={
            <Switch accessibilityLabel="Vibration" value={vibration} onValueChange={setVibration} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
          <SettingsRow title="Silent" trailing={
            <Switch accessibilityLabel="Silent" value={silent} onValueChange={setSilent} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
        </SettingsSection>

        <SettingsSection title="Goals">
          <SettingsRow title="Daily goal" subtitle="Target number of focus sessions" trailing={
            <StepperControl value={values.dailyGoal} min={1} max={20} accessibilityLabel="daily goal" onChange={(value) => setValue('dailyGoal', value)} />
          } />
        </SettingsSection>

        <SettingsSection title="Appearance">
          <SettingsRow title="Theme" value="Light" showChevron />
        </SettingsSection>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { paddingTop: spacing.md, paddingBottom: spacing.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.base },
  title: typography.screenTitle,
  backButton: {
    width: metrics.controlMinHeight,
    height: metrics.controlMinHeight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backGlyph: { fontSize: 34, lineHeight: 40, marginTop: -spacing.xs },
});
