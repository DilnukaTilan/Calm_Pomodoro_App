import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import Svg, { Circle, G } from "react-native-svg";

import { BotanicalLeaf } from "@/components/BotanicalLeaf";
import { TimerPhaseSwipeArea } from "@/components/TimerPhaseSwipeArea";
import { TimerSwipeIndicator } from "@/components/TimerSwipeIndicator";
import type { PhaseSwipeDirection } from "@/features/timer/timer.phaseSelection";
import type { TimerPhase } from "@/features/timer/timer.types";
import { borders, metrics, spacing, typography } from "@/theme/tokens";
import { useAppTheme } from "@/theme/useAppTheme";

type TimerRingProps = {
  diameter: number;
  phase: TimerPhase;
  phaseLabel: string;
  completedFocusSessionsToday?: number;
  time: string;
  progress: number;
  showStartMarker: boolean;
  timeAccessibilityLabel: string;
  selectionDisabled: boolean;
  onPhaseSwipe: (direction: PhaseSwipeDirection) => void;
};

export function TimerRing({
  diameter,
  phase,
  phaseLabel,
  completedFocusSessionsToday,
  time,
  progress,
  showStartMarker,
  timeAccessibilityLabel,
  selectionDisabled,
  onPhaseSwipe,
}: TimerRingProps) {
  const { colors } = useAppTheme();
  const { fontScale } = useWindowDimensions();
  const compact = diameter < metrics.timerRingCompactBreakpoint;
  // Scaled labels can exceed the circle even when the digits fit its width.
  const largeText = fontScale > 1;
  const stroke = metrics.timerRingStroke;
  const markerRadius = metrics.timerRingMarkerDiameter / 2;
  const radius = diameter / 2 - markerRadius - borders.hairline;
  const circumference = 2 * Math.PI * radius;
  const remainingRatio = Math.max(0, Math.min(1, progress));
  const contentWidth = diameter - (markerRadius + stroke / 2 + spacing.sm) * 2;
  const phaseGroup = (
    <View style={[styles.phaseGroup, largeText && styles.phaseOutside]}>
      <Text
        style={[
          styles.phase,
          compact && styles.compactPhase,
          { color: colors.textSecondary },
        ]}
      >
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
  );

  return (
    <View style={[styles.container, { width: diameter }]}>
      {largeText ? phaseGroup : null}
      <TimerPhaseSwipeArea
        diameter={diameter}
        phaseLabel={phaseLabel}
        accessibilityLabel={`${timeAccessibilityLabel}${completedFocusSessionsToday !== undefined
          ? `, ${completedFocusSessionsToday} focus sessions completed today` : ''}`}
        disabled={selectionDisabled}
        onSwipe={onPhaseSwipe}
      >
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
        <View style={[
          styles.contents,
          { width: contentWidth },
          largeText && { height: contentWidth },
        ]}>
          {!largeText ? phaseGroup : null}
          <Text
            accessibilityLabel={timeAccessibilityLabel}
            style={[
              styles.time,
              compact && styles.compactTime,
              largeText && styles.timeOnly,
              { color: colors.textPrimary },
            ]}
            adjustsFontSizeToFit
            numberOfLines={1}
          >
            {time}
          </Text>
          {!largeText ? (
            <View
              style={[styles.leaf, compact && styles.compactLeaf]}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <BotanicalLeaf size={metrics.timerLeafSize} />
            </View>
          ) : null}
          <TimerSwipeIndicator phase={phase} />
        </View>
      </TimerPhaseSwipeArea>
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
    ...typography.timerPhase,
    textAlign: "center",
  },
  compactPhase: typography.sectionLabel,
  phaseOutside: { alignSelf: 'stretch', marginBottom: spacing.base },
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
    width: '100%',
    marginTop: spacing.lg,
  },
  compactTime: { ...typography.compactDisplayTimer, marginTop: spacing.sm },
  timeOnly: { marginTop: spacing.none, flexShrink: 1 },
  leaf: { marginTop: spacing.xxl },
  compactLeaf: { marginTop: spacing.sm },
});
