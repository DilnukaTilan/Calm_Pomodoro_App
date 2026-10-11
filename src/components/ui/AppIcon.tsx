import { SymbolView } from 'expo-symbols';

import { useAppTheme } from '@/theme/useAppTheme';

type IconName = 'plus' | 'minus' | 'play' | 'pause' | 'chevron' | 'stats' | 'settings' | 'reset';

const names = {
  plus: { ios: 'plus', android: 'add', web: 'add' },
  minus: { ios: 'minus', android: 'remove', web: 'remove' },
  play: { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' },
  pause: { ios: 'pause.fill', android: 'pause', web: 'pause' },
  chevron: { ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' },
  stats: { ios: 'chart.bar', android: 'bar_chart', web: 'bar_chart' },
  settings: { ios: 'gearshape', android: 'settings', web: 'settings' },
  reset: { ios: 'arrow.counterclockwise', android: 'refresh', web: 'refresh' },
} as const;

type AppIconProps = {
  name: IconName;
  size?: number;
  color?: string;
};

export function AppIcon({ name, size = 24, color }: AppIconProps) {
  const { colors } = useAppTheme();

  return (
    <SymbolView
      name={names[name]}
      size={size}
      tintColor={color ?? colors.textPrimary}
      accessible={false}
      importantForAccessibility="no"
    />
  );
}
