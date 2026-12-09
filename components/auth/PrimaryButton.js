import React from "react";
import {
  Pressable,
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { authTokens } from "../../theme/authTokens";

export default function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  style,
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.primaryBtn,
        { opacity: pressed || loading || disabled ? 0.9 : 1 },
        style,
      ]}
      onPress={onPress}
      disabled={loading || disabled}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: loading || disabled }}
    >
      {loading ? (
        <ActivityIndicator color={authTokens.colors.primaryButtonText} size="small" />
      ) : (
        <View style={styles.content}>
          <Text style={styles.btnText}>{title}</Text>
          <Ionicons
            name="arrow-forward"
            size={18}
            color={authTokens.colors.primaryButtonText}
            style={styles.arrowIcon}
          />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primaryBtn: {
    width: "100%",
    height: authTokens.dimensions.primaryButtonHeight,
    borderRadius: authTokens.dimensions.primaryButtonRadius,
    backgroundColor: authTokens.colors.primaryButtonBg,
    alignItems: "center",
    justifyContent: "center",
    ...authTokens.shadows.primaryBtn,
  },
  content: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  btnText: {
    color: authTokens.colors.primaryButtonText,
    fontSize: authTokens.typography.primaryBtnTextSize,
    fontWeight: "500",
    letterSpacing: 0.2,
  },
  arrowIcon: {
    marginLeft: 10,
  },
});
