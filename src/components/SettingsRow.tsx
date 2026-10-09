import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { AppIcon } from "@/components/ui/AppIcon";
import { borders, metrics, spacing, typography } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";

type SettingsRowProps = {
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
  value?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
  showSeparator?: boolean;
  showChevron?: boolean;
  stackTrailingOnCompact?: boolean;
};

export function SettingsRow({
  title,
  subtitle,
  trailing,
  value,
  onPress,
  accessibilityLabel,
  showSeparator = false,
  showChevron = false,
  stackTrailingOnCompact = false,
}: SettingsRowProps) {
  const { colors } = useAppTheme();
  const { width } = useWindowDimensions();
  const stackTrailing = stackTrailingOnCompact && width <= 350;
  const content = (
    <>
      <View style={styles.copy}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing ? (stackTrailing ? <View style={styles.stackedTrailing}>{trailing}</View> : trailing) :
        (value !== undefined ? (
          <View style={styles.valueGroup}>
            <Text numberOfLines={1} ellipsizeMode="tail" style={[styles.value, { color: colors.textSecondary }]}>
              {value}
            </Text>
            {onPress || showChevron ? (
              <AppIcon name="chevron" size={18} color={colors.textSecondary} />
            ) : null}
          </View>
        ) : showChevron ? <AppIcon name="chevron" size={18} color={colors.textSecondary} /> : null)}
      {showSeparator ? (
        <View style={[styles.separator, { backgroundColor: colors.divider }]} />
      ) : null}
    </>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          accessibilityLabel ?? `${title}${value ? `, ${value}` : ""}`
        }
        onPress={onPress}
        style={({ pressed }) => [
          styles.row,
          stackTrailing && styles.stackedRow,
          pressed && { backgroundColor: colors.surfacePressed },
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={[styles.row, stackTrailing && styles.stackedRow]}>{content}</View>;
}

const styles = StyleSheet.create({
  row: {
    minHeight: metrics.settingsRowMinHeight,
    paddingHorizontal: metrics.cardHorizontalPadding,
    paddingVertical: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  stackedRow: { alignItems: "stretch", flexDirection: "column", gap: spacing.xs },
  stackedTrailing: { alignSelf: "flex-end" },
  copy: { flex: 1, minWidth: 0 },
  title: typography.body,
  subtitle: { ...typography.caption, marginTop: spacing.xs },
  valueGroup: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexShrink: 1, maxWidth: "60%" },
  value: { ...typography.body, flexShrink: 1 },
  separator: {
    position: "absolute",
    left: metrics.cardHorizontalPadding,
    right: metrics.cardHorizontalPadding,
    bottom: 0,
    height: borders.hairline,
  },
});
