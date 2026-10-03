import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { metrics, radii, spacing, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

type SettingsSectionProps = PropsWithChildren<{ title: string }>;

export function SettingsSection({ title, children }: SettingsSectionProps) {
  const { colors } = useAppTheme();

  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={[styles.label, { color: colors.textSecondary }]}>
        {title.toUpperCase()}
      </Text>
      <View style={[styles.card, { backgroundColor: colors.surface }]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: metrics.settingsSectionGap },
  label: { ...typography.sectionLabel, marginBottom: spacing.sm, marginLeft: metrics.cardHorizontalPadding },
  card: { borderRadius: radii.md, overflow: 'hidden' },
});
