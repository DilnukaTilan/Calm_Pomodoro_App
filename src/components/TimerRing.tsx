import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { BotanicalLeaf } from '@/components/BotanicalLeaf';
import { metrics, typography } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

type TimerRingProps = {
  diameter: number;
  phaseLabel: string;
  time: string;
  progress: number;
  timeAccessibilityLabel: string;
};

export function TimerRing({ diameter, phaseLabel, time, progress, timeAccessibilityLabel }: TimerRingProps) {
  const { colors } = useAppTheme();
  const stroke = metrics.timerRingStroke;
  const radius = (diameter - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const remainingRatio = Math.max(0, Math.min(1, progress));

  return (
    <View style={[styles.container, { width: diameter, height: diameter }]}>
      <Svg width={diameter} height={diameter} style={styles.ring}>
        <Circle cx={diameter / 2} cy={diameter / 2} r={radius} stroke={colors.ringTrack} strokeWidth={stroke} fill="none" />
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
      </Svg>
      <View style={styles.contents}>
        <Text style={[styles.phase, { color: colors.textSecondary }]}>{phaseLabel}</Text>
        <Text
          accessibilityLabel={timeAccessibilityLabel}
          style={[styles.time, { color: colors.textPrimary, fontSize: diameter < 265 ? 55 : typography.displayTimer.fontSize }]}
          adjustsFontSizeToFit
          numberOfLines={1}
        >
          {time}
        </Text>
        <View style={styles.leaf} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <BotanicalLeaf size={27} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute' },
  contents: { alignItems: 'center', justifyContent: 'center' },
  phase: { ...typography.sectionLabel, letterSpacing: 2.4, textAlign: 'center' },
  time: { ...typography.displayTimer, fontVariant: ['tabular-nums'], textAlign: 'center', marginTop: 20 },
  leaf: { marginTop: 30 },
});
