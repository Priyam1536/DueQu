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

const PURPLE = "#6242E8";
const BACKGROUND = "#F8F7FF";
const BLACK = "#111118";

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

  // CHANGE 1:
  // Update index while the user is physically scrolling.
  // This removes the heading/button delay.
  const handleScroll = (event) => {
    const offsetX =
      event.nativeEvent.contentOffset.x;

    const newIndex = Math.round(
      offsetX / width
    );

    if (
      newIndex >= 0 &&
      newIndex < slides.length &&
      newIndex !== index
    ) {
      setIndex(newIndex);
    }
  };

  const renderSlide = ({ item }) => {
    return (
      <View style={styles.page}>

        {/* =================================================
            TITLE
           ================================================= */}

        <View style={styles.titleArea}>

          {/* ================= SLIDE 1 ================= */}

          {item.type === "ownership" && (
            <View style={styles.titleBlock}>

              <Text style={styles.title}>
                One app for
              </Text>

              <View style={styles.slideOneSecondLine}>

                <View
                  style={
                    styles.everythingWrapper
                  }
                >
                  <Text style={styles.purpleTitle}>
                    everything
                  </Text>

                  <View
                    style={
                      styles.everythingUnderline
                    }
                  />
                </View>

                <Text style={styles.title}>
                  {" "}you own
                </Text>

              </View>

            </View>
          )}


          {/* ================= SLIDE 2 ================= */}

          {item.type === "reminders" && (
            <View style={styles.titleBlock}>

              <Text style={styles.title}>
                Never miss
              </Text>

              <View
                style={
                  styles.slideTwoSecondLine
                }
              >

                <Text style={styles.title}>
                  what{" "}
                </Text>

                <View
                  style={
                    styles.mattersWrapper
                  }
                >
                  <Text style={styles.title}>
                    matters.
                  </Text>

                  <View
                    style={styles.mattersOval}
                  />
                </View>

              </View>

            </View>
          )}


          {/* ================= SLIDE 3 ================= */}

          {item.type === "control" && (
            <View style={styles.titleBlock}>

              <Text style={styles.title}>
                Made for
              </Text>

              <View
                style={
                  styles.slideThreeLine
                }
              >
                <Text style={styles.title}>
                  people like you.
                </Text>

                <View
                  style={styles.tinyAccentOne}
                />

                <View
                  style={styles.tinyAccentTwo}
                />
              </View>

            </View>
          )}

        </View>


        {/* =================================================
            CHANGE 2:
            HERO NOW BELONGS TO THE SAME FLATLIST PAGE
            AS THE HEADING.
           ================================================= */}

        <View style={styles.heroArea}>

          {item.type === "ownership" && (
            <SlideOne />
          )}

          {item.type === "reminders" && (
            <SlideTwo />
          )}

          {item.type === "control" && (
            <SlideThree />
          )}

        </View>

      </View>
    );
  };

  return (
    <View style={styles.root}>

      {/* =================================================
          BACKGROUND
         ================================================= */}

      <View style={styles.topBlob}>
        <View style={styles.topBlobSoft} />
      </View>

      <View style={styles.bottomBlob} />


      {/* =================================================
          FIXED SKIP
          Stays outside FlatList
         ================================================= */}

      <Pressable
        style={styles.skipButton}
        onPress={skip}
        hitSlop={12}
      >
        <Text style={styles.skipText}>
          Skip
        </Text>
      </Pressable>


      {/* =================================================
          FLATLIST
         ================================================= */}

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

        // CHANGE 3:
        // Use onScroll instead of onMomentumScrollEnd.
        onScroll={handleScroll}

        getItemLayout={(_, itemIndex) => ({
          length: width,
          offset: width * itemIndex,
          index: itemIndex,
        })}
      />


      {/* =================================================
          FIXED FOOTER
         ================================================= */}

      <View style={styles.bottomWrap}>

        <View style={styles.pagination}>

          {slides.map(
            (slide, dotIndex) => {

              const active =
                dotIndex === index;

              return (
                <View
                  key={slide.id}
                  style={[
                    styles.dot,
                    active
                      ? styles.dotActive
                      : styles.dotInactive,
                  ]}
                />
              );
            }
          )}

        </View>


        <Pressable
          style={styles.primaryButton}
          onPress={next}
        >

          <Text
            style={
              styles.primaryButtonText
            }
          >
            {index === slides.length - 1
              ? "Get Started"
              : "Next"}
          </Text>

          <Text style={styles.primaryArrow}>
            →
          </Text>

        </Pressable>

      </View>

    </View>
  );
}


/* =====================================================
   SLIDE 1
===================================================== */

function SlideOne() {
  return (
    <View style={styles.slideFrame}>

      <View style={styles.slideOneGlow} />


      {/* AMAZON */}

      <View
        style={[
          styles.card,
          styles.amazonCard,
        ]}
      >

        <View
          style={[
            styles.logoIcon,
            styles.amazonIcon,
          ]}
        >
          <Text
            style={styles.amazonLetter}
          >
            a
          </Text>
        </View>

        <View>
          <Text style={styles.cardTitle}>
            Amazon
          </Text>

          <Text style={styles.cardSub}>
            Warranty
          </Text>

          <Text style={styles.cardMeta}>
            6 months left
          </Text>
        </View>

      </View>


      {/* NETFLIX */}

      <View
        style={[
          styles.card,
          styles.netflixCard,
        ]}
      >

        <View
          style={[
            styles.logoIcon,
            styles.netflixIcon,
          ]}
        >
          <Text
            style={styles.netflixLetter}
          >
            N
          </Text>
        </View>

        <View>
          <Text style={styles.cardTitle}>
            Netflix
          </Text>

          <Text
            style={[
              styles.cardSub,
              styles.netflixSub,
            ]}
          >
            Renews in 5 days
          </Text>
        </View>

      </View>


      {/* AIRPODS */}

      <Image
        source={require("../../assets/airpods.png")}
        style={styles.airpods}
        resizeMode="contain"
      />


      {/* ELECTRICITY */}

      <View
        style={[
          styles.card,
          styles.electricityCard,
        ]}
      >

        <View
          style={[
            styles.logoIcon,
            styles.billIcon,
          ]}
        >
          <Ionicons
            name="flash"
            size={25}
            color="#FFFFFF"
          />
        </View>

        <View>
          <Text style={styles.cardTitle}>
            Electricity Bill
          </Text>

          <Text style={styles.dueToday}>
            Due today
          </Text>
        </View>

      </View>


      {/* SMALL EDITORIAL MARKS */}

      <View style={styles.leftScribble} />

      <View style={styles.rightScribble} />


      {/* CATEGORY PILLS */}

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

      <Text style={styles.chipText}>
        {text}
      </Text>

    </View>
  );
}


/* =====================================================
   SLIDE 2
   NO VISUAL CHANGES
===================================================== */

function SlideTwo() {
  return (
    <View style={styles.slideFrame}>

      <View style={styles.phoneGlowOuter} />

      <View style={styles.phoneGlowInner} />


      {/* PHONE */}

      <View style={styles.phoneViewport}>

        <Image
          source={require("../../assets/onboarding-phone.png")}
          style={styles.phoneImage}
          resizeMode="cover"
        />

      </View>


      {/* NOTIFICATION */}

      <View style={styles.notificationCard}>

        <View
          style={[
            styles.logoIcon,
            styles.netflixIconSmall,
          ]}
        >
          <Text
            style={
              styles.netflixLetterSmall
            }
          >
            N
          </Text>
        </View>

        <View
          style={
            styles.notificationTextWrap
          }
        >

          <Text
            style={
              styles.notificationHeader
            }
          >
            LifeOS
          </Text>

          <Text
            style={
              styles.notificationBody
            }
          >
            Subscription renew
          </Text>

          <Text
            style={
              styles.notificationBody
            }
          >
            in 7 days 🎬
          </Text>

        </View>

        <Text
          style={styles.notificationNow}
        >
          now
        </Text>

      </View>


      {/* FEATURES */}

      <View style={styles.featuresRow}>

        <Feature
          icon="sunny-outline"
          line1="Smart"
          line2="Reminders"
        />

        <Feature
          icon="scan-outline"
          line1="AI Doc"
          line2="Scanning"
        />

        <Feature
          icon="briefcase-outline"
          line1="Unified"
          line2="Timeline"
        />

      </View>

    </View>
  );
}


function Feature({
  icon,
  line1,
  line2,
}) {
  return (
    <View style={styles.featureItem}>

      <View style={styles.featureCircle}>

        <Ionicons
          name={icon}
          size={24}
          color={PURPLE}
        />

      </View>

      <Text style={styles.featureText}>
        {line1}
      </Text>

      <Text style={styles.featureText}>
        {line2}
      </Text>

    </View>
  );
}


/* =====================================================
   SLIDE 3
===================================================== */

function SlideThree() {
  return (
    <View style={styles.slideFrame}>

      <View style={styles.slideThreeGlow} />


      {/* LESS CHAOS */}

      <View style={styles.lessChaos}>

        <Text style={styles.annotationText}>
          Less chaos.
        </Text>

        <View
          style={styles.annotationLineLeft}
        />

      </View>


      {/* MORE CONTROL */}

      <View style={styles.moreControl}>

        <Text style={styles.annotationText}>
          More control.
        </Text>

        <View
          style={styles.annotationLineRight}
        />

      </View>


      {/* BILLS */}

      <View
        style={[
          styles.tag,
          styles.tagBills,
        ]}
      >
        <Text style={styles.tagText}>
          Bills?
        </Text>
      </View>


      {/* GROCERY */}

      <View
        style={[
          styles.tag,
          styles.tagGrocery,
        ]}
      >
        <Text style={styles.tagText}>
          Grocery?
        </Text>
      </View>


      {/* WARRANTY */}

      <View
        style={[
          styles.tag,
          styles.tagWarranty,
        ]}
      >
        <Text style={styles.tagText}>
          Warranty?
        </Text>
      </View>


      {/* CHECK
          MOVED LEFT ONLY
      */}

      <View
        style={[
          styles.checkCircle,
          {
            right: width * 0.40,
          },
        ]}
      >

        <Ionicons
          name="checkmark"
          size={22}
          color="#FFFFFF"
        />

      </View>


      {/* PERSON */}

      <View style={styles.personViewport}>

        <Image
          source={require("../../assets/onboarding-person.png")}
          style={styles.personImage}
          resizeMode="contain"
        />

      </View>


      {/* DESCRIPTION */}

      <View style={styles.organizeCard}>

        <Text style={styles.organizeText}>
          Start organizing
        </Text>

        <Text style={styles.organizeText}>
          your digital + real life ✨
        </Text>

      </View>

    </View>
  );
}


/* =====================================================
   YOUR EXISTING STYLES
   KEPT AS-IS
===================================================== */

const styles = StyleSheet.create({

  root: {
    flex: 1,
    backgroundColor: BACKGROUND,
    overflow: "hidden",
  },


  /* =================================================
     BACKGROUND
  ================================================= */

  topBlob: {
    position: "absolute",

    width: width * 0.62,
    height: width * 0.47,

    left: -width * 0.20,
    top: -width * 0.17,

    backgroundColor:
      "rgba(138,116,255,0.45)",

    borderBottomRightRadius: width,

    zIndex: 0,
  },

  topBlobSoft: {
    position: "absolute",

    width: width * 0.43,
    height: width * 0.31,

    left: -width * 0.09,
    top: -width * 0.08,

    backgroundColor:
      "rgba(190,173,255,0.38)",

    borderBottomRightRadius: width,
  },

  bottomBlob: {
    position: "absolute",

    width: width * 0.58,
    height: width * 0.42,

    right: -width * 0.20,
    bottom: -width * 0.15,

    backgroundColor:
      "rgba(140,116,255,0.30)",

    borderTopLeftRadius: width,
  },


  /* =================================================
     TITLE
  ================================================= */

  titleArea: {
    position: "absolute",

    top: 0,
    left: 0,
    right: 0,

    height: height * 0.25,

    zIndex: 30,
  },

  titleBlock: {
    position: "absolute",

    left: 43,

    top: 125,

    maxWidth: width - 105,
  },

  title: {
    fontSize: 31,

    lineHeight: 34,

    fontWeight: "800",

    color: BLACK,

    letterSpacing: -1.15,
  },

  purpleTitle: {
    fontSize: 31,

    lineHeight: 34,

    fontWeight: "800",

    color: PURPLE,

    fontStyle: "italic",

    letterSpacing: -1.15,
  },


  /* =================================================
     SLIDE 1 TITLE
  ================================================= */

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

    height: 3,

    bottom: -2,

    borderRadius: 10,

    backgroundColor: PURPLE,

    transform: [
      {
        rotate: "-1.4deg",
      },
    ],
  },


  /* =================================================
     SLIDE 2 TITLE
  ================================================= */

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
    right: -7,

    top: -5,
    bottom: -5,

    borderWidth: 2.5,

    borderColor: PURPLE,

    borderRadius: 999,

    transform: [
      {
        rotate: "-5deg",
      },
    ],
  },


  /* =================================================
     SLIDE 3 TITLE
  ================================================= */

  slideThreeLine: {
    position: "relative",

    alignSelf: "flex-start",
  },

  tinyAccentOne: {
    position: "absolute",

    width: 20,
    height: 2,

    right: -25,
    top: 2,

    backgroundColor: PURPLE,

    transform: [
      {
        rotate: "-32deg",
      },
    ],
  },

  tinyAccentTwo: {
    position: "absolute",

    width: 15,
    height: 2,

    right: -18,
    top: 12,

    backgroundColor: PURPLE,

    transform: [
      {
        rotate: "25deg",
      },
    ],
  },


  /* =================================================
     FIXED SKIP
  ================================================= */

  skipButton: {
    position: "absolute",

    right: 23,
    top: 48,

    zIndex: 100,

    paddingHorizontal: 7,
    paddingVertical: 6,
  },

  skipText: {
    fontSize: 14,

    fontWeight: "600",

    color: "#15151B",
  },


  /* =================================================
     HERO
  ================================================= */

  heroArea: {
    position: "absolute",

    left: 0,
    right: 0,

    top: height * 0.25,

    bottom: height * 0.18,

    zIndex: 5,
  },

  page: {
    width,
    flex: 1,

    // CHANGE:
    // Needed so heroArea can be positioned
    // relative to each individual slide.
    position: "relative",
  },

  slideFrame: {
    flex: 1,

    position: "relative",

    overflow: "hidden",
  },


  /* =================================================
     SLIDE 1
  ================================================= */

  slideOneGlow: {
    position: "absolute",

    width: width * 1.05,
    height: width * 1.05,

    left: -(width * 0.025),

    top: 20,

    borderRadius: width,

    backgroundColor:
      "rgba(235,230,255,0.78)",
  },

  card: {
    position: "absolute",

    height: 76,

    borderRadius: 21,

    backgroundColor:
      "rgba(255,255,255,0.88)",

    borderWidth: 1,

    borderColor:
      "rgba(255,255,255,0.96)",

    flexDirection: "row",

    alignItems: "center",

    paddingHorizontal: 13,

    shadowColor: "#6E5BA4",

    shadowOffset: {
      width: 0,
      height: 6,
    },

    shadowOpacity: 0.13,

    shadowRadius: 14,

    elevation: 5,
  },

  amazonCard: {
    width: width * 0.56,

    left: width * 0.12,

    top: 50,

    transform: [
      {
        rotate: "-2deg",
      },
    ],
  },

  netflixCard: {
    width: width * 0.57,

    left: width * 0.08,

    top: 140,

    transform: [
      {
        rotate: "-1deg",
      },
    ],
  },

  electricityCard: {
    width: width * 0.61,

    left: width * 0.19,

    top: 235,

    transform: [
      {
        rotate: "1deg",
      },
    ],
  },

  logoIcon: {
    width: 45,
    height: 45,

    borderRadius: 14,

    alignItems: "center",
    justifyContent: "center",

    marginRight: 11,
  },

  amazonIcon: {
    backgroundColor: "#FFB900",
  },

  netflixIcon: {
    backgroundColor: "#07070A",
  },

  billIcon: {
    backgroundColor: "#FF5948",
  },

  amazonLetter: {
    color: "#111111",

    fontSize: 31,

    fontWeight: "800",
  },

  netflixLetter: {
    color: "#E50914",

    fontSize: 29,

    fontWeight: "800",
  },

  cardTitle: {
    color: "#18171C",

    fontSize: 14,

    lineHeight: 18,

    fontWeight: "800",
  },

  cardSub: {
    color: "#6D6877",

    fontSize: 12,

    lineHeight: 16,

    fontWeight: "500",

    marginTop: 1,
  },

  cardMeta: {
    color: "#7A7582",

    fontSize: 11,

    lineHeight: 15,

    fontWeight: "500",
  },

  netflixSub: {
    color: "#825096",
  },

  dueToday: {
    color: "#EA574C",

    fontSize: 12,

    lineHeight: 16,

    fontWeight: "700",

    marginTop: 2,
  },

  airpods: {
    position: "absolute",

    width: width * 0.30,
    height: width * 0.30,

    right: width * 0.06,

    top: 126,

    transform: [
      {
        rotate: "-7deg",
      },
    ],

    zIndex: 8,
  },

  leftScribble: {
    position: "absolute",

    width: 34,
    height: 18,

    left: 22,
    top: 228,

    borderLeftWidth: 1.7,
    borderBottomWidth: 1.7,

    borderColor: "#16151C",

    borderBottomLeftRadius: 20,

    transform: [
      {
        rotate: "-20deg",
      },
    ],
  },

  rightScribble: {
    position: "absolute",

    width: 34,
    height: 18,

    right: 20,
    top: 222,

    borderRightWidth: 2,
    borderBottomWidth: 2,

    borderColor: PURPLE,

    borderBottomRightRadius: 20,

    transform: [
      {
        rotate: "15deg",
      },
    ],
  },


  /* =================================================
     CATEGORY CHIPS
  ================================================= */

  categories: {
    position: "absolute",

    left: 0,
    right: 0,

    bottom: 7,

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
    minWidth: 0,

    height: 36,

    paddingHorizontal: 12,

    marginHorizontal: 4,

    borderRadius: 20,

    backgroundColor:
      "rgba(255,255,255,0.78)",

    borderWidth: 1,

    borderColor:
      "rgba(255,255,255,0.94)",

    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    shadowColor: "#66548D",

    shadowOpacity: 0.06,

    shadowRadius: 6,

    shadowOffset: {
      width: 0,
      height: 3,
    },

    elevation: 1,
  },

  chipDot: {
    width: 4,
    height: 4,

    borderRadius: 4,

    backgroundColor: PURPLE,

    marginRight: 5,
  },

  chipText: {
    color: "#595365",

    fontSize: 11,

    fontWeight: "600",

    includeFontPadding: false,
  },


  /* =================================================
     SLIDE 2
  ================================================= */

  phoneGlowOuter: {
    position: "absolute",

    width: width * 0.94,
    height: width * 0.94,

    left: width * 0.03,

    top: 24,

    borderRadius: width,

    backgroundColor:
      "rgba(231,224,255,0.72)",
  },

  phoneGlowInner: {
    position: "absolute",

    width: width * 0.75,
    height: width * 0.75,

    left: width * 0.125,

    top: 70,

    borderRadius: width,

    backgroundColor:
      "rgba(210,198,255,0.48)",
  },

  phoneViewport: {
    position: "absolute",

    width: width * 0.55,

    height: 320,

    left: width * 0.225,

    top: 28,

    overflow: "hidden",

    borderRadius: 42,

    alignItems: "center",
  },

  phoneImage: {
    width: width * 0.62,

    height: 450,

    marginTop: -4,
  },

  notificationCard: {
    position: "absolute",

    left: width * 0.055,
    right: width * 0.055,

    top: 180,

    minHeight: 78,

    borderRadius: 20,

    backgroundColor:
      "rgba(255,255,255,0.89)",

    borderWidth: 1,

    borderColor:
      "rgba(255,255,255,0.96)",

    flexDirection: "row",

    alignItems: "center",

    paddingHorizontal: 12,

    zIndex: 10,

    shadowColor: "#67569E",

    shadowOpacity: 0.12,

    shadowRadius: 14,

    shadowOffset: {
      width: 0,
      height: 7,
    },

    elevation: 5,
  },

  netflixIconSmall: {
    backgroundColor: "#08080A",

    width: 38,
    height: 38,

    borderRadius: 11,

    marginRight: 10,
  },

  netflixLetterSmall: {
    color: "#E50914",

    fontSize: 25,

    fontWeight: "800",
  },

  notificationTextWrap: {
    flex: 1,
  },

  notificationHeader: {
    color: "#17161B",

    fontSize: 12,

    fontWeight: "800",

    marginBottom: 2,
  },

  notificationBody: {
    color: "#18171D",

    fontSize: 12,

    lineHeight: 15,

    fontWeight: "700",
  },

  notificationNow: {
    color: "#7D7784",

    fontSize: 11,

    alignSelf: "flex-start",

    marginTop: 2,
  },

  featuresRow: {
    position: "absolute",

    left: 10,
    right: 10,

    bottom: 3,

    flexDirection: "row",

    justifyContent: "space-around",
  },

  featureItem: {
    width: width * 0.27,

    alignItems: "center",
  },

  featureCircle: {
    width: 56,
    height: 56,

    borderRadius: 28,

    alignItems: "center",
    justifyContent: "center",

    backgroundColor:
      "rgba(255,255,255,0.9)",

    borderWidth: 1,

    borderColor:
      "rgba(255,255,255,0.96)",

    shadowColor: "#6E5AA5",

    shadowOpacity: 0.09,

    shadowRadius: 10,

    shadowOffset: {
      width: 0,
      height: 5,
    },

    elevation: 4,

    marginBottom: 6,
  },

  featureText: {
    color: "#36323F",

    fontSize: 11,

    lineHeight: 15,

    fontWeight: "600",

    textAlign: "center",
  },


  /* =================================================
     SLIDE 3
  ================================================= */

  slideThreeGlow: {
    position: "absolute",

    width: width * 1.03,
    height: width * 0.90,

    left: -(width * 0.015),

    top: 50,

    borderRadius: width,

    backgroundColor:
      "rgba(238,233,255,0.75)",
  },

  lessChaos: {
    position: "absolute",

    left: 40,

    top: 70,
  },

  moreControl: {
    position: "absolute",

    right: 40,

    top: 70,

    alignItems: "flex-end",
  },

  annotationText: {
    color: "#17151D",

    fontSize: 16,

    fontWeight: "600",
  },

  annotationLineLeft: {
    width: 94,

    height: 2.5,

    borderRadius: 10,

    backgroundColor: PURPLE,

    marginTop: 4,

    transform: [
      {
        rotate: "-3deg",
      },
    ],
  },

  annotationLineRight: {
    width: 94,

    height: 2.5,

    borderRadius: 10,

    backgroundColor: PURPLE,

    marginTop: 4,

    transform: [
      {
        rotate: "2deg",
      },
    ],
  },

  tag: {
    position: "absolute",

    paddingHorizontal: 8,

    paddingVertical: 5,

    borderWidth: 1.5,

    borderColor: "#8061D5",

    borderRadius: 5,

    backgroundColor:
      "rgba(255,255,255,0.14)",
  },

  tagText: {
    color: "#483A7C",

    fontSize: 11,

    fontWeight: "600",
  },

  tagBills: {
    left: width * 0.40,

    top: 122,

    transform: [
      {
        rotate: "-7deg",
      },
    ],
  },

  tagGrocery: {
    left: width * 0.10,

    top: 160,

    transform: [
      {
        rotate: "-10deg",
      },
    ],
  },

  tagWarranty: {
    right: width * 0.08,

    top: 166,

    transform: [
      {
        rotate: "7deg",
      },
    ],
  },

  checkCircle: {
    position: "absolute",

    width: 46,
    height: 46,

    borderRadius: 23,

    backgroundColor: PURPLE,

    // MOVED LEFT
    right: width * 0.40,

    top: 173,

    alignItems: "center",

    justifyContent: "center",

    shadowColor: PURPLE,

    shadowOpacity: 0.22,

    shadowRadius: 12,

    shadowOffset: {
      width: 0,
      height: 5,
    },

    elevation: 5,

    zIndex: 8,
  },

  personViewport: {
    position: "absolute",

    left: 8,
    right: 8,

    top: 112,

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

    left: 28,
    right: 28,

    bottom: 0,

    minHeight: 76,

    borderRadius: 23,

    alignItems: "center",

    justifyContent: "center",

    backgroundColor:
      "rgba(255,255,255,0.66)",

    borderWidth: 1,

    borderColor:
      "rgba(255,255,255,0.95)",

    shadowColor: "#705DA3",

    shadowOpacity: 0.07,

    shadowRadius: 12,

    shadowOffset: {
      width: 0,
      height: 5,
    },
  },

  organizeText: {
    color: "#282431",

    fontSize: 15,

    lineHeight: 20,

    fontWeight: "700",

    textAlign: "center",
  },


  /* =================================================
     FOOTER
  ================================================= */

  bottomWrap: {
    position: "absolute",

    left: 0,
    right: 0,

    bottom: 16,

    alignItems: "center",

    zIndex: 40,
  },

  pagination: {
    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    marginBottom: 10,

    columnGap: 6,
  },

  dot: {
    width: 7,
    height: 7,

    borderRadius: 4,
  },

  dotInactive: {
    backgroundColor: "#B8ADD2",
  },

  dotActive: {
    width: 27,

    backgroundColor: "#74628E",

    borderRadius: 7,
  },

  primaryButton: {
    width: width - 50,

    height: 58,

    borderRadius: 30,

    backgroundColor: "#171720",

    flexDirection: "row",

    alignItems: "center",

    justifyContent: "center",

    columnGap: 13,

    shadowColor: "#000",

    shadowOpacity: 0.13,

    shadowRadius: 12,

    shadowOffset: {
      width: 0,
      height: 6,
    },

    elevation: 6,
  },

  primaryButtonText: {
    color: "#FFFFFF",

    fontSize: 16,

    fontWeight: "700",
  },

  primaryArrow: {
    color: "#FFFFFF",

    fontSize: 25,

    fontWeight: "300",

    marginTop: -2,
  },

});