import React from "react";
import { View, Text, Pressable } from "react-native";

import { styles } from "../theme/styles";

export default function SectionHeader({
  title,
  count,
  theme,
}) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <Text
          style={[
            styles.sectionTitle,
            { color: theme.text },
          ]}
        >
          {title}
        </Text>

        <View style={styles.countBadge}>
          <Text style={styles.countText}>
            {count}
          </Text>
        </View>
      </View>

      <Pressable>
        <Text style={styles.viewAll}>
          View all
        </Text>
      </Pressable>
    </View>
  );
}
