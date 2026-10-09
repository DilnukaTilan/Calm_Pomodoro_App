import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { AppState, Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, useWindowDimensions, View } from 'react-native';

import { SettingsRow } from '@/components/SettingsRow';
import { SettingsSection } from '@/components/SettingsSection';
import { StepperControl } from '@/components/StepperControl';
import { ScreenContainer } from '@/components/ui/ScreenContainer';
import { useSettings } from '@/features/settings/SettingsProvider';
import { useTimer } from '@/features/timer/TimerProvider';
import { chooseDeviceNotificationSound, getDeviceNotificationSound, isNotificationPermissionDenied, openNotificationPermissionSettings, type DeviceNotificationSound } from '@/lib/notifications';
import { formatDeviceNotificationSound } from '@/lib/notification.logic';
import { metrics, radii, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

type ChoiceSetting = 'notificationSound' | 'theme';

const soundChoices = [
  { value: 'chime', label: 'Default' },
  { value: 'none', label: 'None' },
] as const;

const themeChoices = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
] as const;

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const { settings, isLoaded, updateSetting } = useSettings();
  const { state: timerState, resetRound } = useTimer();
  const [selection, setSelection] = useState<ChoiceSetting | null>(null);
  const [showResetConfirmation, setShowResetConfirmation] = useState(false);
  const [deviceSound, setDeviceSound] = useState<DeviceNotificationSound | undefined>(undefined);
  const [notificationPermissionDenied, setNotificationPermissionDenied] = useState(false);
  const devicePickerOpen = useRef(false);
  const hasDeviceSoundPicker = Platform.OS === 'android' && Number(Platform.Version) >= 26;

  useEffect(() => {
    if (!hasDeviceSoundPicker) return;
    let active = true;
    const refresh = () => {
      if (devicePickerOpen.current) return;
      void getDeviceNotificationSound().then((sound) => {
        if (!active || devicePickerOpen.current) return;
        setDeviceSound(sound);
      }).catch(() => {});
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => { active = false; subscription.remove(); };
  }, [hasDeviceSoundPicker]);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void isNotificationPermissionDenied().then((denied) => {
        if (active) setNotificationPermissionDenied(denied);
      }).catch(() => {});
    };
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => { active = false; subscription.remove(); };
  }, []);

  const switchColors = { false: colors.controlInactive, true: colors.accent };
  const horizontalPadding = width <= 350 ? metrics.compactScreenPadding : metrics.screenPadding;

  // The route is mounted immediately; wait for storage before showing editable defaults.
  if (!isLoaded) return null;

  const choices = selection === 'notificationSound' ? soundChoices : themeChoices;
  const selectedValue = selection === 'notificationSound' ? settings.notificationSound : settings.theme;

  const chooseValue = (value: string) => {
    if (selection === 'notificationSound' && (value === 'chime' || value === 'none')) {
      updateSetting('notificationSound', value);
    } else if (selection === 'theme' && (value === 'light' || value === 'dark' || value === 'system')) {
      updateSetting('theme', value);
    }
    setSelection(null);
  };

  const openSoundPicker = () => {
    if (!hasDeviceSoundPicker) {
      setSelection('notificationSound');
      return;
    }
    devicePickerOpen.current = true;
    void chooseDeviceNotificationSound(settings.notificationSound === 'none').then(({ opened, sound }) => {
      devicePickerOpen.current = false;
      if (!opened) {
        setSelection('notificationSound');
      } else if (sound) {
        setDeviceSound(sound);
        updateSetting('notificationSound', sound.kind === 'none' ? 'none' : 'chime');
      }
    });
  };

  const soundValue = formatDeviceNotificationSound(deviceSound, settings.notificationSound);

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
          <SettingsRow title="Focus duration" showSeparator stackTrailingOnCompact trailing={
            <StepperControl value={settings.focusMinutes} valueLabel={`${settings.focusMinutes} min`} min={5} max={120} step={5} accessibilityLabel="focus duration" onChange={(value) => updateSetting('focusMinutes', value)} />
          } />
          <SettingsRow title="Short break" showSeparator stackTrailingOnCompact trailing={
            <StepperControl value={settings.shortBreakMinutes} valueLabel={`${settings.shortBreakMinutes} min`} min={1} max={30} step={1} accessibilityLabel="short break" onChange={(value) => updateSetting('shortBreakMinutes', value)} />
          } />
          <SettingsRow title="Long break" showSeparator stackTrailingOnCompact trailing={
            <StepperControl value={settings.longBreakMinutes} valueLabel={`${settings.longBreakMinutes} min`} min={5} max={60} step={5} accessibilityLabel="long break" onChange={(value) => updateSetting('longBreakMinutes', value)} />
          } />
          <SettingsRow title="Rounds before long break" showSeparator stackTrailingOnCompact trailing={
            <StepperControl value={settings.roundsBeforeLongBreak} min={1} max={10} step={1} accessibilityLabel="rounds before long break" onChange={(value) => updateSetting('roundsBeforeLongBreak', value)} />
          } />
          <SettingsRow
            title="Reset round count"
            value="Reset"
            accessibilityLabel={`Reset round count from ${timerState.currentRound} to 1`}
            onPress={() => setShowResetConfirmation(true)}
          />
        </SettingsSection>

        <SettingsSection title="Behavior">
          <SettingsRow title="Auto-start breaks" showSeparator trailing={
            <Switch accessibilityLabel="Auto-start breaks" value={settings.autoStartBreaks} onValueChange={(value) => updateSetting('autoStartBreaks', value)} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
          <SettingsRow title="Auto-start Pomodoros" showSeparator trailing={
            <Switch accessibilityLabel="Auto-start Pomodoros" value={settings.autoStartPomodoros} onValueChange={(value) => updateSetting('autoStartPomodoros', value)} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
          <SettingsRow title="Keep phone awake" trailing={
            <Switch accessibilityLabel="Keep phone awake" value={settings.keepAwake} onValueChange={(value) => updateSetting('keepAwake', value)} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
        </SettingsSection>

        <SettingsSection title="Notifications">
          {notificationPermissionDenied ? (
            <SettingsRow
              title="Enable notifications"
              subtitle="Notifications are off for this app"
              value="Allow"
              accessibilityLabel="Enable notifications. Notifications are off for this app. Allow in system settings"
              onPress={() => { void openNotificationPermissionSettings().catch(() => {}); }}
              showChevron
              showSeparator
            />
          ) : null}
          <SettingsRow title="Notification sound" subtitle={soundValue} accessibilityLabel={`Notification sound, ${soundValue}. Choose notification sound`} onPress={openSoundPicker} showChevron showSeparator />
          <SettingsRow title="Alarm" showSeparator trailing={
            <Switch accessibilityLabel="Alarm when a session finishes in the foreground" value={settings.foregroundAlarm} disabled={settings.silent || settings.notificationSound === 'none'} onValueChange={(value) => updateSetting('foregroundAlarm', value)} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
          <SettingsRow title="Vibration" showSeparator trailing={
            <Switch accessibilityLabel="Vibration" value={settings.vibration} disabled={settings.silent} onValueChange={(value) => updateSetting('vibration', value)} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
          <SettingsRow title="Silent" trailing={
            <Switch accessibilityLabel="Silent" value={settings.silent} onValueChange={(value) => updateSetting('silent', value)} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
        </SettingsSection>

        <SettingsSection title="Goals">
          <SettingsRow title="Daily goal" subtitle="Target number of focus sessions" showSeparator stackTrailingOnCompact trailing={
            <StepperControl value={settings.dailyGoal} min={1} max={20} step={1} accessibilityLabel="daily goal" onChange={(value) => updateSetting('dailyGoal', value)} />
          } />
          <SettingsRow title="Show goal badge" subtitle="Display when you reach your daily goal" trailing={
            <Switch accessibilityLabel="Show goal badge" value={settings.showGoalBadge} onValueChange={(value) => updateSetting('showGoalBadge', value)} trackColor={switchColors} thumbColor={colors.textOnAccent} ios_backgroundColor={colors.controlInactive} />
          } />
        </SettingsSection>

        <SettingsSection title="Appearance">
          <SettingsRow title="Theme" value={settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1)} onPress={() => setSelection('theme')} showChevron />
        </SettingsSection>
      </ScrollView>
      <Modal transparent visible={showResetConfirmation} animationType="fade" onRequestClose={() => setShowResetConfirmation(false)}>
        <View style={styles.modalRoot}>
          <Pressable accessibilityLabel="Cancel round reset" style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]} onPress={() => setShowResetConfirmation(false)} />
          <View accessibilityViewIsModal style={[styles.choiceCard, { backgroundColor: colors.surface }]}>
            <Text accessibilityRole="header" style={[styles.choiceTitle, { color: colors.textPrimary }]}>Reset round count?</Text>
            <Text style={[styles.confirmationMessage, { color: colors.textSecondary }]}>
              Return to round 1? Your timer and completed focus sessions will stay as they are.
            </Text>
            <View style={styles.confirmationActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowResetConfirmation(false)}
                style={({ pressed }) => [styles.confirmationButton, { backgroundColor: colors.surfaceSoft }, pressed && { backgroundColor: colors.surfacePressed }]}
              >
                <Text style={[styles.confirmationButtonText, { color: colors.textPrimary }]}>Cancel</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => { setShowResetConfirmation(false); resetRound(); }}
                style={({ pressed }) => [styles.confirmationButton, { backgroundColor: colors.accentStrong }, pressed && { opacity: 0.8 }]}
              >
                <Text style={[styles.confirmationButtonText, { color: colors.primaryActionText }]}>Reset round</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <Modal transparent visible={selection !== null} animationType="fade" onRequestClose={() => setSelection(null)}>
        <View style={styles.modalRoot}>
          <Pressable accessibilityLabel="Close choices" style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]} onPress={() => setSelection(null)} />
          <View style={[styles.choiceCard, { backgroundColor: colors.surface }]}>
            <Text accessibilityRole="header" style={[styles.choiceTitle, { color: colors.textPrimary }]}>
              {selection === 'notificationSound' ? 'Notification sound' : 'Theme'}
            </Text>
            {choices.map((choice) => (
              <Pressable
                key={choice.value}
                accessibilityRole="button"
                accessibilityState={{ selected: selectedValue === choice.value }}
                onPress={() => chooseValue(choice.value)}
                style={({ pressed }) => [styles.choiceRow, pressed && { backgroundColor: colors.surfacePressed }]}
              >
                <Text style={[styles.choiceText, { color: colors.textPrimary }]}>{choice.label}</Text>
                {selectedValue === choice.value ? <Text style={[styles.choiceMark, { color: colors.accent }]}>✓</Text> : null}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>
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
  modalRoot: { flex: 1, justifyContent: 'center', paddingHorizontal: metrics.screenPadding },
  modalBackdrop: StyleSheet.absoluteFill,
  choiceCard: { width: '100%', maxWidth: metrics.contentMaxWidth - spacing.display, alignSelf: 'center', borderRadius: radii.md, padding: spacing.base },
  choiceTitle: { ...typography.bodyMedium, marginBottom: spacing.sm },
  confirmationMessage: typography.body,
  confirmationActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  confirmationButton: { flex: 1, minHeight: metrics.controlMinHeight, alignItems: 'center', justifyContent: 'center', borderRadius: radii.sm, paddingHorizontal: spacing.sm },
  confirmationButtonText: typography.bodyMedium,
  choiceRow: { minHeight: metrics.controlMinHeight, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.sm, borderRadius: radii.sm },
  choiceText: typography.body,
  choiceMark: typography.bodyMedium,
});
