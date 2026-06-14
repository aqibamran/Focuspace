// src/theme/tokens.ts — single source of truth for colors, spacing, type, radii.
// Mirrors the Cadence design system (warm paper, sage + honey + slate-blue).

export const palette = {
  primary: '#5F7D67',
  accent: '#C9913F',
  rest: '#6E87A8',
  danger: '#B45E5E',
  // Dark-mode lifted variants (mixed toward white, same hues)
  primaryDark: 'rgb(130,154,136)',
  accentDark: 'rgb(211,165,98)',
  restDark: 'rgb(139,159,185)',
} as const;

export interface ThemeColors {
  bg: string;
  surface: string;
  surface2: string;
  ink: string;
  inkSoft: string;
  inkFaint: string;
  line: string;
  ringTrack: string;
  primary: string;
  accent: string;
  rest: string;
  danger: string;
  onPrimary: string;
  /** ~13% primary over bg — used for selected pills, coins, tints */
  primaryTint: string;
  accentTint: string;
  restTint: string;
  shadow: string;
}

export const lightColors: ThemeColors = {
  bg: '#F6F3EC',
  surface: '#FFFFFF',
  surface2: '#FBF9F4',
  ink: '#26251F',
  inkSoft: '#6E6A5E',
  inkFaint: '#A09B8C',
  line: '#E7E2D6',
  ringTrack: '#E9E4D8',
  primary: palette.primary,
  accent: palette.accent,
  rest: palette.rest,
  danger: palette.danger,
  onPrimary: '#FFFFFF',
  primaryTint: '#E2E7DB',
  accentTint: '#F2E6D1',
  restTint: '#E2E7EC',
  shadow: 'rgba(60,54,38,0.10)',
};

export const darkColors: ThemeColors = {
  bg: '#17191B',
  surface: '#212427',
  surface2: '#1C1F21',
  ink: '#ECEAE2',
  inkSoft: '#A8A498',
  inkFaint: '#6E6A60',
  line: '#2D3034',
  ringTrack: '#2C2F33',
  primary: palette.primaryDark,
  accent: palette.accentDark,
  rest: palette.restDark,
  danger: '#C97F7F',
  onPrimary: '#171A18',
  primaryTint: '#26302A',
  accentTint: '#332B1D',
  restTint: '#232A33',
  shadow: 'rgba(0,0,0,0.4)',
};

export const TASK_COLORS = ['#8A9B8E', '#C9A36A', '#8DA3BC', '#B08FA8', '#9AA86E', '#C98A7A'] as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 32,
} as const;

export const radii = {
  sm: 9,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const type = {
  display: 'BricolageGrotesque_600SemiBold',
  displayBold: 'BricolageGrotesque_700Bold',
  body: 'InstrumentSans_400Regular',
  bodyMedium: 'InstrumentSans_500Medium',
  bodySemiBold: 'InstrumentSans_600SemiBold',
  bodyBold: 'InstrumentSans_700Bold',
  mono: 'SplineSansMono_500Medium',
} as const;

export interface Theme {
  dark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  type: typeof type;
}

export const lightTheme: Theme = { dark: false, colors: lightColors, spacing, radii, type };
export const darkTheme: Theme = { dark: true, colors: darkColors, spacing, radii, type };
