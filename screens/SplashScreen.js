import React, { useEffect } from "react";

import {
  View,
  Text,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { styles } from "../theme/styles";

export default function SplashScreen({ onFinish }) {

  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 1500);

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <LinearGradient
      colors={[
        "#F8F6FF",
        "#EEE9FF",
        "#FFFFFF",
      ]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.splashContainer}
    >

      {/* Decorative background shapes */}

      <View style={styles.splashBlobTop} />

      <View style={styles.splashBlobBottom} />


      {/* Logo */}

      <View style={styles.splashCenter}>

        <View style={styles.splashLogo}>

          <Ionicons
            name="sparkles"
            size={34}
            color="#FFFFFF"
          />

        </View>

        <Text style={styles.splashTitle}>
          Life
          <Text style={styles.splashTitleAccent}>
            OS
          </Text>
        </Text>

        <Text style={styles.splashTagline}>
          Your life, organized.
        </Text>

      </View>


      {/* Bottom text */}

      <Text style={styles.splashBottomText}>
        Remember less. Live more.
      </Text>

    </LinearGradient>
  );
}