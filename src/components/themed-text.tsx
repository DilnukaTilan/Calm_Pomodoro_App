import { StyleSheet, Text, type TextProps } from 'react-native';

import { fontFamilies, typography, type ThemeColor } from '@/theme/tokens';
import { useAppTheme } from '@/theme/useAppTheme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const { colors } = useAppTheme();

  return (
    <Text
      style={[
        { color: colors[themeColor ?? 'textPrimary'] },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'small' && styles.small,
        type === 'smallBold' && styles.smallBold,
        type === 'subtitle' && styles.subtitle,
        type === 'link' && styles.link,
        type === 'linkPrimary' && { color: colors.accentStrong },
        type === 'code' && styles.code,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  small: typography.caption,
  smallBold: typography.bodyMedium,
  default: typography.body,
  title: typography.screenTitle,
  subtitle: typography.appTitle,
  link: typography.caption,
  code: { ...typography.micro, fontFamily: fontFamilies.mono },
});
