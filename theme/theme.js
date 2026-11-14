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

  primary: colors.cobalt,
  primaryDark: colors.cobaltDark,
  primarySoft: colors.cobaltSoft,

  accent: colors.lime,
  accentDark: colors.limeDark,
  accentText: colors.limeText,

  border: colors.light.border,
  borderSubtle: colors.light.borderSubtle,
  line: colors.light.line,
  divider: colors.light.divider,

  danger: colors.category.warranty,
  warning: colors.category.bill,
  success: colors.category.subscription,

  // Plain solid navigation (no glassmorphism)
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

  primary: colors.cobalt,
  primaryDark: colors.cobaltDark,
  primarySoft: colors.cobaltSoft,

  accent: colors.lime,
  accentDark: colors.limeDark,
  accentText: colors.limeText,

  border: colors.dark.border,
  borderSubtle: colors.dark.borderSubtle,
  line: colors.dark.line,
  divider: colors.dark.divider,

  danger: colors.category.warranty,
  warning: colors.category.bill,
  success: colors.category.subscription,

  // Plain solid navigation (no glassmorphism)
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
