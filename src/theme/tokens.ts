export const PALETTE = {
  primary: '#6D28D9',
  primaryLight: '#7C3AED',
  secondary: '#D8B4FE',
  secondaryTint: '#F5F3FF',
  backgroundLight: '#F8F9FC',
  surfaceLight: '#FFFFFF',
  darkBg: '#121214',
  darkSurface: '#1E1E24',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
  info: '#3B82F6',
} as const;

export type ThemeMode = 'light' | 'dark';
export type FontScaleMode = 'normal' | 'large';

export interface ThemeColors {
  primary: string;
  primaryLight: string;
  secondary: string;
  secondaryTint: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;
  tabBarBg: string;
  inputBg: string;
  white: string;
}

export const LIGHT_COLORS: ThemeColors = {
  primary: PALETTE.primary,
  primaryLight: PALETTE.primaryLight,
  secondary: PALETTE.secondary,
  secondaryTint: PALETTE.secondaryTint,
  background: PALETTE.backgroundLight,
  surface: PALETTE.surfaceLight,
  surfaceElevated: '#FFFFFF',
  text: '#111827',
  textSecondary: '#4B5563',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  success: PALETTE.success,
  successBg: '#ECFDF5',
  warning: PALETTE.warning,
  warningBg: '#FFFBEB',
  danger: PALETTE.danger,
  dangerBg: '#FEF2F2',
  info: PALETTE.info,
  infoBg: '#EFF6FF',
  tabBarBg: PALETTE.surfaceLight,
  inputBg: '#F9FAFB',
  white: '#FFFFFF',
};

export const DARK_COLORS: ThemeColors = {
  primary: PALETTE.primary,
  primaryLight: PALETTE.primaryLight,
  secondary: PALETTE.secondary,
  secondaryTint: '#2E1065',
  background: PALETTE.darkBg,
  surface: PALETTE.darkSurface,
  surfaceElevated: '#27272F',
  text: '#F9FAFB',
  textSecondary: '#D1D5DB',
  textMuted: '#9CA3AF',
  border: '#2E2E38',
  success: PALETTE.success,
  successBg: '#064E3B',
  warning: PALETTE.warning,
  warningBg: '#78350F',
  danger: PALETTE.danger,
  dangerBg: '#7F1D1D',
  info: PALETTE.info,
  infoBg: '#1E3A8A',
  tabBarBg: PALETTE.darkSurface,
  inputBg: '#27272F',
  white: '#FFFFFF',
};

export interface FontSizes {
  display: number;
  title: number;
  subtitle: number;
  body: number;
  caption: number;
  badge: number;
}

export const FONT_SIZES: Record<FontScaleMode, FontSizes> = {
  normal: {
    display: 22,
    title: 18,
    subtitle: 16,
    body: 14,
    caption: 13,
    badge: 11,
  },
  large: {
    display: 26,
    title: 21,
    subtitle: 18,
    body: 16,
    caption: 15,
    badge: 13,
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;
