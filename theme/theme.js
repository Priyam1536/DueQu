import { colors, spacing, radius, typography } from './tokens.js';

export const lightTheme = {
  mode: 'light',
  isDark: false,

  background: colors.light.bg,
  surface: colors.light.surface,
  surfaceSoft: colors.light.surfaceSoft,
  surfaceCard: colors.light.surfaceCard,

  text: colors.light.text,
  textSecondary: colors.light.textSecondary,
  textMuted: colors.light.textMuted,

  primary: colors.coral,
  primaryDark: colors.coralDark,
  primarySoft: colors.coralSoft,

  accent: colors.coral,
  accentDark: colors.coralDark,
  accentText: '#121214',

  border: colors.light.border,
  borderSubtle: colors.light.borderSubtle,
  line: colors.light.line,
  divider: colors.light.divider,

  danger: '#FF6B2C',
  warning: '#F59E0B',
  success: '#34C77B',
  indigo: '#7C6BF2',

  navBackground: colors.light.navBg,
  navBorder: colors.light.navBorder,
  shadow: colors.light.shadow,

  dualTone: colors.dualTone.light,
  dualToneLocations: colors.dualTone.lightLocations,

  heroCard: colors.heroCard,
  category: colors.category,
  spacing,
  radius,
  typography,
};

export const darkTheme = {
  mode: 'dark',
  isDark: true,

  background: colors.dark.bg,
  surface: colors.dark.surface,
  surfaceSoft: colors.dark.surfaceSoft,
  surfaceCard: colors.dark.surfaceCard,

  text: colors.dark.text,
  textSecondary: colors.dark.textSecondary,
  textMuted: colors.dark.textMuted,

  primary: colors.coral,
  primaryDark: colors.coralDark,
  primarySoft: colors.coralSoft,

  accent: colors.coral,
  accentDark: colors.coralDark,
  accentText: '#121214',

  border: colors.dark.border,
  borderSubtle: colors.dark.borderSubtle,
  line: colors.dark.line,
  divider: colors.dark.divider,

  danger: '#FF6B2C',
  warning: '#F59E0B',
  success: '#34C77B',
  indigo: '#7C6BF2',

  navBackground: colors.dark.navBg,
  navBorder: colors.dark.navBorder,
  shadow: colors.dark.shadow,

  dualTone: colors.dualTone.dark,
  dualToneLocations: colors.dualTone.darkLocations,

  heroCard: colors.heroCard,
  category: colors.category,
  spacing,
  radius,
  typography,
};

export default { lightTheme, darkTheme };
