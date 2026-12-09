import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import CircleButton from "./CircleButton";
import { authTokens } from "../../theme/authTokens";

export default function ScreenHeader({ title, onBack, onHelp }) {
  return (
    <View style={styles.topBar}>
      <CircleButton
        onPress={onBack}
        accessibilityLabel="Go back"
      >
        <Ionicons name="arrow-back" size={20} color={authTokens.colors.circleNavIcon} />
      </CircleButton>

      <Text style={styles.topBarTitle}>{title}</Text>

      <CircleButton
        onPress={onHelp}
        accessibilityLabel="Help and support"
      >
        <Text style={styles.helpText}>?</Text>
      </CircleButton>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    height: 52,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  topBarTitle: {
    fontSize: authTokens.typography.topBarTitleSize,
    fontWeight: authTokens.typography.topBarTitleWeight,
    color: authTokens.colors.circleNavIcon,
    letterSpacing: -0.3,
  },
  helpText: {
    fontSize: 17,
    fontWeight: "500",
    color: authTokens.colors.circleNavIcon,
  },
});
