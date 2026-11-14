import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";

const { width } = Dimensions.get("window");

export default function SplashScreen({ onFinish }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.96)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 700,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 950,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    const timeout = setTimeout(() => {
      onFinish?.();
    }, 2800);

    return () => {
      clearTimeout(timeout);
    };
  }, [onFinish, opacity, scale, spin]);

  const loaderRotation = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={styles.container}>
      {/* Cohesive Ambient Canvas */}
      <View style={styles.topBlob} />
      <View style={styles.topBlobSoft} />
      <View style={styles.bottomBlob} />

      <Animated.View
        style={[
          styles.center,
          {
            opacity,
            transform: [{ scale }],
          },
        ]}
      >
        <Text style={styles.logo}>
          Life
          <Text style={styles.logoAccent}>OS</Text>
        </Text>

        <Text style={styles.tagline}>Your life, on autopilot.</Text>
        <View style={styles.taglineUnderline} />
      </Animated.View>

      <Animated.View style={[styles.bottomArea, { opacity }]}>
        <Text style={styles.bottomText}>Built for people{"\n"}who forget things.</Text>

        <Animated.View
          style={[
            styles.loader,
            {
              transform: [{ rotate: loaderRotation }],
            },
          ]}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF9FC",
    overflow: "hidden",
  },
  topBlob: {
    position: "absolute",
    width: width * 0.62,
    height: width * 0.52,
    left: -width * 0.20,
    top: -width * 0.18,
    borderBottomRightRadius: width,
    backgroundColor: "rgba(91, 69, 255, 0.20)",
  },
  topBlobSoft: {
    position: "absolute",
    width: width * 0.44,
    height: width * 0.32,
    left: -width * 0.08,
    top: -width * 0.07,
    borderBottomRightRadius: width,
    backgroundColor: "rgba(139, 92, 246, 0.14)",
  },
  bottomBlob: {
    position: "absolute",
    width: width * 0.65,
    height: width * 0.48,
    right: -width * 0.22,
    bottom: -width * 0.16,
    borderTopLeftRadius: width,
    backgroundColor: "rgba(91, 69, 255, 0.16)",
  },
  center: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "35%",
    alignItems: "center",
  },
  logo: {
    color: "#0E0E14",
    fontSize: 54,
    fontWeight: "900",
    letterSpacing: -2.2,
    lineHeight: 60,
  },
  logoAccent: {
    color: "#5B45FF",
  },
  tagline: {
    marginTop: 8,
    color: "#181726",
    fontSize: 27,
    lineHeight: 33,
    fontStyle: "italic",
    fontWeight: "600",
    letterSpacing: -0.5,
  },
  taglineUnderline: {
    width: 216,
    height: 4,
    borderRadius: 8,
    marginTop: 6,
    backgroundColor: "#5B45FF",
    transform: [{ rotate: "-1.8deg" }],
  },
  bottomArea: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 58,
    alignItems: "center",
  },
  bottomText: {
    textAlign: "center",
    color: "#5C586B",
    fontSize: 15,
    lineHeight: 23,
    fontWeight: "500",
  },
  loader: {
    marginTop: 24,
    width: 22,
    height: 22,
    borderRadius: 99,
    borderWidth: 2.5,
    borderColor: "#5B45FF",
    borderRightColor: "transparent",
    borderBottomColor: "transparent",
  },
});
