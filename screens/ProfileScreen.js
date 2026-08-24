import React from "react";

import {
  View,
  Text,
  ScrollView,
  Pressable,
  Switch,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { styles } from "../theme/styles";

export default function ProfileScreen({
  theme,
  darkMode,
  setDarkMode,
}) {
  return (
    <ScrollView
      style={{
        backgroundColor: theme.background,
      }}
      contentContainerStyle={styles.profileContent}
      showsVerticalScrollIndicator={false}
    >

      {/* Header */}

      <View style={styles.profileHeader}>
        <Text
          style={[
            styles.profileTitle,
            { color: theme.text },
          ]}
        >
          Profile
        </Text>

        <Ionicons
          name="settings-outline"
          size={23}
          color={theme.text}
        />
      </View>


      {/* Profile Card */}

      <Pressable
        style={[
          styles.profileCard,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={styles.profileAvatar}>
          <Text style={styles.profileAvatarText}>
            P
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text
            style={[
              styles.profileName,
              { color: theme.text },
            ]}
          >
            Priyam Sharma
          </Text>

          <Text
            style={[
              styles.profileEmail,
              { color: theme.secondaryText },
            ]}
          >
            priyam@example.com
          </Text>
        </View>

        <Ionicons
          name="chevron-forward"
          size={20}
          color={theme.secondaryText}
        />
      </Pressable>


      {/* Stats */}

      <View
        style={[
          styles.profileStats,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
          },
        ]}
      >
        <ProfileStat
          number="23"
          label="Reminders"
          color="#7C5CFF"
          theme={theme}
        />

        <ProfileStat
          number="5"
          label="Completed"
          color="#35C98A"
          theme={theme}
        />

        <ProfileStat
          number="2"
          label="Overdue"
          color="#FF4D4D"
          theme={theme}
        />
      </View>


      {/* Your Account */}

      <ProfileSection
        title="Your Account"
        theme={theme}
      >
        <ProfileRow
          icon="moon-outline"
          title="Appearance"
          value={darkMode ? "Dark" : "Light"}
          theme={theme}
          right={
            <Switch
              value={darkMode}
              onValueChange={setDarkMode}
              trackColor={{
                false: "#DDD8FF",
                true: "#7455FF",
              }}
            />
          }
        />

        <ProfileRow
          icon="time-outline"
          title="Default Reminder Times"
          theme={theme}
        />

        <ProfileRow
          icon="notifications-outline"
          title="Notifications"
          value="On"
          theme={theme}
        />

        <ProfileRow
          icon="stats-chart-outline"
          title="Activity"
          value="View history"
          theme={theme}
        />
      </ProfileSection>


      {/* Data & Security */}

      <ProfileSection
        title="Data & Security"
        theme={theme}
      >
        <ProfileRow
          icon="cloud-upload-outline"
          title="Backup & Restore"
          theme={theme}
        />

        <ProfileRow
          icon="download-outline"
          title="Export My Data"
          theme={theme}
        />

        <ProfileRow
          icon="shield-checkmark-outline"
          title="Privacy & Security"
          theme={theme}
        />
      </ProfileSection>


      {/* Support */}

      <ProfileSection
        title="Support"
        theme={theme}
      >
        <ProfileRow
          icon="help-circle-outline"
          title="Help & Support"
          theme={theme}
        />

        <ProfileRow
          icon="information-circle-outline"
          title="About LifeOS"
          theme={theme}
        />
      </ProfileSection>


      {/* Logout */}

      <Pressable
        style={[
          styles.logoutButton,
          {
            backgroundColor: theme.card,
          },
        ]}
      >
        <Ionicons
          name="log-out-outline"
          size={20}
          color="#FF4D4D"
        />

        <Text style={styles.logoutText}>
          Logout
        </Text>
      </Pressable>

      <View style={{ height: 90 }} />

    </ScrollView>
  );
}


/* =========================================================
   PROFILE STAT
   ========================================================= */

function ProfileStat({
  number,
  label,
  color,
  theme,
}) {
  return (
    <View style={styles.profileStat}>
      <Text
        style={[
          styles.profileStatNumber,
          { color },
        ]}
      >
        {number}
      </Text>

      <Text
        style={[
          styles.profileStatLabel,
          { color: theme.secondaryText },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}


/* =========================================================
   PROFILE SECTION
   ========================================================= */

function ProfileSection({
  title,
  children,
  theme,
}) {
  return (
    <View style={{ marginTop: 24 }}>

      <Text
        style={[
          styles.profileSectionTitle,
          { color: theme.text },
        ]}
      >
        {title}
      </Text>

      <View
        style={[
          styles.profileSection,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
          },
        ]}
      >
        {children}
      </View>

    </View>
  );
}


/* =========================================================
   PROFILE ROW
   ========================================================= */

function ProfileRow({
  icon,
  title,
  value,
  theme,
  right,
}) {
  return (
    <Pressable style={styles.profileRow}>

      <Ionicons
        name={icon}
        size={20}
        color={theme.text}
      />

      <Text
        style={[
          styles.profileRowTitle,
          { color: theme.text },
        ]}
      >
        {title}
      </Text>

      {right ? (
        right
      ) : (
        <View style={styles.profileRowRight}>

          {value && (
            <Text
              style={[
                styles.profileRowValue,
                { color: theme.secondaryText },
              ]}
            >
              {value}
            </Text>
          )}

          <Ionicons
            name="chevron-forward"
            size={17}
            color={theme.secondaryText}
          />

        </View>
      )}

    </Pressable>
  );
}