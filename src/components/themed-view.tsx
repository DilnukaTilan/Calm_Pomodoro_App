import { View, type ViewProps } from 'react-native';

import type { ThemeColor } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export type ThemedViewProps = ViewProps & {
  type?: ThemeColor;
};

export function ThemedView({ style, type, ...otherProps }: ThemedViewProps) {
  const { colors } = useAppTheme();

  return <View style={[{ backgroundColor: colors[type ?? 'canvas'] }, style]} {...otherProps} />;
}
