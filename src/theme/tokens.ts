import { Platform, type ViewStyle } from 'react-native';

// Semantic colors from design/DESIGN.md. Screen and component styles should use
// these names rather than choosing colors from the palette directly.
export const lightColors = {
  canvas: '#F7F5F0',
  canvasElevated: '#FAF9F6',
  surface: '#FFFEFC',
  surfaceSoft: '#F6F5F1',
  surfacePressed: '#F0EFEA',
  textPrimary: '#19212D',
  textSecondary: '#737984',
  textTertiary: '#969AA1',
  textOnAccent: '#FFFFFF',
  primaryActionText: '#FFFFFF',
  contributionText: '#141815',
  accent: '#5F9270',
  accentStrong: '#4F7E5E',
  accentSoft: '#DDE9DF',
  accentMuted: '#86A98E',
  ringTrack: '#DDDEDB',
  divider: '#E8E7E3',
  controlInactive: '#D9DBD9',
  controlFill: '#F4F3EF',
  shadow: 'rgba(35, 40, 35, 0.10)',
  overlay: 'rgba(20, 24, 28, 0.28)',
  success: '#5F9270',
  warning: '#B38A4A',
  error: '#B85E5E',
} as const;

export type ThemeColor = keyof typeof lightColors;
export type ThemeColors = Readonly<Record<ThemeColor, string>>;

export const darkColors = {
  canvas: '#141815',
  canvasElevated: '#191E1A',
  surface: '#202521',
  surfaceSoft: '#262C27',
  surfacePressed: '#2D342E',
  textPrimary: '#F4F4EF',
  textSecondary: '#B8BDB8',
  textTertiary: '#8F9690',
  textOnAccent: '#FFFFFF',
  primaryActionText: '#141815',
  contributionText: '#141815',
  accent: '#78A986',
  accentStrong: '#8AB796',
  accentSoft: '#2B4031',
  accentMuted: '#668D70',
  ringTrack: '#343A35',
  divider: '#343A35',
  controlInactive: '#4A504B',
  controlFill: '#2B302C',
  shadow: 'rgba(0, 0, 0, 0.28)',
  overlay: 'rgba(0, 0, 0, 0.50)',
  success: '#78A986',
  warning: '#C99B59',
  error: '#D27777',
} as const satisfies ThemeColors;

export const spacing = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
  display: 64,
} as const;

export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const typography = {
  displayTimer: { fontSize: 64, lineHeight: 70, fontWeight: '400', letterSpacing: -2 },
  timerPhase: { fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 2.4 },
  statisticsDisplay: { fontSize: 44, lineHeight: 52, fontWeight: '500' },
  screenTitle: { fontSize: 30, lineHeight: 36, fontWeight: '700', letterSpacing: -0.5 },
  appTitle: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.4 },
  compactAppTitle: { fontSize: 25, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4 },
  appSubtitle: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  compactAppSubtitle: { fontSize: 12, lineHeight: 17, fontWeight: '400' },
  sectionLabel: { fontSize: 12, lineHeight: 16, fontWeight: '600', letterSpacing: 1.4 },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  bodyMedium: { fontSize: 16, lineHeight: 22, fontWeight: '500' },
  compactBodyMedium: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  button: { fontSize: 18, lineHeight: 24, fontWeight: '500' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '400' },
  micro: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
} as const;

export const fontFamilies = {
  body: undefined, // Use the native system font on each platform.
  mono: 'monospace',
} as const;

export const borders = {
  hairline: 1,
  control: 1,
  timerRing: 12,
} as const;

export const metrics = {
  screenPadding: 24,
  compactScreenPadding: 20,
  controlMinHeight: 44,
  settingsRowMinHeight: 52,
  settingsSectionGap: 24,
  cardHorizontalPadding: 16,
  primaryButtonHeight: 68,
  resetButtonSize: 66,
  timerRingStroke: 13,
  timerRingMarkerDiameter: 20,
  timerRingMarkerBorderWidth: 3,
  timerRingMinDiameter: 250,
  timerRingMaxDiameter: 330,
  timerRingCompactBreakpoint: 265,
  timerRingCompactFontSize: 55,
  timerLeafSize: 27,
  timerContentGap: 20,
  timerSwipeIndicatorHeight: 14,
  timerSwipeDotSize: 4,
  timerSwipeActiveDotWidth: 12,
  contentMaxWidth: 430,
  settingsMaxWidth: 520,
  statisticsBarTouchWidth: 44,
  statisticsBarColumnHeight: 156,
  statisticsChartHeight: 104,
  statisticsBarMaxHeight: 96,
  statisticsBarMinHeight: 8,
  statisticsBarMaxWidth: 30,
  statisticsBarMinWidth: 8,
  statisticsContributionDaySize: 36,
  statisticsContributionSwatchSize: 12,
} as const;

function createShadows(colors: ThemeColors): { none: ViewStyle; soft: ViewStyle } {
  return {
    none: {},
    soft: Platform.OS === 'web'
      ? { boxShadow: `0 6px 14px ${colors.shadow}` }
      : {
          shadowColor: colors.shadow,
          shadowOpacity: 1,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
          elevation: 2,
        },
  };
}

function createTheme(mode: 'light' | 'dark', colors: ThemeColors) {
  return {
    mode,
    colors,
    spacing,
    radii,
    typography,
    fontFamilies,
    borders,
    metrics,
    shadows: createShadows(colors),
  };
}

export const lightTheme = createTheme('light', lightColors);
export const darkTheme = createTheme('dark', darkColors);
export type AppTheme = typeof lightTheme;
