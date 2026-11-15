/**
 * LifeOS Authentication Design System Tokens
 * Source: Official Figma Login & Sign Up Export (390 x 844 frame)
 * Brand: Deep Slate Teal / Petrol dual-tone accents, clean light surface,
 * pastel pink & deep slate teal bottom corner glows, dark midnight navy buttons.
 */

export const authTokens = {
  colors: {
    // Canvas Base & Atmosphere
    canvasBase: "#F4F8FB",
    canvasLight: "#EEF5FA",
    canvasWhite: "#FFFFFF",

    // Brand Upper Atmosphere (Deep Slate Teal / Petrol Wash)
    upperAtmosphere: [
      "rgba(20, 36, 40, 0.14)",
      "rgba(24, 59, 67, 0.10)",
      "rgba(35, 77, 87, 0.05)",
      "transparent",
    ],
    upperAtmosphereLocations: [0, 0.35, 0.75, 1],

    // Base Canvas Gradient (Soft lilac-pink bottom base from Figma reference)
    baseGradient: ["#EEF5FA", "#FFFFFF", "#FFFBFF", "#F2D9F8"],
    baseGradientLocations: [0, 0.46, 0.7, 1],

    // Bottom Atmosphere: Pure soft pastel pink wash spanning left-to-right (deep slate teal reserved for upper brand atmosphere)
    bottomPinkGlow: "rgba(245, 154, 239, 0.42)",
    bottomTealGlow: "rgba(245, 154, 239, 0.38)", // Updated to pink across bottom per user instruction
    bottomBlueGlow: "rgba(245, 154, 239, 0.38)", // Alias for compatibility

    // Mascot Halo (Deep Slate Teal / Petrol aura instead of cyan/blue)
    mascotGlow: "rgba(24, 59, 67, 0.18)",

    // Typography
    textHeading: "#090C13",
    textSubtitle: "#6C6D76",
    textPlaceholder: "#92939A",
    textInput: "#1A1A20",
    textMuted: "#74747C",
    textSwitch: "#686874",
    switchCopyText: "#686874",
    textLink: "#16151D",
    switchLinkText: "#16151D",
    textForgot: "#373941",

    // Input States
    inputBgUnfocused: "rgba(246, 248, 250, 0.95)",
    inputBorderUnfocused: "rgba(226, 232, 240, 0.8)",
    inputInnerBg: "rgba(255, 255, 255, 0.98)",
    inputFocusRing: [
      "#63C8F2",
      "#8498ED",
      "#EBA7E4",
      "rgba(255, 255, 255, 0.8)",
    ],
    inputFocusRingLocations: [0.02, 0.39, 0.72, 0.97],
    validCheckCircle: "#64AAF0",

    // Primary CTA Button
    primaryButtonBg: "#071225",
    primaryButtonText: "#FFFFFF",

    // Social Authentication Buttons
    socialButtonBg: "rgba(252, 254, 255, 0.95)",
    socialButtonBorder: "rgba(226, 232, 240, 0.8)",
    socialButtonText: "#1D2026",

    // Circular Header Navigation Buttons
    circleNavBg: "#FFFFFF",
    circleNavBorder: "#E2E8F0",
    circleNavIcon: "#0B1425",

    // Divider Line
    dividerLine: "rgba(130, 129, 140, 0.25)",
    dividerColor: "rgba(130, 129, 140, 0.25)",
    dividerText: "#74747C",

    // Password Strength Segments (Pink, Purple, Blue, Teal/Green)
    strengthSegments: ["#E492E3", "#876FD4", "#58A6E9", "#34D399"],
    strengthInactive: "#E3E5E8",
    strengthLabel: "#5192D8",

    // Terms Checkbox
    checkboxBorder: "rgba(10, 20, 36, 0.18)",
    checkboxActiveBg: "#071225",
    checkboxCheckmark: "#FFFFFF",
  },

  dimensions: {
    inputHeight: 57,
    inputRadius: 30,
    inputInnerRadius: 28,

    primaryButtonHeight: 57,
    primaryButtonRadius: 31,

    socialButtonHeight: 55,
    socialButtonRadius: 29,

    circleNavSize: 46,
    circleNavRadius: 23,

    termsCheckboxSize: 23,
    termsCheckboxRadius: 7,

    strengthBarHeight: 5,
    strengthBarRadius: 5,

    mascotWrapHeight: 140,
    mascotWidth: 125,
    mascotHeight: 130,
  },

  fonts: {
    regular: "Outfit_400Regular",
    medium: "Outfit_500Medium",
    semiBold: "Outfit_600SemiBold",
    bold: "Outfit_700Bold",
  },

  typography: {
    headingSize: 28,
    headingWeight: "500",
    headingLetterSpacing: -0.7,

    subtitleSize: 14.5,
    subtitleLineHeight: 20,
    subtitleLetterSpacing: 0.05,

    topBarTitleSize: 17,
    topBarTitleWeight: "500",

    inputTextSize: 15.5,
    primaryBtnTextSize: 15.5,
    primaryButtonTextSize: 15.5,
    socialBtnTextSize: 15,
    socialButtonTextSize: 15,
    dividerTextSize: 12.5,
    forgotTextSize: 13.5,
    switchTextSize: 13.5,
    switchCopySize: 13.5,
    strengthTextSize: 12,
    termsTextSize: 12,
  },

  shadows: {
    circleNav: {
      shadowColor: "#576C89",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.08,
      shadowRadius: 10,
      elevation: 2,
    },
    primaryBtn: {
      shadowColor: "#0A172C",
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: 0.16,
      shadowRadius: 18,
      elevation: 4,
    },
    socialBtn: {
      shadowColor: "#54667D",
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.06,
      shadowRadius: 14,
      elevation: 2,
    },
    inputFocused: {
      shadowColor: "#7B91BF",
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.12,
      shadowRadius: 16,
      elevation: 3,
    },
    inputUnfocused: {
      shadowColor: "#52698B",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 6,
      elevation: 1,
    },
  },
};

export default authTokens;
