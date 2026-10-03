import Svg, { Path } from 'react-native-svg';

import { useAppTheme } from '@/theme/useAppTheme';

type BotanicalLeafProps = { size: number };

export function BotanicalLeaf({ size }: BotanicalLeafProps) {
  const { colors } = useAppTheme();

  return (
    <Svg width={size} height={size} viewBox="0 0 32 32">
      <Path
        d="M26.5 3.5C15.5 4.5 7 9.6 7 18.4c0 4.8 3.5 7.9 7.8 7.9 8.5 0 12-9.3 11.7-22.8Z"
        fill={colors.accentMuted}
      />
      <Path d="M5.5 29C9.5 19 16 12.2 24 7" fill="none" stroke={colors.accentStrong} strokeWidth={1.7} strokeLinecap="round" />
    </Svg>
  );
}
