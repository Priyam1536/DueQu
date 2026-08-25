import React from "react";

import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  Ionicons,
} from "@expo/vector-icons";


const items = [
  {
    id: "home",
    label: "Home",
    icon: "home-outline",
    activeIcon: "home",
  },

  {
    id: "timeline",
    label: "Timeline",
    icon: "calendar-outline",
    activeIcon: "calendar",
  },

  {
    id: "profile",
    label: "Profile",
    icon: "person-outline",
    activeIcon: "person",
  },
];


export default function BottomNavigation({
  active,
  setScreen,
  theme,
}) {

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor:
            theme.navBackground,

          borderColor:
            theme.navBorder,

          shadowColor:
            theme.shadow,
        },
      ]}
    >

      {items.map((item) => {

        const activeItem =
          active === item.id;


        return (
          <Pressable
            key={item.id}
            style={styles.item}
            onPress={() =>
              setScreen(item.id)
            }
          >

            <Ionicons
              name={
                activeItem
                  ? item.activeIcon
                  : item.icon
              }
              size={
                activeItem
                  ? 21
                  : 20
              }
              color={
                activeItem
                  ? theme.primary
                  : theme.textMuted
              }
            />


            <Text
              style={[
                styles.label,
                {
                  color:
                    activeItem
                      ? theme.primary
                      : theme.textMuted,
                },
              ]}
            >
              {item.label}
            </Text>


            {activeItem && (
              <View
                style={[
                  styles.activeLine,
                  {
                    backgroundColor:
                      theme.primary,
                  },
                ]}
              />
            )}

          </Pressable>
        );

      })}

    </View>
  );
}


const styles =
  StyleSheet.create({

    container: {
      position: "absolute",

      left: 24,
      right: 24,
      bottom: 14,

      height: 61,

      borderRadius: 24,

      borderWidth: 1,

      flexDirection: "row",

      alignItems: "center",

      paddingHorizontal: 4,

      shadowOpacity: 0.08,
      shadowRadius: 15,

      shadowOffset: {
        width: 0,
        height: 7,
      },

      elevation: 6,
    },


    item: {
      flex: 1,

      height: 60,

      alignItems: "center",

      justifyContent: "center",

      position: "relative",
    },


    label: {
      marginTop: 4,

      fontSize: 9.5,

      fontWeight: "600",
    },


    activeLine: {
      position: "absolute",

      bottom: 3,

      width: 18,

      height: 3,

      borderRadius: 3,
    },

  });