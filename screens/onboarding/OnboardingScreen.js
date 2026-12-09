import React, { useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Dimensions,
  Image,
  Pressable,
  FlatList,
  Animated,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ONBOARDING_SLIDES } from './onboardingData';

export default function OnboardingScreen({ onFinish }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const currentIndexRef = useRef(0);
  const flatListRef = useRef(null);
  const insets = useSafeAreaInsets();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();

  // Full physical dimensions with fallbacks
  const width = Math.round(windowWidth || Dimensions.get('window').width || 390);
  const height = Math.round(windowHeight || Dimensions.get('window').height || 844);

  // Load exact Figma font: Archivo Black
  const [fontsLoaded] = useFonts({
    'ArchivoBlack-Regular': require('../../assets/fonts/ArchivoBlack-Regular.ttf'),
  });

  const isShortScreen = height < 750;
  const currentSlide = ONBOARDING_SLIDES[currentIndex] || ONBOARDING_SLIDES[0];

  // Continuous scroll tracking for real-time fluid color morphing
  const scrollX = useRef(new Animated.Value(0)).current;

  const finish = useCallback(async () => {
    try {
      await AsyncStorage.setItem('lifeos-figma-onboarding-v1-complete', 'true');
      await AsyncStorage.setItem('lifeos-onboarding-complete', 'true');
      const existingCurr = await AsyncStorage.getItem('@lifeos_default_currency');
      if (!existingCurr) {
        await AsyncStorage.setItem('@lifeos_default_currency', 'INR');
        await AsyncStorage.setItem('@lifeos_default_region', 'IN');
      }
    } catch (e) {
      console.warn('Failed to save onboarding completion state:', e);
    }
    onFinish?.();
  }, [onFinish]);

  const goTo = useCallback(
    (index) => {
      const targetIndex = Math.max(0, Math.min(ONBOARDING_SLIDES.length - 1, index));
      flatListRef.current?.scrollToOffset({
        offset: targetIndex * width,
        animated: true,
      });
      setCurrentIndex(targetIndex);
      currentIndexRef.current = targetIndex;
    },
    [width]
  );

  const handleNext = () => {
    const activeIdx = currentIndexRef.current;
    if (activeIdx < ONBOARDING_SLIDES.length - 1) {
      goTo(activeIdx + 1);
    } else {
      finish();
    }
  };

  const handleSkip = () => {
    if (currentIndexRef.current < ONBOARDING_SLIDES.length - 1) {
      goTo(ONBOARDING_SLIDES.length - 1);
    } else {
      finish();
    }
  };

  const onScroll = Animated.event(
    [{ nativeEvent: { contentOffset: { x: scrollX } } }],
    {
      useNativeDriver: false,
      listener: (event) => {
        const offsetX = event.nativeEvent.contentOffset.x;
        const newIndex = Math.round(offsetX / width);
        if (newIndex >= 0 && newIndex < ONBOARDING_SLIDES.length) {
          currentIndexRef.current = newIndex;
          if (newIndex !== currentIndex) {
            setCurrentIndex(newIndex);
          }
        }
      },
    }
  );

  const onMomentumScrollEnd = (event) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const newIndex = Math.round(offsetX / width);
    if (newIndex >= 0 && newIndex < ONBOARDING_SLIDES.length) {
      currentIndexRef.current = newIndex;
      setCurrentIndex(newIndex);
    }
  };

  const getItemLayout = (_, index) => ({
    length: width,
    offset: width * index,
    index,
  });

  // Continuous interpolations: smooth unified atmosphere across the entire screen
  const inputRange = [0, width, width * 2, width * 3];

  const interpolatedBg = scrollX.interpolate({
    inputRange,
    outputRange: ['#053f43', '#fff2e3', '#7cebcf', '#e5ff18'],
    extrapolate: 'clamp',
  });

  const interpolatedBtnBg = scrollX.interpolate({
    inputRange,
    outputRange: ['#fff2e3', '#073f43', '#073f43', '#073f43'],
    extrapolate: 'clamp',
  });

  const interpolatedBtnTextColor = scrollX.interpolate({
    inputRange,
    outputRange: ['#073b3f', '#fff2e3', '#fff2e3', '#fff2e3'],
    extrapolate: 'clamp',
  });

  const interpolatedSkipColor = scrollX.interpolate({
    inputRange,
    outputRange: ['#fff2e3', '#073b3f', '#073b3f', '#073b3f'],
    extrapolate: 'clamp',
  });

  const nextTextOpacity = scrollX.interpolate({
    inputRange: [0, width * 2, width * 2.4, width * 3],
    outputRange: [1, 1, 0, 0],
    extrapolate: 'clamp',
  });

  const startedTextOpacity = scrollX.interpolate({
    inputRange: [0, width * 2, width * 2.4, width * 3],
    outputRange: [0, 0, 1, 1],
    extrapolate: 'clamp',
  });

  const renderSlide = ({ item }) => {
    // Dynamic responsive typography calculations
    const baseHeadlineSize = Math.round(
      Math.min(Math.max(width * item.headlineSizeRatio, item.headlineSizeMin), item.headlineSizeCap)
    );
    const headlineFontSize = isShortScreen
      ? Math.round(baseHeadlineSize * 0.88)
      : baseHeadlineSize;
    const headlineLineHeight = Math.round(headlineFontSize * 0.85);

    // Responsive artwork sizing: balances between title and bottom button
    const maxArtHeight = height * (isShortScreen ? 0.39 : 0.43);
    const calculatedArtWidth = Math.round(
      Math.min(width * item.artWidthPercent, maxArtHeight * item.imageRatio * 1.05, 500)
    );
    const calculatedArtHeight = Math.round(calculatedArtWidth / item.imageRatio);

    return (
      <View style={[styles.slideContainer, { width, height, backgroundColor: 'transparent' }]}>
        {/* Top Content: Headline & Supporting Copy (lowered slightly per feedback) */}
        <View
          style={[
            styles.copyContainer,
            {
              paddingTop: Math.max(insets.top, 24) + (isShortScreen ? 40 : 52),
            },
          ]}
        >
          {/* Multi-line Punchy Headline */}
          <View style={styles.headlineContainer}>
            {item.headline.map((line, lineIdx) => (
              <Text
                key={lineIdx}
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  styles.headlineText,
                  {
                    color: item.headlineColor,
                    fontSize: headlineFontSize,
                    lineHeight: headlineLineHeight,
                    fontFamily: fontsLoaded ? 'ArchivoBlack-Regular' : 'System',
                  },
                ]}
              >
                {line}
              </Text>
            ))}
          </View>

          {/* Supporting Copy */}
          <Text
            style={[
              styles.supportingText,
              {
                color: item.supportingTextColor,
                fontSize: isShortScreen ? 11 : 12.5,
                lineHeight: isShortScreen ? 15 : 17,
              },
            ]}
          >
            {item.supportingTextParts.map((part, partIdx) => (
              <Text
                key={partIdx}
                style={
                  part.highlight
                    ? [styles.highlightText, { color: item.highlightColor }]
                    : null
                }
              >
                {part.text}
              </Text>
            ))}
          </Text>
        </View>

        {/* Artwork Area: Mascot sits naturally with legs hugging the CTA */}
        <View style={styles.artworkArea}>
          <Image
            source={item.image}
            style={{
              width: calculatedArtWidth,
              height: calculatedArtHeight,
              marginBottom: Math.max(insets.bottom, 16) + 28,
            }}
            resizeMode="contain"
          />
        </View>
      </View>
    );
  };

  return (
    <Animated.View style={[styles.root, { width, height, backgroundColor: interpolatedBg }]}>
      <StatusBar
        style={currentSlide.statusBarStyle}
        backgroundColor="transparent"
        translucent
      />

      {/* Fixed Top-Right Skip Button (smoothly interpolates color, touch-friendly) */}
      <Pressable
        style={({ pressed }) => [
          styles.skipButton,
          {
            top: Math.max(insets.top, 24) + 12,
            opacity: pressed ? 0.6 : 1,
          },
        ]}
        hitSlop={{ top: 16, bottom: 16, left: 20, right: 20 }}
        onPress={handleSkip}
      >
        <Animated.Text
          style={[
            styles.skipText,
            {
              color: interpolatedSkipColor,
              fontFamily: fontsLoaded ? 'ArchivoBlack-Regular' : 'System',
            },
          ]}
        >
          Skip
        </Animated.Text>
      </Pressable>

      {/* Full-Screen Horizontal Paged Slides with Fluid Transitions */}
      <Animated.FlatList
        ref={flatListRef}
        data={ONBOARDING_SLIDES}
        keyExtractor={(item) => item.id}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        decelerationRate="fast"
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={onMomentumScrollEnd}
        getItemLayout={getItemLayout}
        onScrollToIndexFailed={(info) => {
          flatListRef.current?.scrollToOffset({
            offset: info.index * width,
            animated: true,
          });
        }}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={5}
        style={{ width, height }}
      />

      {/* Fixed Primary CTA Button: shifted higher, closer to mascot legs */}
      <Pressable
        style={({ pressed }) => [
          styles.primaryButtonWrapper,
          {
            bottom: Math.max(insets.bottom, 16) + 26,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
        onPress={handleNext}
      >
        <Animated.View
          style={[
            styles.primaryButton,
            {
              backgroundColor: interpolatedBtnBg,
            },
          ]}
        >
          {/* Smooth Cross-fading Label between "Next" and "Let's Get Started" */}
          <Animated.View
            style={[
              styles.buttonTextAbsolute,
              { opacity: nextTextOpacity },
            ]}
          >
            <Animated.Text
              style={[
                styles.primaryButtonText,
                {
                  color: interpolatedBtnTextColor,
                  fontFamily: fontsLoaded ? 'ArchivoBlack-Regular' : 'System',
                },
              ]}
            >
              Next
            </Animated.Text>
          </Animated.View>

          <Animated.View
            style={[
              styles.buttonTextAbsolute,
              { opacity: startedTextOpacity },
            ]}
          >
            <Animated.Text
              style={[
                styles.primaryButtonText,
                {
                  color: interpolatedBtnTextColor,
                  fontFamily: fontsLoaded ? 'ArchivoBlack-Regular' : 'System',
                },
              ]}
            >
              Let's Get Started
            </Animated.Text>
          </Animated.View>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
  },
  slideContainer: {
    flex: 1,
    overflow: 'hidden',
    justifyContent: 'space-between',
    position: 'relative',
  },
  skipButton: {
    position: 'absolute',
    right: 20,
    zIndex: 50,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  skipText: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  copyContainer: {
    paddingHorizontal: 20,
    zIndex: 10,
  },
  headlineContainer: {
    marginBottom: 6,
  },
  headlineText: {
    fontWeight: '900',
    letterSpacing: -1.8,
    textTransform: 'uppercase',
  },
  supportingText: {
    marginTop: 10,
    fontWeight: '600',
    letterSpacing: -0.2,
    maxWidth: 340,
  },
  highlightText: {
    fontWeight: '700',
  },
  artworkArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    zIndex: 5,
  },
  primaryButtonWrapper: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 50,
    zIndex: 50,
  },
  primaryButton: {
    width: '100%',
    height: '100%',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 4,
    position: 'relative',
  },
  buttonTextAbsolute: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
});
