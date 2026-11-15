import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { authTokens } from "../../theme/authTokens";

export default function AuthDivider({ text = "or continue with", style }) {
  return (
    <View style={[styles.dividerRow, style]}>
      <View style={styles.dividerLine} />
      <Text style={styles.dividerText}>{text}</Text>
      <View style={styles.dividerLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  dividerRow: {
    height: 51,
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: authTokens.colors.dividerLine,
  },
  dividerText: {
    paddingHorizontal: 12,
    fontSize: authTokens.typography.dividerTextSize,
    color: authTokens.colors.textMuted,
  },
});
