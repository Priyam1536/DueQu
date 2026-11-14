import React, { useRef, useState } from "react";
import {
  Dimensions,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

const { width, height } = Dimensions.get("window");

// Modern Non-AI Unicorn Palette
const PRIMARY = "#5B45FF"; // Electric Royal Indigo
const BACKGROUND = "#FAF9FC"; // Titanium Alabaster
const TEXT_PRIMARY = "#0E0E14"; // Jet Obsidian
const TEXT_SECONDARY = "#5C586B"; // Refined Slate
const TEXT_MUTED = "#8E8A9C";
const CARD_BG = "#FFFFFF";
const CARD_BORDER = "rgba(14, 14, 20, 0.07)";

const slides = [
  {
    id: "slide-1",
    type: "ownership",
  },
  {
    id: "slide-2",
    type: "reminders",
  },
  {
    id: "slide-3",
    type: "control",
  },
];

export default function OnboardingScreen({ onFinish }) {
  const [index, setIndex] = useState(0);
  const listRef = useRef(null);

  const next = () => {
    if (index < slides.length - 1) {
      listRef.current?.scrollToIndex({
        index: index + 1,
        animated: true,
      });
      return;
    }
    onFinish?.();
  };

  const skip = () => {
    onFinish?.();
  };

  const handleScroll = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const newIndex = Math.round(offsetX / width);
    if (newIndex >= 0 && newIndex < slides.length && newIndex !== index) {
      setIndex(newIndex);
    }
  };

  const renderSlide = ({ item }) => {
    return (
      <View style={styles.page}>
        {/* ================= HEADER TITLE ================= */}
        <View style={styles.titleArea}>
          {item.type === "ownership" && (
            <View style={styles.titleBlock}>
              <Text style={styles.title}>One app for</Text>
              <View style={styles.slideOneSecondLine}>
                <View style={styles.everythingWrapper}>
                  <Text style={styles.accentTitle}>everything</Text>
                  <View style={styles.everythingUnderline} />
                </View>
                <Text style={styles.title}> you own</Text>
              </View>
            </View>
          )}

          {item.type === "reminders" && (
            <View style={styles.titleBlock}>
              <Text style={styles.title}>Never miss</Text>
              <View style={styles.slideTwoSecondLine}>
                <Text style={styles.title}>what </Text>
                <View style={styles.mattersWrapper}>
                  <Text style={styles.accentTitle}>matters.</Text>
                  <View style={styles.mattersOval} />
                </View>
              </View>
            </View>
          )}

          {item.type === "control" && (
            <View style={styles.titleBlock}>
              <Text style={styles.title}>Made for</Text>
              <View style={styles.slideThreeLine}>
                <Text style={styles.title}>people like you.</Text>
                <View style={styles.tinyAccentOne} />
                <View style={styles.tinyAccentTwo} />
              </View>
            </View>
          )}
        </View>

        {/* ================= HERO CONTENT ================= */}
        <View style={styles.heroArea}>
          {item.type === "ownership" && <SlideOne />}
          {item.type === "reminders" && <SlideTwo />}
          {item.type === "control" && <SlideThree />}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.root}>
      {/* Cohesive Ambient Canvas - matches Splash and Login */}
      <View style={styles.topBlob}>
        <View style={styles.topBlobSoft} />
      </View>
      <View style={styles.bottomBlob} />

      {/* Skip Button */}
      <Pressable style={styles.skipButton} onPress={skip} hitSlop={14}>
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>

      {/* Carousel FlatList */}
      <FlatList
        ref={listRef}
        data={slides}
        renderItem={renderSlide}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={handleScroll}
        getItemLayout={(_, itemIndex) => ({
          length: width,
          offset: width * itemIndex,
          index: itemIndex,
        })}
      />

      {/* Fixed Modern Footer */}
      <View style={styles.bottomWrap}>
        <View style={styles.pagination}>
          {slides.map((slide, dotIndex) => {
            const active = dotIndex === index;
            return (
              <View
                key={slide.id}
                style={[
                  styles.dot,
                  active ? styles.dotActive : styles.dotInactive,
                ]}
              />
            );
          })}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.primaryButtonPressed,
          ]}
          onPress={next}
        >
          <Text style={styles.primaryButtonText}>
            {index === slides.length - 1 ? "Get Started" : "Next"}
          </Text>
          <Ionicons
            name="arrow-forward"
            size={18}
            color="#FFFFFF"
            style={styles.primaryArrow}
          />
        </Pressable>
      </View>
    </View>
  );
}

/* =====================================================
   SLIDE 1: OWNERSHIP (Amazon, Netflix, AirPods, Bill)
===================================================== */
function SlideOne() {
  return (
    <View style={styles.slideFrame}>
      <View style={styles.slideOneGlow} />

      {/* Amazon Warranty Card */}
      <View style={[styles.card, styles.amazonCard]}>
        <View style={[styles.logoIcon, styles.amazonIcon]}>
          <Text style={styles.amazonLetter}>a</Text>
        </View>
        <View>
          <Text style={styles.cardTitle}>Amazon</Text>
          <Text style={styles.cardSub}>Warranty</Text>
          <Text style={styles.cardMeta}>6 months left</Text>
        </View>
      </View>

      {/* Netflix Card */}
      <View style={[styles.card, styles.netflixCard]}>
        <View style={[styles.logoIcon, styles.netflixIcon]}>
          <Text style={styles.netflixLetter}>N</Text>
        </View>
        <View>
          <Text style={styles.cardTitle}>Netflix</Text>
          <Text style={[styles.cardSub, styles.netflixSub]}>
            Renews in 5 days
          </Text>
        </View>
      </View>

      {/* Floating AirPods Asset */}
      <Image
        source={require("../../assets/airpods.png")}
        style={styles.airpods}
        resizeMode="contain"
      />

      {/* Electricity Bill Card */}
      <View style={[styles.card, styles.electricityCard]}>
        <View style={[styles.logoIcon, styles.billIcon]}>
          <Ionicons name="flash" size={24} color="#FFFFFF" />
        </View>
        <View>
          <Text style={styles.cardTitle}>Electricity Bill</Text>
          <Text style={styles.dueToday}>Due today</Text>
        </View>
      </View>

      {/* Editorial Accent Marks */}
      <View style={styles.leftScribble} />
      <View style={styles.rightScribble} />

      {/* Category Pills */}
      <View style={styles.categories}>
        <View style={styles.categoryRow}>
          <CategoryChip text="Bills" />
          <CategoryChip text="Warranties" />
          <CategoryChip text="Subscriptions" />
        </View>
        <View style={styles.categoryRow}>
          <CategoryChip text="Insurances" />
          <CategoryChip text="EMIs" />
          <CategoryChip text="More" />
        </View>
      </View>
    </View>
  );
}

function CategoryChip({ text }) {
  return (
    <View style={styles.chip}>
      <View style={styles.chipDot} />
      <Text style={styles.chipText}>{text}</Text>
    </View>
  );
}

/* =====================================================
   SLIDE 2: REMINDERS (Phone, Push Notification, Features)
===================================================== */
function SlideTwo() {
  return (
    <View style={styles.slideFrame}>
      <View style={styles.phoneGlowOuter} />
      <View style={styles.phoneGlowInner} />

      {/* Centered Phone Viewport */}
      <View style={styles.phoneViewport}>
        <Image
          source={require("../../assets/onboarding-phone.png")}
          style={styles.phoneImage}
          resizeMode="cover"
        />
      </View>

      {/* Floating Push Notification Popup */}
      <View style={styles.notificationCard}>
        <View style={[styles.logoIcon, styles.netflixIconSmall]}>
          <Text style={styles.netflixLetterSmall}>N</Text>
        </View>
        <View style={styles.notificationTextWrap}>
          <Text style={styles.notificationHeader}>LifeOS</Text>
          <Text style={styles.notificationBody}>Subscription renew</Text>
          <Text style={styles.notificationBody}>in 7 days 🎬</Text>
        </View>
        <Text style={styles.notificationNow}>now</Text>
      </View>

      {/* Features Row */}
      <View style={styles.featuresRow}>
        <Feature
          icon="alarm-outline"
          line1="Smart"
          line2="Reminders"
        />
        <Feature
          icon="scan-outline"
          line1="AI Doc"
          line2="Scanning"
        />
        <Feature
          icon="calendar-outline"
          line1="Unified"
          line2="Timeline"
        />
      </View>
    </View>
  );
}

function Feature({ icon, line1, line2 }) {
  return (
    <View style={styles.featureItem}>
      <View style={styles.featureCircle}>
        <Ionicons name={icon} size={24} color={PRIMARY} />
      </View>
      <Text style={styles.featureText}>{line1}</Text>
      <Text style={styles.featureText}>{line2}</Text>
    </View>
  );
}

/* =====================================================
   SLIDE 3: CONTROL (Person, Callouts, Questions, Card)
===================================================== */
function SlideThree() {
  return (
    <View style={styles.slideFrame}>
      <View style={styles.slideThreeGlow} />

      {/* "Less chaos" Callout */}
      <View style={styles.lessChaos}>
        <Text style={styles.annotationText}>Less chaos.</Text>
        <View style={styles.annotationLineLeft} />
      </View>

      {/* "More control" Callout */}
      <View style={styles.moreControl}>
        <Text style={styles.annotationText}>More control.</Text>
        <View style={styles.annotationLineRight} />
      </View>

      {/* Floating Tags */}
      <View style={[styles.tag, styles.tagBills]}>
        <Text style={styles.tagText}>Bills?</Text>
      </View>

      <View style={[styles.tag, styles.tagGrocery]}>
        <Text style={styles.tagText}>Grocery?</Text>
      </View>

      <View style={[styles.tag, styles.tagWarranty]}>
        <Text style={styles.tagText}>Warranty?</Text>
      </View>

      {/* Floating Checkmark Badge */}
      <View style={[styles.checkCircle, { right: width * 0.40 }]}>
        <Ionicons name="checkmark" size={22} color="#FFFFFF" />
      </View>

      {/* Person Illustration */}
      <View style={styles.personViewport}>
        <Image
          source={require("../../assets/onboarding-person.png")}
          style={styles.personImage}
          resizeMode="contain"
        />
      </View>

      {/* Bottom Summary Card */}
      <View style={styles.organizeCard}>
        <Text style={styles.organizeText}>Start organizing</Text>
        <Text style={styles.organizeText}>your digital + real life ✨</Text>
      </View>
    </View>
  );
}

/* =====================================================
   STYLES: Non-AI, Crisp Unicorn System
===================================================== */
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BACKGROUND,
    overflow: "hidden",
  },

  /* Cohesive Ambient Blobs */
  topBlob: {
    position: "absolute",
    width: width * 0.62,
    height: width * 0.50,
    left: -width * 0.20,
    top: -width * 0.18,
    backgroundColor: "rgba(91, 69, 255, 0.20)",
    borderBottomRightRadius: width,
    zIndex: 0,
  },
  topBlobSoft: {
    position: "absolute",
    width: width * 0.44,
    height: width * 0.32,
    left: width * 0.08,
    top: width * 0.06,
    backgroundColor: "rgba(139, 92, 246, 0.14)",
    borderBottomRightRadius: width,
  },
  bottomBlob: {
    position: "absolute",
    width: width * 0.65,
    height: width * 0.48,
    right: -width * 0.22,
    bottom: -width * 0.16,
    backgroundColor: "rgba(91, 69, 255, 0.16)",
    borderTopLeftRadius: width,
  },

  /* Title Area */
  titleArea: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: height * 0.24,
    zIndex: 30,
  },
  titleBlock: {
    position: "absolute",
    left: 36,
    top: 110,
    maxWidth: width - 72,
  },
  title: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    color: TEXT_PRIMARY,
    letterSpacing: -1.2,
  },
  accentTitle: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    color: PRIMARY,
    fontStyle: "italic",
    letterSpacing: -1.2,
  },
  slideOneSecondLine: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "nowrap",
  },
  everythingWrapper: {
    position: "relative",
    alignSelf: "flex-start",
  },
  everythingUnderline: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 3.5,
    bottom: -1,
    borderRadius: 8,
    backgroundColor: PRIMARY,
    transform: [{ rotate: "-1.5deg" }],
  },
  slideTwoSecondLine: {
    flexDirection: "row",
    alignItems: "baseline",
    flexWrap: "nowrap",
  },
  mattersWrapper: {
    position: "relative",
    alignSelf: "flex-start",
  },
  mattersOval: {
    position: "absolute",
    left: -6,
    right: -6,
    top: -4,
    bottom: -4,
    borderWidth: 2.2,
    borderColor: PRIMARY,
    borderRadius: 999,
    transform: [{ rotate: "-4deg" }],
  },
  slideThreeLine: {
    position: "relative",
    alignSelf: "flex-start",
  },
  tinyAccentOne: {
    position: "absolute",
    width: 22,
    height: 2.5,
    right: -28,
    top: 4,
    backgroundColor: PRIMARY,
    borderRadius: 4,
    transform: [{ rotate: "-30deg" }],
  },
  tinyAccentTwo: {
    position: "absolute",
    width: 16,
    height: 2.5,
    right: -20,
    top: 15,
    backgroundColor: PRIMARY,
    borderRadius: 4,
    transform: [{ rotate: "25deg" }],
  },

  /* Fixed Skip Button */
  skipButton: {
    position: "absolute",
    right: 22,
    top: 48,
    zIndex: 100,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  skipText: {
    fontSize: 14,
    fontWeight: "600",
    color: TEXT_SECONDARY,
    letterSpacing: -0.2,
  },

  /* Carousel */
  page: {
    width,
    flex: 1,
    position: "relative",
  },
  heroArea: {
    position: "absolute",
    left: 0,
    right: 0,
    top: height * 0.24,
    bottom: height * 0.17,
    zIndex: 5,
  },
  slideFrame: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },

  /* Slide 1 Elements */
  slideOneGlow: {
    position: "absolute",
    width: width * 1.05,
    height: width * 1.05,
    left: -(width * 0.025),
    top: 16,
    borderRadius: width,
    backgroundColor: "rgba(91, 69, 255, 0.08)",
  },
  card: {
    position: "absolute",
    height: 74,
    borderRadius: 20,
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    shadowColor: "#251849",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  amazonCard: {
    width: width * 0.58,
    left: width * 0.10,
    top: 46,
    transform: [{ rotate: "-2deg" }],
  },
  netflixCard: {
    width: width * 0.58,
    left: width * 0.07,
    top: 136,
    transform: [{ rotate: "-1deg" }],
  },
  electricityCard: {
    width: width * 0.62,
    left: width * 0.18,
    top: 230,
    transform: [{ rotate: "1deg" }],
  },
  logoIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  amazonIcon: {
    backgroundColor: "#FF9900",
  },
  netflixIcon: {
    backgroundColor: "#0E0E14",
  },
  billIcon: {
    backgroundColor: "#10B981",
  },
  amazonLetter: {
    color: "#0E0E14",
    fontSize: 28,
    fontWeight: "900",
  },
  netflixLetter: {
    color: "#E50914",
    fontSize: 26,
    fontWeight: "900",
  },
  cardTitle: {
    color: TEXT_PRIMARY,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
  },
  cardSub: {
    color: TEXT_SECONDARY,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    marginTop: 1,
  },
  cardMeta: {
    color: TEXT_MUTED,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "500",
  },
  netflixSub: {
    color: PRIMARY,
    fontWeight: "600",
  },
  dueToday: {
    color: "#EF4444",
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    marginTop: 2,
  },
  airpods: {
    position: "absolute",
    width: width * 0.32,
    height: width * 0.32,
    right: width * 0.06,
    top: 120,
    transform: [{ rotate: "-7deg" }],
    zIndex: 8,
  },
  leftScribble: {
    position: "absolute",
    width: 34,
    height: 18,
    left: 20,
    top: 224,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    borderColor: TEXT_PRIMARY,
    borderBottomLeftRadius: 20,
    transform: [{ rotate: "-20deg" }],
  },
  rightScribble: {
    position: "absolute",
    width: 34,
    height: 18,
    right: 20,
    top: 218,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: PRIMARY,
    borderBottomRightRadius: 20,
    transform: [{ rotate: "15deg" }],
  },
  categories: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 8,
    alignItems: "center",
  },
  categoryRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    width: "100%",
    marginTop: 7,
  },
  chip: {
    height: 36,
    paddingHorizontal: 13,
    marginHorizontal: 4,
    borderRadius: 18,
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#251849",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  chipDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: PRIMARY,
    marginRight: 6,
  },
  chipText: {
    color: TEXT_PRIMARY,
    fontSize: 12,
    fontWeight: "600",
  },

  /* Slide 2 Elements */
  phoneGlowOuter: {
    position: "absolute",
    width: width * 0.94,
    height: width * 0.94,
    left: width * 0.03,
    top: 20,
    borderRadius: width,
    backgroundColor: "rgba(91, 69, 255, 0.10)",
  },
  phoneGlowInner: {
    position: "absolute",
    width: width * 0.74,
    height: width * 0.74,
    left: width * 0.13,
    top: 65,
    borderRadius: width,
    backgroundColor: "rgba(139, 92, 246, 0.08)",
  },
  phoneViewport: {
    position: "absolute",
    width: width * 0.56,
    height: 320,
    left: width * 0.22,
    top: 24,
    overflow: "hidden",
    borderRadius: 40,
    alignItems: "center",
  },
  phoneImage: {
    width: width * 0.62,
    height: 440,
    marginTop: -4,
  },
  notificationCard: {
    position: "absolute",
    left: width * 0.06,
    right: width * 0.06,
    top: 175,
    minHeight: 76,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.98)",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    zIndex: 10,
    shadowColor: "#1E1240",
    shadowOpacity: 0.10,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  netflixIconSmall: {
    backgroundColor: "#0E0E14",
    width: 38,
    height: 38,
    borderRadius: 11,
    marginRight: 11,
  },
  netflixLetterSmall: {
    color: "#E50914",
    fontSize: 22,
    fontWeight: "900",
  },
  notificationTextWrap: {
    flex: 1,
  },
  notificationHeader: {
    color: TEXT_PRIMARY,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 2,
  },
  notificationBody: {
    color: TEXT_SECONDARY,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
  },
  notificationNow: {
    color: TEXT_MUTED,
    fontSize: 11,
    alignSelf: "flex-start",
    marginTop: 2,
    fontWeight: "500",
  },
  featuresRow: {
    position: "absolute",
    left: 10,
    right: 10,
    bottom: 4,
    flexDirection: "row",
    justifyContent: "space-around",
  },
  featureItem: {
    width: width * 0.28,
    alignItems: "center",
  },
  featureCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: CARD_BORDER,
    shadowColor: "#251849",
    shadowOpacity: 0.07,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
    marginBottom: 6,
  },
  featureText: {
    color: TEXT_PRIMARY,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: "600",
    textAlign: "center",
  },

  /* Slide 3 Elements */
  slideThreeGlow: {
    position: "absolute",
    width: width * 1.03,
    height: width * 0.90,
    left: -(width * 0.015),
    top: 45,
    borderRadius: width,
    backgroundColor: "rgba(91, 69, 255, 0.08)",
  },
  lessChaos: {
    position: "absolute",
    left: 36,
    top: 66,
  },
  moreControl: {
    position: "absolute",
    right: 36,
    top: 66,
    alignItems: "flex-end",
  },
  annotationText: {
    color: TEXT_PRIMARY,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  annotationLineLeft: {
    width: 90,
    height: 2.5,
    borderRadius: 8,
    backgroundColor: PRIMARY,
    marginTop: 5,
    transform: [{ rotate: "-3deg" }],
  },
  annotationLineRight: {
    width: 90,
    height: 2.5,
    borderRadius: 8,
    backgroundColor: PRIMARY,
    marginTop: 5,
    transform: [{ rotate: "2deg" }],
  },
  tag: {
    position: "absolute",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1.5,
    borderColor: PRIMARY,
    borderRadius: 8,
    backgroundColor: "rgba(255, 255, 255, 0.88)",
  },
  tagText: {
    color: PRIMARY,
    fontSize: 12,
    fontWeight: "700",
  },
  tagBills: {
    left: width * 0.40,
    top: 118,
    transform: [{ rotate: "-6deg" }],
  },
  tagGrocery: {
    left: width * 0.09,
    top: 156,
    transform: [{ rotate: "-9deg" }],
  },
  tagWarranty: {
    right: width * 0.08,
    top: 162,
    transform: [{ rotate: "7deg" }],
  },
  checkCircle: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: PRIMARY,
    top: 170,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: PRIMARY,
    shadowOpacity: 0.30,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
    zIndex: 8,
  },
  personViewport: {
    position: "absolute",
    left: 8,
    right: 8,
    top: 108,
    height: 325,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  personImage: {
    width: width * 0.91,
    height: 325,
  },
  organizeCard: {
    position: "absolute",
    left: 24,
    right: 24,
    bottom: 2,
    minHeight: 74,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    borderWidth: 1,
    borderColor: CARD_BORDER,
    shadowColor: "#251849",
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  organizeText: {
    color: TEXT_PRIMARY,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "700",
    textAlign: "center",
  },

  /* Fixed Footer */
  bottomWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 22,
    alignItems: "center",
    zIndex: 40,
  },
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    columnGap: 7,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },
  dotInactive: {
    width: 7,
    backgroundColor: "#D8D3E5",
  },
  dotActive: {
    width: 28,
    backgroundColor: PRIMARY,
  },
  primaryButton: {
    width: width - 48,
    height: 56,
    borderRadius: 28,
    backgroundColor: TEXT_PRIMARY,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    columnGap: 10,
    shadowColor: TEXT_PRIMARY,
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  primaryButtonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  primaryArrow: {
    marginLeft: 2,
  },
});
