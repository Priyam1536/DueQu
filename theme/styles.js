import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  safeArea: {
flex: 1,
},

flex: {
flex: 1,
},

/* ---------- LOGIN ---------- */

loginContainer: {
flex: 1,
},

loginSafe: {
flex: 1,
},

loginContent: {
paddingHorizontal: 24,
paddingBottom: 40,
},

loginBlobTop: {
position: "absolute",
width: 190,
height: 190,
borderRadius: 100,
backgroundColor: "#D8CEFF",
top: -90,
right: -70,
opacity: 0.65,
},

loginBlobBottom: {
position: "absolute",
width: 210,
height: 210,
borderRadius: 120,
backgroundColor: "#E6D8FF",
bottom: -100,
left: -80,
opacity: 0.55,
},

loginBack: {
marginTop: 15,
marginBottom: 65,
},

loginHeader: {
alignItems: "center",
marginBottom: 28,
},

loginTitle: {
fontSize: 29,
fontWeight: "800",
color: "#17171C",
},

loginSubtitle: {
fontSize: 14,
color: "#777783",
marginTop: 7,
},

authSwitcher: {
flexDirection: "row",
alignSelf: "center",
backgroundColor: "#EEECF7",
borderRadius: 25,
padding: 4,
marginBottom: 25,
},

authActive: {
backgroundColor: "#202027",
paddingHorizontal: 27,
paddingVertical: 10,
borderRadius: 22,
},

authActiveText: {
color: "#FFFFFF",
fontWeight: "700",
},

authInactiveText: {
color: "#676473",
paddingHorizontal: 27,
paddingVertical: 10,
},

inputContainer: {
height: 56,
borderRadius: 28,
borderWidth: 1,
borderColor: "#DEDCEA",
backgroundColor: "rgba(255,255,255,0.75)",
flexDirection: "row",
alignItems: "center",
paddingHorizontal: 18,
marginBottom: 12,
},

input: {
flex: 1,
marginLeft: 12,
fontSize: 15,
color: "#17171C",
},

loginOptions: {
flexDirection: "row",
justifyContent: "space-between",
alignItems: "center",
marginVertical: 8,
},

keepSigned: {
flexDirection: "row",
alignItems: "center",
},

checkCircle: {
width: 18,
height: 18,
borderRadius: 9,
backgroundColor: "#684FFF",
alignItems: "center",
justifyContent: "center",
marginRight: 7,
},

smallText: {
fontSize: 12,
color: "#6F6D7B",
},

forgotText: {
fontSize: 12,
color: "#6355FF",
fontWeight: "600",
},

loginButton: {
height: 58,
borderRadius: 29,
flexDirection: "row",
justifyContent: "center",
alignItems: "center",
gap: 10,
marginTop: 18,
},

loginButtonText: {
color: "#FFFFFF",
fontSize: 16,
fontWeight: "700",
},

dividerRow: {
flexDirection: "row",
alignItems: "center",
marginVertical: 24,
},

divider: {
flex: 1,
height: 1,
backgroundColor: "#DDD9E8",
},

orText: {
marginHorizontal: 12,
color: "#898694",
fontSize: 12,
},

googleButton: {
height: 56,
borderRadius: 28,
borderWidth: 1,
borderColor: "#DEDCEA",
backgroundColor: "rgba(255,255,255,0.72)",
flexDirection: "row",
justifyContent: "center",
alignItems: "center",
gap: 10,
},

googleG: {
fontSize: 21,
fontWeight: "800",
color: "#4285F4",
},

googleText: {
color: "#33313C",
fontWeight: "600",
},

terms: {
textAlign: "center",
color: "#8A8794",
fontSize: 11,
lineHeight: 18,
marginTop: 25,
},

termsBold: {
color: "#5D54A7",
fontWeight: "600",
},

/* ---------- HOME ---------- */

homeContent: {
paddingHorizontal: 18,
paddingTop: 14,
},

homeHeader: {
flexDirection: "row",
justifyContent: "space-between",
alignItems: "flex-start",
},

brand: {
fontSize: 27,
fontWeight: "800",
letterSpacing: -1,
},

brandAccent: {
color: "#684FFF",
},

greeting: {
fontSize: 20,
fontWeight: "800",
marginTop: 20,
},

greetingSub: {
fontSize: 13,
marginTop: 5,
},

headerActions: {
flexDirection: "row",
alignItems: "center",
gap: 10,
},

iconButton: {
position: "relative",
padding: 5,
},

notificationDot: {
position: "absolute",
width: 6,
height: 6,
borderRadius: 3,
backgroundColor: "#FF4D4D",
top: 4,
right: 5,
},

avatar: {
width: 38,
height: 38,
borderRadius: 19,
backgroundColor: "#D9D1FF",
alignItems: "center",
justifyContent: "center",
},

avatarText: {
fontSize: 15,
fontWeight: "800",
color: "#5B48D7",
},

searchContainer: {
height: 48,
borderRadius: 14,
borderWidth: 1,
flexDirection: "row",
alignItems: "center",
paddingHorizontal: 14,
marginTop: 20,
},

searchInput: {
flex: 1,
marginHorizontal: 10,
fontSize: 12,
},

statsRow: {
flexDirection: "row",
gap: 8,
marginTop: 14,
},

statCard: {
flex: 1,
minHeight: 95,
borderRadius: 15,
borderWidth: 1,
alignItems: "center",
justifyContent: "center",
},

statIcon: {
width: 30,
height: 30,
borderRadius: 10,
alignItems: "center",
justifyContent: "center",
marginBottom: 5,
},

statNumber: {
fontSize: 18,
fontWeight: "800",
},

statLabel: {
fontSize: 9,
marginTop: 2,
},

sectionHeader: {
flexDirection: "row",
alignItems: "center",
justifyContent: "space-between",
marginTop: 25,
marginBottom: 10,
},

sectionTitleRow: {
flexDirection: "row",
alignItems: "center",
gap: 7,
},

sectionTitle: {
fontSize: 15,
fontWeight: "800",
},

countBadge: {
minWidth: 20,
height: 20,
borderRadius: 10,
backgroundColor: "#EFECFF",
alignItems: "center",
justifyContent: "center",
paddingHorizontal: 6,
},

countText: {
color: "#684FFF",
fontSize: 10,
fontWeight: "800",
},

viewAll: {
color: "#684FFF",
fontSize: 12,
fontWeight: "600",
},

reminderCard: {
minHeight: 64,
borderRadius: 13,
borderWidth: 1,
flexDirection: "row",
alignItems: "center",
paddingHorizontal: 12,
marginBottom: 8,
overflow: "hidden",
},

reminderAccent: {
width: 3,
position: "absolute",
left: 0,
top: 0,
bottom: 0,
},

reminderIcon: {
width: 38,
height: 38,
borderRadius: 12,
alignItems: "center",
justifyContent: "center",
marginLeft: 4,
},

reminderInfo: {
flex: 1,
marginLeft: 10,
},

reminderTitle: {
fontSize: 13,
fontWeight: "700",
},

reminderSubtitle: {
fontSize: 11,
marginTop: 4,
},

reminderRight: {
flexDirection: "row",
alignItems: "center",
gap: 7,
},

categoryPill: {
paddingHorizontal: 9,
paddingVertical: 5,
borderRadius: 10,
},

categoryText: {
fontSize: 9,
fontWeight: "600",
},

floatingButton: {
position: "absolute",
right: 20,
bottom: 78,
borderRadius: 30,
elevation: 8,
shadowColor: "#684FFF",
shadowOpacity: 0.25,
shadowRadius: 10,
shadowOffset: {
width: 0,
height: 5,
},
},

floatingGradient: {
width: 56,
height: 56,
borderRadius: 28,
alignItems: "center",
justifyContent: "center",
},

/* ---------- ADD ---------- */

addContent: {
paddingHorizontal: 20,
paddingTop: 12,
},

screenTitleRow: {
flexDirection: "row",
alignItems: "center",
justifyContent: "space-between",
marginBottom: 20,
},

screenTitle: {
fontSize: 18,
fontWeight: "800",
},

uploadBox: {
borderRadius: 17,
borderWidth: 1,
borderStyle: "dashed",
padding: 22,
alignItems: "center",
},

uploadIcon: {
width: 52,
height: 52,
borderRadius: 18,
backgroundColor: "#F0ECFF",
alignItems: "center",
justifyContent: "center",
marginBottom: 12,
},

uploadTitle: {
fontSize: 15,
fontWeight: "800",
},

uploadDescription: {
fontSize: 11,
lineHeight: 17,
textAlign: "center",
marginTop: 7,
maxWidth: 270,
},

uploadButton: {
backgroundColor: "#684FFF",
paddingHorizontal: 24,
paddingVertical: 9,
borderRadius: 18,
marginTop: 14,
},

uploadButtonText: {
color: "#FFFFFF",
fontWeight: "700",
fontSize: 12,
},

uploadFormats: {
fontSize: 9,
marginTop: 8,
},

orRow: {
flexDirection: "row",
alignItems: "center",
marginVertical: 18,
},

orLine: {
flex: 1,
height: 1,
backgroundColor: "#E2E0E8",
},

orLabel: {
fontSize: 10,
marginHorizontal: 10,
},

formGroup: {
marginBottom: 13,
},

formLabel: {
fontSize: 11,
fontWeight: "700",
marginBottom: 5,
},

formHint: {
fontSize: 10,
marginTop: -2,
marginBottom: 9,
},

formInput: {
minHeight: 47,
borderWidth: 1,
borderRadius: 11,
flexDirection: "row",
alignItems: "center",
paddingHorizontal: 12,
},

multiline: {
minHeight: 70,
alignItems: "flex-start",
paddingTop: 12,
},

formInputText: {
flex: 1,
fontSize: 12,
},

optionRow: {
flexDirection: "row",
alignItems: "center",
marginBottom: 9,
},

checkbox: {
width: 18,
height: 18,
borderRadius: 5,
borderWidth: 1.5,
marginRight: 9,
alignItems: "center",
justifyContent: "center",
},

checkboxActive: {
backgroundColor: "#684FFF",
borderColor: "#684FFF",
},

optionText: {
fontSize: 12,
},

saveButton: {
height: 48,
borderRadius: 12,
backgroundColor: "#684FFF",
alignItems: "center",
justifyContent: "center",
marginTop: 10,
},

saveButtonText: {
color: "#FFFFFF",
fontWeight: "800",
fontSize: 13,
},

/* ---------- TIMELINE ---------- */

timelineContent: {
padding: 20,
paddingBottom: 100,
},

timelineHeader: {
flexDirection: "row",
justifyContent: "space-between",
alignItems: "center",
marginBottom: 20,
},

timelineTitle: {
fontSize: 24,
fontWeight: "800",
},

timelineActions: {
flexDirection: "row",
gap: 18,
},

dayBox: {
width: 48,
height: 65,
borderRadius: 14,
alignItems: "center",
justifyContent: "center",
marginRight: 8,
},

activeDay: {
backgroundColor: "#684FFF",
},

dayName: {
fontSize: 10,
color: "#777783",
},

dayDate: {
fontSize: 15,
fontWeight: "800",
color: "#17171C",
marginTop: 4,
},

timelineSectionTitle: {
flexDirection: "row",
alignItems: "center",
gap: 7,
marginBottom: 9,
},

/* ---------- PROFILE ---------- */

profileContent: {
padding: 20,
paddingBottom: 100,
},

profileHeader: {
flexDirection: "row",
justifyContent: "space-between",
alignItems: "center",
marginBottom: 20,
},

profileTitle: {
fontSize: 24,
fontWeight: "800",
},

profileCard: {
minHeight: 82,
borderRadius: 16,
borderWidth: 1,
padding: 14,
flexDirection: "row",
alignItems: "center",
},

profileAvatar: {
width: 53,
height: 53,
borderRadius: 27,
backgroundColor: "#DDD6FF",
alignItems: "center",
justifyContent: "center",
marginRight: 12,
},

profileAvatarText: {
fontSize: 20,
fontWeight: "800",
color: "#624CE0",
},

profileName: {
fontSize: 15,
fontWeight: "800",
},

profileEmail: {
fontSize: 11,
marginTop: 4,
},

profileStats: {
flexDirection: "row",
borderWidth: 1,
borderRadius: 15,
marginTop: 10,
paddingVertical: 14,
},

profileStat: {
flex: 1,
alignItems: "center",
},

profileStatNumber: {
fontSize: 18,
fontWeight: "800",
},

profileStatLabel: {
fontSize: 9,
marginTop: 3,
},

profileSectionTitle: {
fontSize: 12,
fontWeight: "800",
marginBottom: 8,
},

profileSection: {
borderWidth: 1,
borderRadius: 15,
overflow: "hidden",
},

profileRow: {
minHeight: 52,
paddingHorizontal: 15,
flexDirection: "row",
alignItems: "center",
gap: 12,
borderBottomWidth: 1,
borderBottomColor: "#ECECF1",
},

profileRowTitle: {
flex: 1,
fontSize: 12,
fontWeight: "600",
},

profileRowRight: {
flexDirection: "row",
alignItems: "center",
gap: 7,
},

profileRowValue: {
fontSize: 10,
},

logoutButton: {
height: 52,
borderRadius: 14,
marginTop: 24,
flexDirection: "row",
alignItems: "center",
justifyContent: "center",
gap: 8,
},

logoutText: {
color: "#FF4D4D",
fontWeight: "700",
fontSize: 13,
},

/* ---------- NAV ---------- */

bottomNav: {
height: 67,
borderTopWidth: 1,
flexDirection: "row",
alignItems: "center",
justifyContent: "space-around",
},

navItem: {
alignItems: "center",
justifyContent: "center",
minWidth: 65,
},

navLabel: {
fontSize: 9,
marginTop: 3,
fontWeight: "600",
},

  /* ---- SPLASH SCREEN ---- */

  splashContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },

  splashCenter: {
    alignItems: "center",
    justifyContent: "center",
  },

  splashLogo: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: "#7655FF",
    alignItems: "center",
    justifyContent: "center",

    shadowColor: "#7655FF",
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 8,
  },

  splashTitle: {
    marginTop: 20,
    fontSize: 38,
    fontWeight: "800",
    letterSpacing: -1.5,
    color: "#17171C",
  },

  splashTitleAccent: {
    color: "#7655FF",
  },

  splashTagline: {
    marginTop: 7,
    fontSize: 15,
    fontWeight: "500",
    color: "#777783",
    letterSpacing: 0.2,
  },

  splashBottomText: {
    position: "absolute",
    bottom: 42,
    fontSize: 12,
    fontWeight: "500",
    color: "#92909D",
    letterSpacing: 0.3,
  },

  splashBlobTop: {
    position: "absolute",
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: "#DDD5FF",
    opacity: 0.45,
    top: -120,
    right: -80,
  },

  splashBlobBottom: {
    position: "absolute",
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "#E9DFFF",
    opacity: 0.5,
    bottom: -170,
    left: -120,
  },
});