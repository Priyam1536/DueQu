import React from "react";
import {
  View,
  Text,
  Pressable,
  Image,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { authTokens } from "../../theme/authTokens";

const GOOGLE_ICON = require("../../assets/google.png");

export default function SocialAuthButtons({
  onGoogle,
  onApple,
  socialLoading,
  style,
}) {
  const isGoogleLoading = socialLoading === "google";
  const isAppleLoading = socialLoading === "apple";
  const isDisabled = Boolean(socialLoading);

  return (
    <View style={[styles.socialRow, style]}>
      {/* Google Button */}
      <Pressable
        style={({ pressed }) => [
          styles.socialBtn,
          { opacity: pressed || isGoogleLoading ? 0.75 : 1 },
        ]}
        onPress={onGoogle}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
      >
        {isGoogleLoading ? (
          <ActivityIndicator size="small" color={authTokens.colors.textHeading} />
        ) : (
          <View style={styles.socialBtnContent}>
            <Image
              source={GOOGLE_ICON}
              style={styles.googleIcon}
              resizeMode="contain"
            />
            <Text style={styles.socialBtnText}>Google</Text>
          </View>
        )}
      </Pressable>

      {/* Apple Button */}
      <Pressable
        style={({ pressed }) => [
          styles.socialBtn,
          { opacity: pressed || isAppleLoading ? 0.75 : 1 },
        ]}
        onPress={onApple}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel="Continue with Apple"
      >
        {isAppleLoading ? (
          <ActivityIndicator size="small" color={authTokens.colors.textHeading} />
        ) : (
          <View style={styles.socialBtnContent}>
            <Ionicons name="logo-apple" size={20} color="#000000" />
            <Text style={styles.socialBtnText}>Apple</Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  socialRow: {
    flexDirection: "row",
    gap: 10,
  },
  socialBtn: {
    flex: 1,
    height: authTokens.dimensions.socialButtonHeight,
    borderRadius: authTokens.dimensions.socialButtonRadius,
    backgroundColor: authTokens.colors.socialButtonBg,
    borderWidth: 1,
    borderColor: authTokens.colors.socialButtonBorder,
    alignItems: "center",
    justifyContent: "center",
    ...authTokens.shadows.socialBtn,
  },
  socialBtnContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  googleIcon: {
    width: 20,
    height: 20,
  },
  socialBtnText: {
    fontSize: authTokens.typography.socialBtnTextSize,
    fontWeight: "500",
    color: authTokens.colors.socialButtonText,
    marginLeft: 10,
  },
});
