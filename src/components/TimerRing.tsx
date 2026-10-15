import { StyleSheet, Text, View } from "react-native";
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
  time,
  progress,
  showStartMarker,
  timeAccessibilityLabel,
  selectionDisabled,
  onPhaseSwipe,
}: TimerRingProps) {
  const { colors } = useAppTheme();
  const compact = diameter < metrics.timerRingCompactBreakpoint;
  const stroke = metrics.timerRingStroke;
  const markerRadius = metrics.timerRingMarkerDiameter / 2;
  const radius = diameter / 2 - markerRadius - borders.hairline;
  const circumference = 2 * Math.PI * radius;
  const remainingRatio = Math.max(0, Math.min(1, progress));

  return (
    <TimerPhaseSwipeArea
      diameter={diameter}
      phaseLabel={phaseLabel}
      accessibilityLabel={timeAccessibilityLabel}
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
      <View style={[styles.contents, compact && styles.compactContents]}>
        <View style={[styles.phaseGroup, { maxWidth: diameter - metrics.timerRingStroke * 2 }]}>
          <Text style={[styles.phase, { color: colors.textSecondary }]}>
            {phaseLabel}
          </Text>
        </View>
        <Text
          accessibilityLabel={timeAccessibilityLabel}
          style={[
            styles.time,
            compact && styles.compactTime,
            { color: colors.textPrimary },
          ]}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {time}
        </Text>
        <View
          style={styles.decorationGroup}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <BotanicalLeaf size={metrics.timerLeafSize} />
          <TimerSwipeIndicator phase={phase} />
        </View>
      </View>
    </TimerPhaseSwipeArea>
  );
}

const styles = StyleSheet.create({
  ring: { position: "absolute" },
  contents: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    paddingHorizontal: metrics.timerRingStroke * 2,
    gap: metrics.timerContentGap,
  },
  compactContents: { gap: spacing.base },
  phaseGroup: {
    flex: 1,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  phase: {
    ...typography.timerPhase,
    textAlign: "center",
  },
  time: {
    ...typography.displayTimer,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
    width: "100%",
  },
  compactTime: { fontSize: metrics.timerRingCompactFontSize },
  decorationGroup: {
    flex: 1,
    alignItems: "center",
  },
});
