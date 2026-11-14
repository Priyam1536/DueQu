import React, { useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Dimensions,
  Easing,
  Image,
  useWindowDimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';

// Exact asset from Figma Make export (public/lifeos-mascot.png)
const MASCOT_IMAGE = require('../assets/lifeos-mascot.png');

// Figma Reference: 120 Deterministic Stars
const STAR_COLORS = ['#f8fbff', '#dbeeff', '#c9fff7'];

function generateStars() {
  return Array.from({ length: 120 }, (_, index) => {
    const seed = index + 11;
    const x = (seed * 47.31) % 100;
    const y = (seed * seed * 9.73) % 100;
    const size =
      index % 23 === 0
        ? 4
        : index % 11 === 0
        ? 2.8
        : index % 5 === 0
        ? 2
        : 1.1 + (seed % 3) * 0.25;
    const opacity = 0.48 + ((seed * 13) % 47) / 100;
    const color = STAR_COLORS[index % STAR_COLORS.length];
    const isGlow = size > 3;
    const channel = index % 8; // 8 native oscillation channels

    return { index, x, y, size, opacity, color, isGlow, channel };
  });
}

const STARS = generateStars();

export default function SplashScreen({ onFinish }) {
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  // Load exact Figma font family: Syne 800 (ExtraBold)
  const [fontsLoaded] = useFonts({
    'Syne-ExtraBold': require('../assets/fonts/Syne-ExtraBold.ttf'),
  });

  // Full physical screen dimensions to prevent Android Yoga container collapsing
  const windowDims = useWindowDimensions();
  const screenDims = Dimensions.get('screen');
  const width = Math.round(
    Math.max(windowDims.width || 0, screenDims.width || 0, Dimensions.get('window').width || 0, 360)
  );
  const height = Math.round(
    Math.max(windowDims.height || 0, screenDims.height || 0, Dimensions.get('window').height || 0, 800)
  );

  // Figma CSS responsive sizing:
  // width: 116vw; max-width: 76svh; min-width: 108%; aspect-ratio: 1387 / 1134;
  // bottom: -2svh; left: 51.25%; transform: translate(-50%, ...)
  const rawMascotWidth = Math.min(width * 1.16, height * 0.76);
  const mascotWidth = Math.round(Math.max(rawMascotWidth, width * 1.08));
  const mascotHeight = Math.round(mascotWidth * (1134 / 1387));
  const MASCOT_HEIGHT = mascotHeight;
  const mascotLeft = Math.round(width * 0.5125 - mascotWidth / 2);
  const mascotBottom = Math.round(-height * 0.02); // -2svh

  // Typography scaling matching Figma clamp(2.35rem, 12vw, 5.4rem)
  const wordmarkFontSize = Math.round(Math.min(Math.max(width * 0.12, 42), 62));
  const wordmarkLetterSpacing = Math.round(wordmarkFontSize * 0.075);

  // 1. Starfield Arrival (0.00s -> 0.55s)
  const starfieldOpacity = useRef(new Animated.Value(0)).current;

  // 8 Independent Native Driver Oscillators for 120 Stars Twinkling (60fps on Android)
  const osc0 = useRef(new Animated.Value(0.40)).current;
  const osc1 = useRef(new Animated.Value(0.75)).current;
  const osc2 = useRef(new Animated.Value(0.35)).current;
  const osc3 = useRef(new Animated.Value(0.90)).current;
  const osc4 = useRef(new Animated.Value(0.50)).current;
  const osc5 = useRef(new Animated.Value(0.85)).current;
  const osc6 = useRef(new Animated.Value(0.30)).current;
  const osc7 = useRef(new Animated.Value(0.65)).current;

  // 2. Wordmark Animated Values
  const wordmarkOpacity = useRef(new Animated.Value(0)).current;
  const wordmarkScale = useRef(new Animated.Value(0.96)).current;

  // 3. Mascot Translation (Relative to resting position at translateY = 0)
  const mascotTranslateY = useRef(new Animated.Value(MASCOT_HEIGHT * 1.05)).current;

  // 4. Scene Departure & Full-Screen Blur (Total duration: 3.0 seconds)
  const sceneOpacity = useRef(new Animated.Value(1)).current;
  const sceneScale = useRef(new Animated.Value(1.0)).current;
  const departureBlurOpacity = useRef(new Animated.Value(0)).current;

  // Star groups split across 8 native oscillation channels
  const groupedStars = useMemo(() => {
    return Array.from({ length: 8 }, (_, i) => STARS.filter((s) => s.channel === i));
  }, []);

  useEffect(() => {
    // Reset all animated values to guaranteed initial states
    sceneOpacity.setValue(1);
    sceneScale.setValue(1.0);
    departureBlurOpacity.setValue(0);
    starfieldOpacity.setValue(0);
    wordmarkOpacity.setValue(0);
    wordmarkScale.setValue(0.96);
    mascotTranslateY.setValue(MASCOT_HEIGHT * 1.05);

    // 1. Native Twinkling loops across the 8 channels
    const oscConfigs = [
      { val: osc0, dur: 1400, min: 0.35, max: 1.0 },
      { val: osc1, dur: 2100, min: 0.45, max: 0.95 },
      { val: osc2, dur: 1750, min: 0.30, max: 1.0 },
      { val: osc3, dur: 2400, min: 0.40, max: 0.90 },
      { val: osc4, dur: 1900, min: 0.35, max: 1.0 },
      { val: osc5, dur: 2600, min: 0.45, max: 0.95 },
      { val: osc6, dur: 1650, min: 0.30, max: 1.0 },
      { val: osc7, dur: 2250, min: 0.40, max: 0.90 },
    ];

    const loops = oscConfigs.map(({ val, dur, min, max }) => {
      val.setValue(min);
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: max,
            duration: dur / 2,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: min,
            duration: dur / 2,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
      return loop;
    });

    // 2. Starfield Arrival (Figma: starfield-arrival 0.55s ease-out forwards)
    Animated.timing(starfieldOpacity, {
      toValue: 1,
      duration: 550,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    // 3. Wordmark Timeline (Figma: wordmark-timeline 2.7s ease both)
    // 0% -> 22% (0ms to 594ms): Fade in & scale to 1.0
    Animated.parallel([
      Animated.timing(wordmarkOpacity, {
        toValue: 1,
        duration: 594,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(wordmarkScale, {
        toValue: 1,
        duration: 594,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // 96.3% -> 100% of 2.7s (2600ms to 2700ms): Fade out
    const wordmarkFadeTimer = setTimeout(() => {
      Animated.timing(wordmarkOpacity, {
        toValue: 0,
        duration: 100,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }, 2600);

    // 4. Mascot Timeline (Figma: mascot-timeline 3s cubic-bezier(0.2, 0.78, 0.24, 1) both)
    // 0% - 19.5% (0ms - 585ms): Hidden at 105% below screen
    // 46.0% (1380ms): Peaks at -1.8% overshoot
    // 52.2% (1566ms): Dips to +0.8% settle bounce
    // 58.0% - 69.5% (1740ms - 2085ms): Holds at 0.0% rest underneath LIFEOS logo
    // 82.6% - 100% (2478ms - 3000ms): Descends to 108% below screen
    const mascotTimer = setTimeout(() => {
      Animated.sequence([
        // Step A: Rise from 105% to -1.8% overshoot (585ms to 1380ms = 795ms)
        Animated.timing(mascotTranslateY, {
          toValue: -MASCOT_HEIGHT * 0.018,
          duration: 795,
          easing: Easing.bezier(0.2, 0.78, 0.24, 1.0),
          useNativeDriver: true,
        }),
        // Step B: Dip from -1.8% to +0.8% (1380ms to 1566ms = 186ms)
        Animated.timing(mascotTranslateY, {
          toValue: MASCOT_HEIGHT * 0.008,
          duration: 186,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        // Step C: Settle from +0.8% to 0.0% (1566ms to 1740ms = 174ms)
        Animated.timing(mascotTranslateY, {
          toValue: 0,
          duration: 174,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        // Step D: Delay at rest (1740ms to 2085ms = 345ms)
        Animated.delay(345),
        // Step E: Descent to 108% below screen (2085ms to 2478ms = 393ms)
        Animated.timing(mascotTranslateY, {
          toValue: MASCOT_HEIGHT * 1.08,
          duration: 393,
          easing: Easing.bezier(0.2, 0.78, 0.24, 1.0),
          useNativeDriver: true,
        }),
      ]).start();
    }, 585);

    // 5. Scene Departure & Full-Screen Blur (Figma: scene-departure 3s linear both)
    // 0% - 89.1% (0ms - 2673ms): hold (opacity 1, blur 0, scale 1.0)
    // 89.1% - 100% (2673ms - 3000ms = 327ms duration): opacity 1 -> 0, scale 1 -> 1.025, blur fades in
    const departureTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(sceneOpacity, {
          toValue: 0,
          duration: 327,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(sceneScale, {
          toValue: 1.025,
          duration: 327,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(departureBlurOpacity, {
          toValue: 1,
          duration: 327,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }, 2673);

    // 6. Complete at exactly 3.000 seconds
    const finishTimer = setTimeout(() => {
      onFinishRef.current?.();
    }, 3000);

    return () => {
      clearTimeout(wordmarkFadeTimer);
      clearTimeout(mascotTimer);
      clearTimeout(departureTimer);
      clearTimeout(finishTimer);
      loops.forEach((l) => l.stop());
    };
  }, [MASCOT_HEIGHT]);

  const oscMap = useMemo(
    () => [osc0, osc1, osc2, osc3, osc4, osc5, osc6, osc7],
    [osc0, osc1, osc2, osc3, osc4, osc5, osc6, osc7]
  );

  return (
    <View style={[styles.viewport, { width, height }]}>
      <StatusBar style="light" backgroundColor="#06172d" translucent />

      {/* Figma .app-reveal layer (smoothly revealed underneath departing scene) */}
      <View style={[styles.fullFill, { width, height }]} pointerEvents="none">
        <LinearGradient
          colors={['#06172d', '#071b35', '#06172d']}
          style={[styles.fullFill, { width, height }]}
        />
      </View>

      {/* Figma .splash-scene layer (3.000s departure animation) */}
      <Animated.View
        style={[
          styles.sceneContainer,
          {
            width,
            height,
            opacity: sceneOpacity,
            transform: [{ scale: sceneScale }],
          },
        ]}
      >
        {/* Background Layer: Exact Figma Linear Gradient (#081f3d -> #071b35 -> #05162c) */}
        <LinearGradient
          colors={['#081f3d', '#071b35', '#05162c']}
          locations={[0, 0.48, 1.0]}
          start={{ x: 0.12, y: 0 }}
          end={{ x: 0.88, y: 1 }}
          style={[styles.fullFill, { width, height }]}
          pointerEvents="none"
        />

        {/* 
          Starfield Layer: Exactly 120 Stars from Figma seed formula
          Mapped across the entire physical display height and twinkling in 8 channels
        */}
        <Animated.View
          style={[
            styles.starfieldLayer,
            { width, height, opacity: starfieldOpacity },
          ]}
          pointerEvents="none"
        >
          {groupedStars.map((groupStars, groupIndex) => {
            const osc = oscMap[groupIndex];
            return (
              <Animated.View
                key={`group-${groupIndex}`}
                style={[styles.fullFill, { width, height, opacity: osc }]}
                pointerEvents="none"
              >
                {groupStars.map((star) => (
                  <View
                    key={star.index}
                    style={[
                      styles.star,
                      {
                        left: Math.round((star.x / 100) * width),
                        top: Math.round((star.y / 100) * height),
                        width: star.size,
                        height: star.size,
                        borderRadius: star.size / 2,
                        backgroundColor: star.color,
                        opacity: star.opacity,
                      },
                    ]}
                  >
                    {star.isGlow && (
                      <View
                        style={[
                          styles.starGlow,
                          {
                            width: star.size * 3,
                            height: star.size * 3,
                            borderRadius: (star.size * 3) / 2,
                            left: -star.size,
                            top: -star.size,
                            backgroundColor: star.color,
                          },
                        ]}
                      />
                    )}
                  </View>
                ))}
              </Animated.View>
            );
          })}
        </Animated.View>

        {/* 
          Mascot Layer:
          .mascot-clip > .mascot-layer > img
          Oversized (116vw), edge-to-edge cropped, exact Figma keyframes
        */}
        <View style={[styles.mascotClip, { width, height }]} pointerEvents="none">
          <Animated.View
            style={[
              styles.mascotLayer,
              {
                width: mascotWidth,
                height: mascotHeight,
                left: mascotLeft,
                bottom: mascotBottom,
                transform: [{ translateY: mascotTranslateY }],
              },
            ]}
          >
            <Image
              source={MASCOT_IMAGE}
              style={{
                width: mascotWidth,
                height: mascotHeight,
              }}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        {/* 
          Wordmark Layer:
          .wordmark-layer > h1.wordmark
          Position: Exact visual centre of the entire screen
          Typography: Syne 800 ExtraBold
        */}
        <View style={[styles.wordmarkLayer, { width, height }]} pointerEvents="none">
          <Animated.View
            style={[
              styles.wordmarkCenter,
              {
                opacity: wordmarkOpacity,
                transform: [{ scale: wordmarkScale }],
              },
            ]}
          >
            <Text
              style={[
                styles.wordmarkText,
                {
                  fontSize: wordmarkFontSize,
                  letterSpacing: wordmarkLetterSpacing,
                  fontFamily: fontsLoaded ? 'Syne-ExtraBold' : 'System',
                },
              ]}
            >
              LIFEOS
            </Text>
          </Animated.View>
        </View>

        {/* 
          Figma Full-Screen Blur Departure Layer:
          Smoothly blurs the entire scene (stars, logo, gradients) from 2.673s to 3.000s
        */}
        <Animated.View
          style={[
            styles.fullFill,
            {
              width,
              height,
              opacity: departureBlurOpacity,
            },
          ]}
          pointerEvents="none"
        >
          <BlurView
            intensity={45}
            tint="dark"
            style={[styles.fullFill, { width, height }]}
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#06172d',
    overflow: 'hidden',
  },
  sceneContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
    zIndex: 1,
  },
  fullFill: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  starfieldLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 2,
  },
  star: {
    position: 'absolute',
  },
  starGlow: {
    position: 'absolute',
    opacity: 0.35,
  },
  mascotClip: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
    zIndex: 5,
  },
  mascotLayer: {
    position: 'absolute',
  },
  wordmarkLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  wordmarkCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  wordmarkText: {
    color: '#f8f3e8',
    fontWeight: '800',
    textTransform: 'uppercase',
    textShadowColor: 'rgba(0, 7, 19, 0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 18,
  },
});
