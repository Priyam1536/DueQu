import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { authTokens } from "../../theme/authTokens";

export function getPasswordStrength(password = "") {
  if (!password) return { score: 0, label: "" };
  let score = 0;
  if (password.length >= 6) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password) || password.length >= 10) score++;

  let label = "Weak";
  if (score === 2) label = "Fair";
  if (score === 3) label = "Good";
  if (score === 4) label = "Strong";

  return { score, label };
}

export default function PasswordStrengthIndicator({
  score = 3,
  label = "Strong",
  style,
}) {
  return (
    <View style={[styles.strengthRow, style]}>
      <View style={styles.strengthBars}>
        {[0, 1, 2, 3].map((idx) => {
          const isActive = idx < (score || 3);
          return (
            <View
              key={`strength-seg-${idx}`}
              style={[
                styles.strengthSegment,
                {
                  backgroundColor: isActive
                    ? authTokens.colors.strengthSegments[idx]
                    : authTokens.colors.strengthInactive,
                },
              ]}
            />
          );
        })}
      </View>
      <Text style={styles.strengthLabel}>{label || "Strong"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  strengthRow: {
    height: 38,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 7,
  },
  strengthBars: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    marginRight: 12,
  },
  strengthSegment: {
    flex: 1,
    height: authTokens.dimensions.strengthBarHeight,
    borderRadius: authTokens.dimensions.strengthBarRadius,
  },
  strengthLabel: {
    fontSize: authTokens.typography.strengthTextSize,
    color: authTokens.colors.strengthLabel,
    fontWeight: "400",
  },
});
