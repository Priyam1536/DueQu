import React from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { reminders, upcoming } from "../data/reminders";

import ReminderCard from "../components/ReminderCard";
import StatCard from "../components/StatCard";
import SectionHeader from "../components/SectionHeader";

import { styles } from "../theme/styles";

export default function HomeScreen({ theme, onAdd }) {
  return (
    <View style={styles.flex}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.homeContent}
      >

        {/* Header */}

        <View style={styles.homeHeader}>
          <View>
            <Text
              style={[
                styles.brand,
                { color: theme.text },
              ]}
            >
              LIFE
              <Text style={styles.brandAccent}>
               OS
              </Text>
            </Text>

            <Text
              style={[
                styles.greeting,
                { color: theme.text },
              ]}
            >
              Good Morning, Priyam 👋
            </Text>

            <Text
              style={[
                styles.greetingSub,
                { color: theme.secondaryText },
              ]}
            >
              Here's what needs your attention today.
            </Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable style={styles.iconButton}>
              <Ionicons
                name="notifications-outline"
                size={23}
                color={theme.text}
              />

              <View style={styles.notificationDot} />
            </Pressable>

            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                P
              </Text>
            </View>
          </View>
        </View>

        {/* Search */}

        <View
          style={[
            styles.searchContainer,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
            },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={20}
            color={theme.secondaryText}
          />

          <TextInput
            placeholder="Search reminders, bills, documents..."
            placeholderTextColor={theme.secondaryText}
            style={[
              styles.searchInput,
              { color: theme.text },
            ]}
          />

          <Ionicons
            name="options-outline"
            size={21}
            color={theme.secondaryText}
          />
        </View>

        {/* Stats */}

        <View style={styles.statsRow}>
          <StatCard
            number="2"
            label="Due Today"
            icon="alert-circle"
            color="#FF4D4D"
            theme={theme}
          />

          <StatCard
            number="3"
            label="This Week"
            icon="time"
            color="#FF9F1C"
            theme={theme}
          />

          <StatCard
            number="5"
            label="Upcoming"
            icon="calendar"
            color="#4D7CFE"
            theme={theme}
          />

          <StatCard
            number="10"
            label="View All"
            icon="layers"
            color="#7C5CFF"
            theme={theme}
          />
        </View>

        {/* Needs Attention */}

        <SectionHeader
          title="Needs Attention"
          count="2"
          theme={theme}
        />

        {reminders.slice(0, 2).map((item) => (
          <ReminderCard
            key={item.id}
            reminder={item}
            theme={theme}
          />
        ))}

        {/* Upcoming */}

        <SectionHeader
          title="Upcoming"
          count="5"
          theme={theme}
        />

        {upcoming.map((item) => (
          <ReminderCard
            key={item.id}
            reminder={item}
            theme={theme}
          />
        ))}

        <View style={{ height: 100 }} />

      </ScrollView>

      {/* Floating button */}

      <Pressable
        onPress={onAdd}
        style={styles.floatingButton}
      >
        <LinearGradient
          colors={["#644EFF", "#8C45FF"]}
          style={styles.floatingGradient}
        >
          <Ionicons
            name="add"
            size={31}
            color="#FFFFFF"
          />
        </LinearGradient>
      </Pressable>
    </View>
  );
}