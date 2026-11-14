import React from "react";
import { View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { styles } from "../theme/styles";

export default function StatCard({
  number,
  label,
  icon,
  color,
  theme,
}) {
  return (
    <View
      style={[
        styles.statCard,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
      ]}
    >
      <View
        style={[
          styles.statIcon,
          { backgroundColor: `${color}18` },
        ]}
      >
        <Ionicons
          name={icon}
          size={19}
          color={color}
        />
      </View>

      <Text
        style={[
          styles.statNumber,
          { color: theme.text },
        ]}
      >
        {number}
      </Text>

      <Text
        style={[
          styles.statLabel,
          { color: theme.secondaryText },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}
