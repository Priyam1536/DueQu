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
  const scale = useRef(new Animated.Value(0.98)).current;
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
    backgroundColor: "#F8F7FF",
    overflow: "hidden",
  },
  topBlob: {
    position: "absolute",
    width: width * 0.56,
    height: width * 0.46,
    left: -width * 0.18,
    top: -width * 0.17,
    borderBottomRightRadius: width,
    backgroundColor: "rgba(138,116,255,0.50)",
  },
  topBlobSoft: {
    position: "absolute",
    width: width * 0.42,
    height: width * 0.30,
    left: -width * 0.08,
    top: -width * 0.07,
    borderBottomRightRadius: width,
    backgroundColor: "rgba(187,169,255,0.45)",
  },
  bottomBlob: {
    position: "absolute",
    width: width * 0.60,
    height: width * 0.44,
    right: -width * 0.20,
    bottom: -width * 0.16,
    borderTopLeftRadius: width,
    backgroundColor: "rgba(141,117,255,0.35)",
  },
  center: {
    position: "absolute",
    left: 0,
    right: 0,
    top: "35%",
    alignItems: "center",
  },
  logo: {
    color: "#11131D",
    fontSize: 52,
    fontWeight: "900",
    letterSpacing: -2.5,
    lineHeight: 58,
  },
  logoAccent: {
    color: "#5C43E8",
  },
  tagline: {
    marginTop: 8,
    color: "#1F1D2B",
    fontSize: 29,
    lineHeight: 34,
    fontStyle: "italic",
    fontWeight: "500",
    letterSpacing: -0.6,
  },
  taglineUnderline: {
    width: 212,
    height: 4,
    borderRadius: 10,
    marginTop: 5,
    backgroundColor: "#B790FF",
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
    color: "#2C2848",
    fontSize: 15,
    lineHeight: 23,
    fontWeight: "500",
  },
  loader: {
    marginTop: 26,
    width: 18,
    height: 18,
    borderRadius: 99,
    borderWidth: 2,
    borderColor: "#7252F6",
    borderRightColor: "transparent",
    borderBottomColor: "transparent",
  },
});