import React from "react";

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import {
  Ionicons,
} from "@expo/vector-icons";


export default function ProfileScreen({
  theme,
  darkMode,
  setDarkMode,
  savedAccount,
  onLogout,
}) {

  const name =
    savedAccount?.name?.trim() ||
    "Priyam";

  const email =
    savedAccount?.email ||
    "";


  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map(
        (part) =>
          part[0]?.toUpperCase()
      )
      .join("") || "P";


  return (
    <View
      style={styles.root}
    >

      <ScrollView
        contentContainerStyle={
          styles.content
        }
        showsVerticalScrollIndicator={false}
      >

        {/* =================================================
            HEADER
        ================================================= */}

        <Text
          style={[
            styles.kicker,
            {
              color:
                theme.primary,
            },
          ]}
        >
          YOUR SPACE
        </Text>


        <Text
          style={[
            styles.title,
            {
              color:
                theme.text,
            },
          ]}
        >
          Profile
        </Text>


        {/* =================================================
            IDENTITY
        ================================================= */}

        <View
          style={[
            styles.identity,
            {
              borderBottomColor:
                theme.divider,
            },
          ]}
        >

          <View
            style={[
              styles.avatar,
              {
                backgroundColor:
                  theme.primarySoft,
              },
            ]}
          >

            <Text
              style={[
                styles.initials,
                {
                  color:
                    theme.primary,
                },
              ]}
            >
              {initials}
            </Text>

          </View>


          <View
            style={
              styles.identityText
            }
          >

            <Text
              style={[
                styles.name,
                {
                  color:
                    theme.text,
                },
              ]}
            >
              {name}
            </Text>

            <Text
              style={[
                styles.email,
                {
                  color:
                    theme.textSecondary,
                },
              ]}
            >
              {email}
            </Text>

          </View>

        </View>


        {/* =================================================
            APPEARANCE
        ================================================= */}

        <Text
          style={[
            styles.sectionLabel,
            {
              color:
                theme.textMuted,
            },
          ]}
        >
          APPEARANCE
        </Text>


        <View
          style={[
            styles.preferenceRow,
            {
              borderBottomColor:
                theme.divider,
            },
          ]}
        >

          <View>

            <Text
              style={[
                styles.preferenceTitle,
                {
                  color:
                    theme.text,
                },
              ]}
            >
              Appearance
            </Text>

            <Text
              style={[
                styles.preferenceSubtitle,
                {
                  color:
                    theme.textSecondary,
                },
              ]}
            >
              {darkMode
                ? "Dark mode"
                : "Light mode"}
            </Text>

          </View>


          <Switch
            value={darkMode}
            onValueChange={
              setDarkMode
            }
            trackColor={{
              false: "#D8D2E0",
              true:
                theme.primary,
            }}
            thumbColor="#FFFFFF"
          />

        </View>


        {/* =================================================
            LIFEOS
        ================================================= */}

        <Text
          style={[
            styles.sectionLabel,
            {
              color:
                theme.textMuted,
            },
          ]}
        >
          LIFEOS
        </Text>


        <ProfileAction
          icon="notifications-outline"
          title="Notifications"
          subtitle="Reminder alerts"
          theme={theme}
        />


        <ProfileAction
          icon="sparkles-outline"
          title="AI assistant"
          subtitle="Smart extraction & help"
          theme={theme}
        />


        <ProfileAction
          icon="shield-checkmark-outline"
          title="Privacy"
          subtitle="Your account & data"
          theme={theme}
        />


        <ProfileAction
          icon="information-circle-outline"
          title="About LifeOS"
          subtitle="Version 1.0"
          theme={theme}
        />


        {/* =================================================
            SIGN OUT
        ================================================= */}

        <Pressable
          style={[
            styles.logout,
            {
              borderTopColor:
                theme.divider,
            },
          ]}
          onPress={onLogout}
        >

          <Text
            style={[
              styles.logoutText,
              {
                color:
                  theme.danger,
              },
            ]}
          >
            Sign out
          </Text>

          <Ionicons
            name="arrow-forward"
            size={18}
            color={
              theme.danger
            }
          />

        </Pressable>


        <Text
          style={[
            styles.version,
            {
              color:
                theme.textMuted,
            },
          ]}
        >
          LifeOS · made for the things
          worth remembering.
        </Text>

      </ScrollView>

    </View>
  );
}


/* =====================================================
   PROFILE ACTION
===================================================== */

function ProfileAction({
  icon,
  title,
  subtitle,
  theme,
}) {
  return (
    <Pressable
      style={[
        styles.actionRow,
        {
          borderBottomColor:
            theme.divider,
        },
      ]}
    >

      <View
        style={[
          styles.actionIcon,
          {
            backgroundColor:
              theme.primarySoft,
          },
        ]}
      >

        <Ionicons
          name={icon}
          size={18}
          color={
            theme.primary
          }
        />

      </View>


      <View
        style={
          styles.actionText
        }
      >

        <Text
          style={[
            styles.actionTitle,
            {
              color:
                theme.text,
            },
          ]}
        >
          {title}
        </Text>

        <Text
          style={[
            styles.actionSubtitle,
            {
              color:
                theme.textSecondary,
            },
          ]}
        >
          {subtitle}
        </Text>

      </View>


      <Ionicons
        name="chevron-forward"
        size={17}
        color={
          theme.textMuted
        }
      />

    </Pressable>
  );
}


const styles =
  StyleSheet.create({

    root: {
      flex: 1,
      backgroundColor:
        "transparent",
    },


    content: {
      paddingHorizontal: 23,
      paddingTop: 21,
      paddingBottom: 110,
    },


    kicker: {
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 1.6,
    },


    title: {
      marginTop: 4,
      fontSize: 32,
      lineHeight: 37,
      fontWeight: "800",
      letterSpacing: -1.3,
    },


    identity: {
      marginTop: 28,
      paddingBottom: 23,
      flexDirection: "row",
      alignItems: "center",
      borderBottomWidth: 1,
    },


    avatar: {
      width: 66,
      height: 66,
      borderRadius: 24,
      alignItems: "center",
      justifyContent: "center",
    },


    initials: {
      fontSize: 22,
      fontWeight: "800",
    },


    identityText: {
      flex: 1,
      marginLeft: 16,
    },


    name: {
      fontSize: 23,
      lineHeight: 28,
      fontWeight: "800",
      letterSpacing: -0.7,
    },


    email: {
      marginTop: 4,
      fontSize: 11.5,
    },


    sectionLabel: {
      marginTop: 28,
      marginBottom: 4,
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 1.5,
    },


    preferenceRow: {
      minHeight: 69,
      borderBottomWidth: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
    },


    preferenceTitle: {
      fontSize: 14,
      fontWeight: "800",
    },


    preferenceSubtitle: {
      marginTop: 3,
      fontSize: 10.5,
    },


    actionRow: {
      minHeight: 74,
      borderBottomWidth: 1,
      flexDirection: "row",
      alignItems: "center",
    },


    actionIcon: {
      width: 39,
      height: 39,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 13,
    },


    actionText: {
      flex: 1,
    },


    actionTitle: {
      fontSize: 13,
      fontWeight: "800",
    },


    actionSubtitle: {
      marginTop: 3,
      fontSize: 10.5,
    },


    logout: {
      marginTop: 0,
      paddingTop: 22,
      borderTopWidth: 1,
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
    },


    logoutText: {
      fontSize: 15,
      fontWeight: "800",
    
    },


    version: {
      marginTop: 25,
      maxWidth: 250,
      fontSize: 9.5,
      lineHeight: 14,
    },

  });