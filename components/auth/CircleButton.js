import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { authTokens } from "../../theme/authTokens";

export default function CircleButton({
  onPress,
  children,
  style,
  hitSlop = { top: 12, bottom: 12, left: 12, right: 12 },
  accessibilityLabel,
}) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.circleBtn,
        { opacity: pressed ? 0.75 : 1 },
        style,
      ]}
      hitSlop={hitSlop}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circleBtn: {
    width: authTokens.dimensions.circleNavSize,
    height: authTokens.dimensions.circleNavSize,
    borderRadius: authTokens.dimensions.circleNavRadius,
    backgroundColor: authTokens.colors.circleNavBg,
    borderWidth: 1,
    borderColor: authTokens.colors.circleNavBorder,
    alignItems: "center",
    justifyContent: "center",
    ...authTokens.shadows.circleNav,
  },
});
