import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import { BotanicalLeaf } from "@/components/BotanicalLeaf";
import { borders, metrics, spacing, typography } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";

type TimerRingProps = {
  diameter: number;
  phaseLabel: string;
  completedFocusSessionsToday?: number;
  time: string;
  progress: number;
  showStartMarker: boolean;
  timeAccessibilityLabel: string;
};

export function TimerRing({
  diameter,
  phaseLabel,
  completedFocusSessionsToday,
  time,
  progress,
  showStartMarker,
  timeAccessibilityLabel,
}: TimerRingProps) {
  const { colors } = useAppTheme();
  const stroke = metrics.timerRingStroke;
  const markerRadius = metrics.timerRingMarkerDiameter / 2;
  const radius = diameter / 2 - markerRadius - borders.hairline;
  const circumference = 2 * Math.PI * radius;
  const remainingRatio = Math.max(0, Math.min(1, progress));

  return (
    <View style={[styles.container, { width: diameter, height: diameter }]}>
      <Svg width={diameter} height={diameter} style={styles.ring}>
        <Circle
          cx={diameter / 2}
          cy={diameter / 2}
          r={radius}
          stroke={colors.ringTrack}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={diameter / 2}
          cy={diameter / 2}
          r={radius}
          stroke={colors.accent}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={circumference * (1 - remainingRatio)}
          transform={`rotate(-90 ${diameter / 2} ${diameter / 2})`}
          fill="none"
        />
        {showStartMarker ? (
          <G>
            <Circle
              cx={diameter / 2}
              cy={diameter / 2 - radius}
              r={markerRadius}
              fill={colors.textPrimary}
            />
            <Circle
              cx={diameter / 2}
              cy={diameter / 2 - radius}
              r={markerRadius - metrics.timerRingMarkerBorderWidth}
              fill={colors.accent}
            />
          </G>
        ) : null}
      </Svg>
      <View style={styles.contents}>
        <View
          style={[
            styles.phaseGroup,
            { maxWidth: diameter - metrics.timerRingStroke * 2 },
          ]}
        >
          <Text style={[styles.phase, { color: colors.textSecondary }]}>
            {phaseLabel}
          </Text>
          {completedFocusSessionsToday !== undefined ? (
            <Text
              accessibilityLabel={`${completedFocusSessionsToday} focus sessions completed today`}
              style={[styles.sessionCount, { color: colors.accentStrong }]}
            >
              {completedFocusSessionsToday} TODAY
            </Text>
          ) : null}
        </View>
        <Text
          accessibilityLabel={timeAccessibilityLabel}
          style={[
            styles.time,
            {
              color: colors.textPrimary,
              fontSize: diameter < 265 ? 55 : typography.displayTimer.fontSize,
            },
          ]}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {time}
        </Text>
        <View
          style={styles.leaf}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <BotanicalLeaf size={27} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: "center", justifyContent: "center" },
  ring: { position: "absolute" },
  contents: { alignItems: "center", justifyContent: "center" },
  phaseGroup: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  phase: {
    ...typography.sectionLabel,
    letterSpacing: 2.4,
    textAlign: "center",
  },
  sessionCount: {
    ...typography.micro,
    fontWeight: "500",
    letterSpacing: 1.4,
    textAlign: "center",
  },
  time: {
    ...typography.displayTimer,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
    marginTop: 20,
  },
  leaf: { marginTop: 30 },
});
