// LifeOS Design System Tokens (Brutalist & Maximalist Cadence Reference)
export const colors = {
  // Brand Accents
  cobalt: '#1658F4',
  cobaltDark: '#0B3DB8',
  cobaltSoft: 'rgba(22, 88, 244, 0.12)',

  lime: '#D9F15D',
  limeDark: '#B4CD30',
  limeText: '#121715',

  // Stark Brutalist Neutrals
  black: '#121715',
  cardBlack: '#161C19',
  pureWhite: '#FFFFFF',

  // Dual Tone Background Gradients (matching reference)
  dualTone: {
    light: ['#1C434C', '#2A5A66', '#477B8A', '#A3C2CB', '#F5F6F3', '#F5F6F3'],
    lightLocations: [0, 0.08, 0.18, 0.32, 0.45, 1],
    dark: ['#142327', '#172B30', '#111C1F', '#0D100F', '#0D100F'],
    darkLocations: [0, 0.12, 0.28, 0.45, 1],
  },

  // Status & Categories
  category: {
    subscription: '#10B981', // emerald green
    bill: '#F59E0B',         // amber
    emi: '#315F71',          // ink slate
    warranty: '#E96140',     // coral
    document: '#64748B',     // grey document
    insurance: '#1658F4',    // cobalt blue
  },

  // Dark Hero Card Gradients
  heroCard: {
    start: '#243B43',
    end: '#142025',
    border: '#2E4952',
    glow: 'rgba(31, 52, 59, 0.4)',
  },

  // Neutral Scales - Light (Brutalist & Plain Solid Surfaces)
  light: {
    mode: 'light',
    bg: '#F5F6F3',
    surface: '#FFFFFF',
    surfaceCard: '#FFFFFF',
    surfaceSoft: '#EEF0EC',
    text: '#161A18',
    textSecondary: '#4A524E',
    textMuted: '#6B7570',
    border: '#121715',       // Brutalist strong border
    borderSubtle: '#D6DCD7',
    line: '#D6DCD7',
    divider: '#E4E8E5',
    navBg: '#FFFFFF',         // Plain, 100% opaque solid, NO glassmorphism
    navBorder: '#121715',
    shadow: '#121715',
  },

  // Neutral Scales - Dark (Brutalist & Plain Solid Surfaces)
  dark: {
    mode: 'dark',
    bg: '#0D100F',
    surface: '#161A18',
    surfaceCard: '#161A18',
    surfaceSoft: '#202622',
    text: '#F3F5EF',
    textSecondary: '#A8B0AB',
    textMuted: '#8E9892',
    border: '#2E3531',
    borderSubtle: '#222825',
    line: '#252B28',
    divider: '#1C221F',
    navBg: '#161A18',         // Plain, 100% opaque solid, NO glassmorphism
    navBorder: '#2E3531',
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
  xl: 22,
  xxl: 26,
  full: 9999,
};

export const typography = {
  brutalistBrand: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  titleHero: {
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1,
  },
  titleLarge: {
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -0.8,
  },
  titleMedium: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  titleSmall: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  bodyLarge: {
    fontSize: 16,
    fontWeight: '600',
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: '600',
  },
  bodySmall: {
    fontSize: 12,
    fontWeight: '400',
  },
  chip: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  micro: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
};
