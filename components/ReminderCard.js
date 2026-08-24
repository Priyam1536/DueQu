import React from "react";
import { Pressable, View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { styles } from "../theme/styles";

export default function ReminderCard({ reminder, theme }) {
  return (
    <Pressable
      style={[
        styles.reminderCard,
        {
          backgroundColor: theme.card,
          borderColor: theme.border,
        },
      ]}
    >
      <View
        style={[
          styles.reminderAccent,
          { backgroundColor: reminder.color },
        ]}
      />

      <View
        style={[
          styles.reminderIcon,
          {
            backgroundColor: reminder.color + "18",
          },
        ]}
      >
        <Ionicons
          name={reminder.icon}
          size={20}
          color={reminder.color}
        />
      </View>

      <View style={styles.reminderInfo}>
        <Text
          style={[
            styles.reminderTitle,
            { color: theme.text },
          ]}
        >
          {reminder.title}
        </Text>

        <Text
          style={[
            styles.reminderSubtitle,
            {
              color:
                reminder.urgency === "urgent"
                  ? "#FF4D4D"
                  : reminder.urgency === "soon"
                  ? "#F39A16"
                  : theme.secondaryText,
            },
          ]}
        >
          {reminder.subtitle}
        </Text>
      </View>

      <View style={styles.reminderRight}>
        <View
          style={[
            styles.categoryPill,
            {
              backgroundColor: theme.categoryBackground,
            },
          ]}
        >
          <Text
            style={[
              styles.categoryText,
              { color: theme.text },
            ]}
          >
            {reminder.category}
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={18}
          color={theme.secondaryText}
        />
      </View>
    </Pressable>
  );
}