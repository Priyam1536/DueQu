import React from "react";
import { Pressable, View, Text, StyleSheet, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { authTokens } from "../../theme/authTokens";

export default function TermsCheckbox({
  checked = true,
  onToggle,
  onTermsPress,
  style,
}) {
  const handleTermsPress = () => {
    if (onTermsPress) {
      onTermsPress();
    } else {
      Alert.alert(
        "Terms & Privacy Policy",
        "By using LifeOS, your personal data remains private, encrypted, and entirely in your control. Read our full terms at lifeos.app/terms."
      );
    }
  };

  return (
    <Pressable
      style={[styles.termsRow, style]}
      onPress={onToggle}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel="I agree to the Terms and Privacy Policy"
    >
      <View style={[styles.checkbox, checked && styles.checkboxActive]}>
        {checked && (
          <Ionicons
            name="checkmark"
            size={15}
            color={authTokens.colors.checkboxCheckmark}
          />
        )}
      </View>
      <Text style={styles.termsText}>
        I agree to the{" "}
        <Text style={styles.termsLink} onPress={handleTermsPress}>
          Terms & Privacy Policy
        </Text>
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  termsRow: {
    height: 31,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    paddingLeft: 7,
    marginVertical: 4,
  },
  checkbox: {
    width: authTokens.dimensions.termsCheckboxSize,
    height: authTokens.dimensions.termsCheckboxSize,
    borderRadius: authTokens.dimensions.termsCheckboxRadius,
    borderWidth: 1,
    borderColor: authTokens.colors.checkboxBorder,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "transparent",
  },
  checkboxActive: {
    backgroundColor: authTokens.colors.checkboxActiveBg,
    borderColor: authTokens.colors.checkboxActiveBg,
  },
  termsText: {
    fontSize: authTokens.typography.termsTextSize,
    color: authTokens.colors.textSubtitle,
  },
  termsLink: {
    color: authTokens.colors.textLink,
    fontWeight: "500",
  },
});
