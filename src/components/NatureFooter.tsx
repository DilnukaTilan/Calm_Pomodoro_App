import Svg, { Circle, Path } from 'react-native-svg';

import { useAppTheme } from '@/theme/useAppTheme';

type NatureFooterProps = { height: number };

export function NatureFooter({ height }: NatureFooterProps) {
  const { colors } = useAppTheme();

  return (
    <Svg accessible={false} width="100%" height={height} viewBox="0 0 430 140" preserveAspectRatio="xMidYMax slice">
      <Circle cx="294" cy="59" r="27" fill={colors.warning} opacity={0.17} />
      <Path
        d="M135 56q5-5 10 0 5-5 10 0 M167 49q4-4 8 0 4-4 8 0 M198 60q3.5-3.5 7 0 3.5-3.5 7 0"
        fill="none"
        stroke={colors.accentStrong}
        strokeWidth={1.6}
        strokeLinecap="round"
        opacity={0.5}
      />
      <Path d="M0 55C40 45 58 59 89 56c40-3 55 22 95 17 35-5 52-1 81 9 36 13 72-24 106-19 27 3 43 9 59 7v70H0Z" fill={colors.ringTrack} opacity={0.55} />
      <Path d="M0 78c30-4 47 18 78 18 21 0 42-9 61-2 32 13 46 25 82 16 30-7 51-10 76-7 44 6 70-37 133-33v70H0Z" fill={colors.accentSoft} opacity={0.85} />
      <Path d="M0 104c32 6 52 22 80 20 37-4 59-26 94-16 28 8 51 29 83 25 46-6 71-34 111-30 21 3 39 11 62 7v30H0Z" fill={colors.accentMuted} opacity={0.52} />
      <Path
        d="M54 102l-5 10h3l-7 9h3l-8 9h12v10h4v-10h12l-8-9h3l-7-9h3z M82 111l-4 8h2l-5 7h2l-6 7h9v7h4v-7h9l-6-7h2l-5-7h2z M373 99l-5 10h3l-7 9h3l-8 10h12v12h4v-12h12l-8-10h3l-7-9h3z M401 108l-4 8h2l-6 8h3l-7 9h10v7h4v-7h10l-7-9h3l-6-8h2z"
        fill={colors.accentStrong}
        opacity={0.3}
      />
      <Path d="M0 124c34-9 49 5 70 4 42-2 60-14 93-10 28 3 40 20 78 17 36-3 51-11 91-12 36 0 64 8 98 2v15H0Z" fill={colors.accentStrong} opacity={0.32} />
      <Path
        d="M20 108l-5 10h3l-7 9h3l-8 10h12v3h4v-3h12l-8-10h3l-7-9h3z M38 116l-4 8h2l-6 7h2l-6 7h10v2h4v-2h10l-6-7h2l-6-7h2z M418 110l-5 10h3l-7 9h3l-8 9h12v2h4v-2h12l-8-9h3l-7-9h3z"
        fill={colors.accentStrong}
        opacity={0.42}
      />
      <Path
        d="M104 140l-4-8m4 8 2-11m-2 11 6-7 M153 140l-3-7m3 7 3-10m-3 10 6-6 M270 140l-4-8m4 8 2-10m-2 10 6-7 M348 140l-3-8m3 8 3-11m-3 11 6-6"
        fill="none"
        stroke={colors.accentStrong}
        strokeWidth={2}
        strokeLinecap="round"
        opacity={0.45}
      />
    </Svg>
  );
}
