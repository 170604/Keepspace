/**
 * KeepSpace Mobile Design Tokens
 * Replicates the exact KeepSpace web application brand system, colors, typography,
 * border radius, and spacing.
 */

export const colors = {
  // Brand Core
  burgundy: '#780000',
  burgundyHover: '#600000',
  burgundyTint: '#FFF5F0',
  burgundyLight: '#FFF1F2',
  crimson: '#C1121F',
  cream: '#FDF0D5',
  navy: '#003049',
  blue: '#669BBC',
  blueTint: '#F0F9FF',

  // Surfaces & Backgrounds
  background: '#FEF9F6', // Soft Warm Cream (Web canonical: hsl(24 67% 98.4%))
  surface: '#FFFFFF', // Crisp White
  surfaceSubtle: '#FBF8F5',
  card: '#FFFFFF',
  cardMuted: '#F9FAFB',

  // Text / Foregrounds
  foreground: '#1A1D20', // Deep Charcoal / Navy (Web canonical: hsl(215 25% 12%))
  textPrimary: '#111827', // Gray 900
  textSecondary: '#4B5563', // Gray 600
  textMuted: '#6B7280', // Gray 500
  textLight: '#9CA3AF', // Gray 400
  textWhite: '#FFFFFF',

  // Borders & Dividers
  border: '#ECE6E2', // Warm cream-tinted border
  borderSubtle: '#F1F5F9', // Light border
  borderRose: '#FFE4E6', // Rose border (Web: border-rose-200/80)
  divider: '#F3F4F6',

  // Semantic Status Tones
  success: '#10B981',
  successBg: '#ECFDF5',
  successBorder: '#A7F3D0',
  successText: '#047857',

  warning: '#F59E0B',
  warningBg: '#FFFBEB',
  warningBorder: '#FDE68A',
  warningText: '#B45309',

  error: '#EF4444',
  errorBg: '#FEF2F2',
  errorBorder: '#FECACA',
  errorText: '#B91C1C',

  info: '#3B82F6',
  infoBg: '#EFF6FF',
  infoBorder: '#BFDBFE',
  infoText: '#1D4ED8',
} as const;

export const typography = {
  sizes: {
    '2xs': 10,
    xs: 12,
    sm: 13,
    base: 14,
    md: 15,
    lg: 16,
    xl: 18,
    '2xl': 20,
    '3xl': 24,
    '4xl': 28,
    '5xl': 34,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
    black: '900' as const,
  },
  lineHeights: {
    tight: 1.15,
    snug: 1.25,
    normal: 1.4,
    relaxed: 1.55,
  },
};

export const radius = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 20,
  '3xl': 24,
  full: 9999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
};

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  xs: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 5,
  },
  card: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  floating: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 8,
  },
};
