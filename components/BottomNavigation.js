import React from "react";

import {
  View,
  Text,
  Pressable,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { styles } from "../theme/styles";

export default function BottomNavigation({
  active,
  setScreen,
  theme,
}) {
  const tabs = [
    ["home", "Home", "home-outline"],
    ["timeline", "Timeline", "calendar-outline"],
    ["add", "Add", "add-circle-outline"],
    ["profile", "Profile", "person-outline"],
  ];

  return (
    <View
      style={[
        styles.bottomNav,
        {
          backgroundColor: theme.nav,
          borderColor: theme.border,
        },
      ]}
    >
      {tabs.map(([id, label, icon]) => {
        const selected = active === id;

        return (
          <Pressable
            key={id}
            onPress={() => setScreen(id)}
            style={styles.navItem}
          >
            <Ionicons
              name={icon}
              size={23}
              color={
                selected
                  ? "#644EFF"
                  : theme.secondaryText
              }
            />

            <Text
              style={[
                styles.navLabel,
                {
                  color: selected
                    ? "#644EFF"
                    : theme.secondaryText,
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}