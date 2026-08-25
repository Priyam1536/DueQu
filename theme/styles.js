import {
  StyleSheet,
  Dimensions,
} from "react-native";


const {
  width,
  height,
} = Dimensions.get("window");


export const styles = StyleSheet.create({

  /* =====================================================
     GENERAL
  ===================================================== */

  safeArea: {
    flex: 1,
  },


  /* =====================================================
     SPLASH
  ===================================================== */

  splashContainer: {
    flex: 1,
    backgroundColor: "#F8F7FF",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },


  splashBlobTop: {
    position: "absolute",
    width: width * 0.72,
    height: width * 0.62,
    top: -width * 0.35,
    left: -width * 0.25,

    backgroundColor: "#B9A0FF",

    borderBottomRightRadius: width * 0.55,
    borderBottomLeftRadius: width * 0.35,
    borderTopRightRadius: width * 0.45,

    opacity: 0.78,
  },


  splashBlobTopInner: {
    position: "absolute",
    width: width * 0.58,
    height: width * 0.42,
    top: -width * 0.2,
    left: -width * 0.18,

    backgroundColor: "#8B65F2",

    borderBottomRightRadius: width * 0.4,

    opacity: 0.14,
  },


  splashBlobBottom: {
    position: "absolute",
    width: width * 0.85,
    height: width * 0.58,

    right: -width * 0.42,
    bottom: -width * 0.24,

    backgroundColor: "#B8A0FF",

    borderTopLeftRadius: width * 0.6,

    opacity: 0.72,
  },


  splashBlobBottomInner: {
    position: "absolute",
    width: width * 0.62,
    height: width * 0.42,

    right: -width * 0.25,
    bottom: -width * 0.1,

    backgroundColor: "#7C55F2",

    borderTopLeftRadius: width * 0.5,

    opacity: 0.12,
  },


  splashCenter: {
    alignItems: "center",
    justifyContent: "center",

    marginTop: -height * 0.02,
  },


  splashBrandGlow: {
    position: "absolute",

    width: width * 0.65,
    height: 70,

    borderRadius: 100,

    backgroundColor: "#8A5CF6",

    opacity: 0.35,

    transform: [
      {
        scaleY: 0.45,
      },
    ],
  },


  splashTitle: {
    fontSize: Math.min(
      width * 0.14,
      58
    ),

    lineHeight: Math.min(
      width * 0.16,
      64
    ),

    fontWeight: "800",

    letterSpacing: -2.5,

    color: "#09090D",

    textShadowColor:
      "rgba(112,71,232,0.12)",

    textShadowOffset: {
      width: 0,
      height: 6,
    },

    textShadowRadius: 12,
  },


  splashTitleAccent: {
    color: "#7047E8",

    textShadowColor:
      "rgba(112,71,232,0.28)",

    textShadowOffset: {
      width: 0,
      height: 4,
    },

    textShadowRadius: 10,
  },


  splashTagline: {
    marginTop: 13,

    fontSize: 24,

    fontWeight: "400",

    fontStyle: "italic",

    color: "#24222C",

    letterSpacing: -0.6,

    textShadowColor:
      "rgba(112,71,232,0.16)",

    textShadowOffset: {
      width: 0,
      height: 4,
    },

    textShadowRadius: 8,
  },


  splashTaglineUnderline: {
    width: width * 0.53,

    height: 4,

    marginTop: 5,

    backgroundColor: "#B795FF",

    borderRadius: 100,

    transform: [
      {
        rotate: "-2deg",
      },
    ],

    opacity: 0.8,
  },


  splashBottomText: {
    position: "absolute",

    bottom: height * 0.12,

    width: width * 0.7,

    textAlign: "center",

    fontSize: 16,

    lineHeight: 25,

    fontWeight: "500",

    color: "#292448",
  },


  loadingRing: {
    position: "absolute",

    bottom: height * 0.075,

    width: 34,
    height: 34,

    borderRadius: 17,

    borderWidth: 3,

    borderColor: "#7047E8",

    borderTopColor:
      "transparent",
  },


  /* =====================================================
     ONBOARDING ROOT
  ===================================================== */

  onboardingRoot: {
    flex: 1,

    backgroundColor: "#F8F7FF",

    overflow: "hidden",
  },


  onboardingBackground: {
    ...StyleSheet.absoluteFillObject,

    zIndex: 0,
  },


  onboardingGradient: {
    flex: 1,
  },


  onboardingBlobTop: {
    position: "absolute",

    width: width * 0.75,
    height: width * 0.55,

    top: -width * 0.27,
    left: -width * 0.22,

    backgroundColor: "#A986FF",

    borderBottomRightRadius:
      width * 0.55,

    borderBottomLeftRadius:
      width * 0.25,

    opacity: 0.62,
  },


  onboardingBlobTopSoft: {
    position: "absolute",

    width: width * 0.5,
    height: width * 0.35,

    top: -width * 0.1,
    left: -width * 0.1,

    backgroundColor: "#C4B3FF",

    borderBottomRightRadius:
      width * 0.4,

    opacity: 0.2,
  },


  onboardingBlobBottom: {
    position: "absolute",

    width: width * 0.68,
    height: width * 0.4,

    right: -width * 0.35,
    bottom: -width * 0.17,

    backgroundColor: "#C0A9FF",

    borderTopLeftRadius:
      width * 0.5,

    opacity: 0.6,
  },


  /* =====================================================
     FIXED TOP
  ===================================================== */

  onboardingTop: {
    position: "absolute",

    top: 0,
    left: 0,
    right: 0,

    zIndex: 20,

    minHeight: height * 0.23,
  },


  onboardingTitle: {
    position: "absolute",

    left: 30,

    top: height * 0.075,

    maxWidth: width * 0.76,
  },


  onboardingTitleBlack: {
    fontSize: Math.min(
      width * 0.092,
      43
    ),

    lineHeight: Math.min(
      width * 0.105,
      48
    ),

    fontWeight: "800",

    letterSpacing: -1.5,

    color: "#09090D",
  },


  onboardingTitlePurple: {
    fontSize: Math.min(
      width * 0.092,
      43
    ),

    lineHeight: Math.min(
      width * 0.105,
      48
    ),

    fontWeight: "800",

    fontStyle: "italic",

    letterSpacing: -1.5,

    color: "#7047E8",
  },


  highlightWordContainer: {
    alignSelf: "flex-start",

    position: "relative",
  },


  shortUnderline: {
    position: "absolute",

    left: 0,

    right: 0,

    bottom: -1,

    height: 3,

    backgroundColor: "#7047E8",

    borderRadius: 100,

    transform: [
      {
        rotate: "-1.2deg",
      },
    ],
  },


  mattersHighlight: {
    alignSelf: "flex-start",

    position: "relative",

    marginTop: 0,
  },


  mattersCircle: {
    position: "absolute",

    left: -16,

    right: -20,

    top: -13,

    bottom: -13,

    borderWidth: 3,

    borderColor: "#7047E8",

    borderRadius: 999,

    transform: [
      {
        rotate: "-5deg",
      },
    ],

    zIndex: -1,
  },


  skipButton: {
    position: "absolute",

    right: 28,

    top: height * 0.075,

    paddingVertical: 8,
    paddingHorizontal: 4,
  },


  skipText: {
    fontSize: 17,

    fontWeight: "700",

    color: "#0B0B10",
  },


  /* =====================================================
     ARTWORK WINDOW
  ===================================================== */

  onboardingArtworkWindow: {
    position: "absolute",

    left: 0,
    right: 0,

    top: height * 0.22,

    bottom: height * 0.19,

    zIndex: 5,

    overflow: "hidden",
  },


  artworkPage: {
    width: width,

    height: "100%",

    position: "relative",

    overflow: "hidden",
  },


  artworkGlowLarge: {
    position: "absolute",

    width: width * 1.35,
    height: width * 1.35,

    borderRadius:
      width * 0.7,

    backgroundColor: "#EDE7FF",

    opacity: 0.9,

    left:
      width * 0.5 -
      width * 0.675,

    top:
      height * 0.16,

    borderWidth: 1,

    borderColor:
      "rgba(112,71,232,0.04)",
  },


  /* =====================================================
     SLIDE 1
  ===================================================== */

  slideOneCards: {
    position: "absolute",

    left: width * 0.065,

    top: height * 0.19,

    width: width * 0.62,

    gap: 18,
  },


  glassCard: {
    backgroundColor:
      "rgba(255,255,255,0.88)",

    borderRadius: 25,

    borderWidth: 1,

    borderColor:
      "rgba(255,255,255,0.95)",

    shadowColor: "#6E55B5",

    shadowOffset: {
      width: 0,
      height: 8,
    },

    shadowOpacity: 0.13,

    shadowRadius: 16,

    elevation: 6,

    flexDirection: "row",

    alignItems: "center",
  },


  amazonCard: {
    width: width * 0.57,

    minHeight: 92,

    paddingHorizontal: 18,

    transform: [
      {
        rotate: "-2deg",
      },
    ],
  },


  netflixCard: {
    width: width * 0.57,

    minHeight: 92,

    paddingHorizontal: 18,

    transform: [
      {
        rotate: "-1deg",
      },
    ],
  },


  electricityCard: {
    width: width * 0.62,

    minHeight: 92,

    paddingHorizontal: 18,

    alignSelf: "flex-end",

    transform: [
      {
        rotate: "1.5deg",
      },
    ],
  },


  brandIcon: {
    width: 58,
    height: 58,

    borderRadius: 17,

    alignItems: "center",
    justifyContent: "center",

    marginRight: 15,
  },


  amazonIcon: {
    backgroundColor: "#FFB800",
  },


  netflixIcon: {
    backgroundColor: "#08080A",
  },


  electricityIcon: {
    backgroundColor: "#FF5648",
  },


  amazonLetter: {
    fontSize: 34,

    fontWeight: "800",

    color: "#080808",
  },


  netflixLetter: {
    fontSize: 31,

    fontWeight: "800",

    color: "#E50914",
  },


  cardTitle: {
    fontSize: 17,

    fontWeight: "800",

    color: "#141319",

    marginBottom: 2,
  },


  cardSubtitle: {
    fontSize: 15,

    fontWeight: "600",

    color: "#73717D",

    marginBottom: 2,
  },


  cardMeta: {
    fontSize: 14,

    fontWeight: "500",

    color: "#85828E",
  },


  airpodsImage: {
    position: "absolute",

    width: width * 0.28,

    height: width * 0.3,

    right: width * 0.04,

    top: height * 0.36,

    transform: [
      {
        rotate: "-7deg",
      },
    ],
  },


  categoryPills: {
    position: "absolute",

    left: width * 0.08,

    right: width * 0.08,

    bottom: 4,

    flexDirection: "row",

    flexWrap: "wrap",

    justifyContent: "center",

    gap: 9,
  },


  categoryPill: {
    flexDirection: "row",

    alignItems: "center",

    paddingHorizontal: 15,

    paddingVertical: 9,

    borderRadius: 999,

    backgroundColor:
      "rgba(255,255,255,0.72)",

    borderWidth: 1,

    borderColor:
      "rgba(255,255,255,0.95)",

    shadowColor: "#7562A8",

    shadowOffset: {
      width: 0,
      height: 4,
    },

    shadowOpacity: 0.08,

    shadowRadius: 8,

    elevation: 2,
  },


  pillDot: {
    width: 6,
    height: 6,

    borderRadius: 3,

    backgroundColor: "#7047E8",

    marginRight: 6,
  },


  categoryText: {
    fontSize: 14,

    fontWeight: "600",

    color: "#565361",
  },


  /* =====================================================
     SLIDE 2
  ===================================================== */

  phoneImage: {
    position: "absolute",

    width: width * 0.7,

    height: height * 0.47,

    alignSelf: "center",

    top: height * 0.07,
  },


  notificationCard: {
    position: "absolute",

    left: width * 0.045,

    right: width * 0.045,

    top: height * 0.27,

    minHeight: 105,

    paddingHorizontal: 16,

    paddingVertical: 14,

    zIndex: 4,
  },


  notificationContent: {
    flex: 1,
  },


  notificationTitle: {
    fontSize: 16,

    fontWeight: "800",

    color: "#111116",

    marginBottom: 4,
  },


  notificationText: {
    fontSize: 16,

    lineHeight: 21,

    fontWeight: "700",

    color: "#17171C",
  },


  notificationNow: {
    alignSelf: "flex-start",

    fontSize: 13,

    color: "#77747E",
  },


  featureRow: {
    position: "absolute",

    left: width * 0.07,

    right: width * 0.07,

    bottom: 5,

    flexDirection: "row",

    justifyContent: "space-between",
  },


  featureItem: {
    alignItems: "center",

    width: width * 0.27,
  },


  featureCircle: {
    width: 70,
    height: 70,

    borderRadius: 35,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor:
      "rgba(255,255,255,0.92)",

    borderWidth: 1,

    borderColor:
      "rgba(255,255,255,1)",

    shadowColor: "#7562A8",

    shadowOffset: {
      width: 0,
      height: 6,
    },

    shadowOpacity: 0.1,

    shadowRadius: 12,

    elevation: 5,

    marginBottom: 7,
  },


  featureText: {
    fontSize: 14,

    lineHeight: 19,

    fontWeight: "700",

    color: "#403D4B",

    textAlign: "center",
  },


  /* =====================================================
     SLIDE 3
  ===================================================== */

  lessChaos: {
    position: "absolute",

    left: width * 0.07,

    top: height * 0.10,

    fontSize: 20,

    fontWeight: "700",

    color: "#17161D",
  },


  lessChaosLine: {
    position: "absolute",

    left: width * 0.07,

    top: height * 0.145,

    width: width * 0.24,

    height: 3,

    borderRadius: 10,

    backgroundColor: "#7047E8",

    transform: [
      {
        rotate: "-3deg",
      },
    ],
  },


  moreControl: {
    position: "absolute",

    right: width * 0.06,

    top: height * 0.10,

    fontSize: 20,

    fontWeight: "700",

    color: "#17161D",
  },


  moreControlLine: {
    position: "absolute",

    right: width * 0.06,

    top: height * 0.145,

    width: width * 0.26,

    height: 3,

    borderRadius: 10,

    backgroundColor: "#7047E8",

    transform: [
      {
        rotate: "2deg",
      },
    ],
  },


  personImage: {
    position: "absolute",

    width: width * 0.83,

    height: height * 0.40,

    alignSelf: "center",

    bottom: height * 0.10,
  },


  billTag: {
    position: "absolute",

    left: width * 0.18,

    top: height * 0.20,

    paddingHorizontal: 13,

    paddingVertical: 7,

    borderWidth: 2,

    borderColor: "#8A65D9",

    transform: [
      {
        rotate: "-7deg",
      },
    ],

    color: "#4C3C80",

    fontSize: 15,

    fontWeight: "700",
  },


  groceryTag: {
    position: "absolute",

    left: width * 0.08,

    top: height * 0.31,

    paddingHorizontal: 13,

    paddingVertical: 7,

    borderWidth: 2,

    borderColor: "#8A65D9",

    transform: [
      {
        rotate: "-8deg",
      },
    ],

    color: "#4C3C80",

    fontSize: 15,

    fontWeight: "700",
  },


  warrantyTag: {
    position: "absolute",

    right: width * 0.08,

    top: height * 0.28,

    paddingHorizontal: 13,

    paddingVertical: 7,

    borderWidth: 2,

    borderColor: "#8A65D9",

    transform: [
      {
        rotate: "7deg",
      },
    ],

    color: "#4C3C80",

    fontSize: 15,

    fontWeight: "700",
  },


  organizingCard: {
    position: "absolute",

    left: width * 0.05,

    right: width * 0.05,

    bottom: 0,

    minHeight: 92,

    borderRadius: 27,

    alignItems: "center",

    justifyContent: "center",

    backgroundColor:
      "rgba(255,255,255,0.64)",

    borderWidth: 1,

    borderColor:
      "rgba(255,255,255,0.92)",

    shadowColor: "#7562A8",

    shadowOffset: {
      width: 0,
      height: 5,
    },

    shadowOpacity: 0.08,

    shadowRadius: 14,

    elevation: 3,
  },


  organizingText: {
    fontSize: 18,

    lineHeight: 25,

    fontWeight: "800",

    textAlign: "center",

    color: "#292631",
  },


  /* =====================================================
     FIXED BOTTOM
  ===================================================== */

  onboardingBottom: {
    position: "absolute",

    left: 0,
    right: 0,

    bottom: 0,

    height: height * 0.19,

    zIndex: 20,

    alignItems: "center",

    justifyContent: "flex-end",

    paddingBottom: 22,
  },


  pagination: {
    height: 25,

    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    gap: 9,

    marginBottom: 12,
  },


  paginationDot: {
    width: 10,
    height: 10,

    borderRadius: 5,

    backgroundColor:
      "#B4A9D2",
  },


  paginationActive: {
    width: 43,

    backgroundColor:
      "#78688F",

    borderRadius: 8,
  },


  onboardingButton: {
    width: width * 0.86,

    height: 76,

    borderRadius: 38,

    backgroundColor: "#17161F",

    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    gap: 20,

    shadowColor: "#17161F",

    shadowOffset: {
      width: 0,
      height: 8,
    },

    shadowOpacity: 0.18,

    shadowRadius: 14,

    elevation: 7,
  },


  onboardingButtonText: {
    fontSize: 22,

    fontWeight: "800",

    color: "#FFFFFF",
  },


  /* =====================================================
     HAND DRAWN
  ===================================================== */

  handDrawnAccent: {
    position: "absolute",

    borderWidth: 3,

    borderColor: "#7047E8",

    borderRadius: 999,
  },

});