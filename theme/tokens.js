// DueQu v4 Design System Tokens
export const colors = {
  // Brand Accents
  coral: '#FF6B2C',
  coralDark: '#E05519',
  coralSoft: 'rgba(255, 107, 44, 0.15)',

  mint: '#34C77B',
  mintDark: '#249E5F',
  mintSoft: 'rgba(52, 199, 123, 0.14)',

  indigo: '#7C6BF2',
  indigoSoft: 'rgba(124, 107, 242, 0.16)',

  amber: '#F59E0B',
  amberSoft: 'rgba(245, 158, 11, 0.14)',

  // Legacy aliases preserved for compatibility
  cobalt: '#FF6B2C',
  cobaltDark: '#E05519',
  cobaltSoft: 'rgba(255, 107, 44, 0.15)',
  lime: '#FF6B2C',
  limeDark: '#E05519',
  limeText: '#121214',

  black: '#0D0E10',
  cardBlack: '#17181B',
  pureWhite: '#FFFFFF',

  // Dual Tone Background Gradients
  dualTone: {
    light: ['#F9EDE6', '#F7F5F2', '#F5F5F7', '#F5F5F7'],
    lightLocations: [0, 0.25, 0.55, 1],
    dark: ['#26140D', '#16100E', '#0D0E10', '#0D0E10'],
    darkLocations: [0, 0.18, 0.42, 1],
  },

  // Status & Categories
  category: {
    subscription: '#FF6B2C',
    bill: '#34C77B',
    emi: '#F59E0B',
    warranty: '#E96140',
    document: '#94A3B8',
    insurance: '#7C6BF2',
  },

  // Hero Card Surfaces
  heroCard: {
    start: '#17181B',
    end: '#17181B',
    border: 'rgba(255, 255, 255, 0.07)',
    glow: 'rgba(255, 107, 44, 0.24)',
  },

  // Neutral Scales - Light
  light: {
    mode: 'light',
    bg: '#F5F5F7',
    surface: '#FFFFFF',
    surfaceCard: '#FFFFFF',
    surfaceSoft: '#ECEEF2',
    text: '#121316',
    textSecondary: '#525660',
    textMuted: '#7E828C',
    border: 'rgba(18, 19, 22, 0.09)',
    borderSubtle: 'rgba(18, 19, 22, 0.06)',
    line: 'rgba(18, 19, 22, 0.08)',
    divider: 'rgba(18, 19, 22, 0.07)',
    navBg: '#FFFFFF',
    navBorder: 'rgba(18, 19, 22, 0.08)',
    shadow: '#000000',
  },

  // Neutral Scales - Dark (DueQu v4 Reference)
  dark: {
    mode: 'dark',
    bg: '#0D0E10',
    surface: '#17181B',
    surfaceCard: '#17181B',
    surfaceSoft: '#222429',
    text: '#FFFFFF',
    textSecondary: '#A1A5AE',
    textMuted: '#8E929B',
    border: 'rgba(255, 255, 255, 0.08)',
    borderSubtle: 'rgba(255, 255, 255, 0.06)',
    line: 'rgba(255, 255, 255, 0.07)',
    divider: 'rgba(255, 255, 255, 0.07)',
    navBg: '#1C1D21',
    navBorder: 'rgba(255, 255, 255, 0.08)',
    shadow: '#000000',
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

export const typography = {
  brutalistBrand: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  titleHero: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  titleLarge: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
  },
  titleMedium: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  titleSmall: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  bodyLarge: {
    fontSize: 16,
    fontWeight: '600',
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: '500',
  },
  bodySmall: {
    fontSize: 12,
    fontWeight: '400',
  },
  chip: {
    fontSize: 12,
    fontWeight: '600',
  },
  micro: {
    fontSize: 11,
    fontWeight: '500',
  },
};
