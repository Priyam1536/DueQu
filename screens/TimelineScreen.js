import React from "react";

import {
  View,
  Text,
  ScrollView,
} from "react-native";

import { Ionicons } from "@expo/vector-icons";

import { reminders, upcoming } from "../data/reminders";

import ReminderCard from "../components/ReminderCard";

import { styles } from "../theme/styles";

export default function TimelineScreen({ theme }) {
  return (
    <View
      style={[
        styles.flex,
        {
          backgroundColor: theme.background,
        },
      ]}
    >
      <ScrollView
        contentContainerStyle={styles.timelineContent}
        showsVerticalScrollIndicator={false}
      >

        {/* Header */}

        <View style={styles.timelineHeader}>
          <Text
            style={[
              styles.timelineTitle,
              { color: theme.text },
            ]}
          >
            Timeline
          </Text>

          <View style={styles.timelineActions}>
            <Ionicons
              name="calendar-outline"
              size={22}
              color={theme.text}
            />

            <Ionicons
              name="filter-outline"
              size={22}
              color={theme.text}
            />
          </View>
        </View>

        {/* Days */}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginBottom: 20 }}
        >
          {[
            ["Mon", "12"],
            ["Tue", "13"],
            ["Wed", "14"],
            ["Thu", "15"],
            ["Fri", "16"],
            ["Sat", "17"],
            ["Sun", "18"],
          ].map(([day, date], index) => (
            <View
              key={day}
              style={[
                styles.dayBox,
                index === 0 && styles.activeDay,
              ]}
            >
              <Text
                style={[
                  styles.dayName,
                  index === 0 && {
                    color: "#FFFFFF",
                  },
                ]}
              >
                {day}
              </Text>

              <Text
                style={[
                  styles.dayDate,
                  index === 0 && {
                    color: "#FFFFFF",
                  },
                ]}
              >
                {date}
              </Text>
            </View>
          ))}
        </ScrollView>

        {/* Today */}

        <TimelineSection
          title="Today"
          count="2"
          items={[
            reminders[0],
            {
              title: "Credit Card Payment",
              subtitle: "Due today",
              category: "Payment",
              color: "#7C5CFF",
              icon: "card-outline",
            },
          ]}
          theme={theme}
        />

        {/* This Week */}

        <TimelineSection
          title="This Week"
          count="2"
          items={[
            reminders[1],
            reminders[3],
          ]}
          theme={theme}
        />

        {/* Upcoming */}

        <TimelineSection
          title="Upcoming"
          count="3"
          items={[
            reminders[2],
            upcoming[2],
            {
              title: "Domain Renewal",
              subtitle: "45 days remaining",
              category: "Subscription",
              color: "#4D7CFE",
              icon: "globe-outline",
            },
          ]}
          theme={theme}
        />

      </ScrollView>
    </View>
  );
}


/* =========================================================
   TIMELINE SECTION
   ========================================================= */

function TimelineSection({
  title,
  count,
  items,
  theme,
}) {
  return (
    <View style={{ marginBottom: 22 }}>

      <View style={styles.timelineSectionTitle}>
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

      {items.map((item, index) => (
        <ReminderCard
          key={index}
          reminder={{
            ...item,
            id: `${title}-${index}`,
            urgency:
              item.subtitle?.includes("today")
                ? "urgent"
                : "normal",
          }}
          theme={theme}
        />
      ))}

    </View>
  );
}