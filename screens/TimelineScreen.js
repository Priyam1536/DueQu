import React, {
  useMemo,
  useState,
} from "react";

import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  Ionicons,
} from "@expo/vector-icons";

import {
  useReminders,
} from "../context/ReminderContext";

import {
  daysUntil,
  getDueLabel,
} from "../utils/dateUtils";


export default function TimelineScreen({
  theme,
}) {

  const {
    reminders,
  } = useReminders();


  const [
    selectedDate,
    setSelectedDate,
  ] = useState(
    new Date()
  );


  const dates =
    useMemo(() => {

      const result = [];

      const today =
        new Date();

      today.setHours(
        0,
        0,
        0,
        0
      );

      for (
        let i = 0;
        i < 14;
        i++
      ) {

        const date =
          new Date(today);

        date.setDate(
          today.getDate() + i
        );

        result.push(date);
      }

      return result;

    }, []);


  const toKey = (date) => {

    const year =
      date.getFullYear();

    const month =
      String(
        date.getMonth() + 1
      ).padStart(2, "0");

    const day =
      String(
        date.getDate()
      ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };


  const selectedKey =
    toKey(selectedDate);


  const selectedReminders =
    reminders.filter(
      (item) =>
        item.dueDate ===
        selectedKey
    );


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

        <Text
          style={[
            styles.kicker,
            {
              color:
                theme.primary,
            },
          ]}
        >
          YOUR WEEK
        </Text>


        <View
          style={styles.headerRow}
        >

          <View>

            <Text
              style={[
                styles.title,
                {
                  color:
                    theme.text,
                },
              ]}
            >
              Timeline
            </Text>

            <Text
              style={[
                styles.subtitle,
                {
                  color:
                    theme.textSecondary,
                },
              ]}
            >
              Keep an eye on what is coming.
            </Text>

          </View>


          <Ionicons
            name="calendar-clear-outline"
            size={26}
            color={
              theme.primary
            }
          />

        </View>


        {/* =================================================
            DATE STRIP
        ================================================= */}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={
            styles.dateStrip
          }
        >

          {dates.map(
            (date) => {

              const key =
                toKey(date);

              const selected =
                key === selectedKey;


              const hasReminder =
                reminders.some(
                  (item) =>
                    item.dueDate ===
                    key
                );


              return (
                <Pressable
                  key={key}
                  onPress={() =>
                    setSelectedDate(
                      date
                    )
                  }
                  style={
                    styles.dateItem
                  }
                >

                  <Text
                    style={[
                      styles.dayName,
                      {
                        color:
                          selected
                            ? theme.primary
                            : theme.textMuted,
                      },
                    ]}
                  >
                    {date.toLocaleDateString(
                      "en-US",
                      {
                        weekday:
                          "short",
                      }
                    )}
                  </Text>


                  <View
                    style={[
                      styles.dayCircle,
                      {
                        backgroundColor:
                          selected
                            ? theme.primary
                            : "transparent",

                        borderColor:
                          selected
                            ? theme.primary
                            : "transparent",
                      },
                    ]}
                  >

                    <Text
                      style={[
                        styles.dayNumber,
                        {
                          color:
                            selected
                              ? "#FFFFFF"
                              : theme.text,
                        },
                      ]}
                    >
                      {date.getDate()}
                    </Text>

                  </View>


                  <View
                    style={[
                      styles.dot,
                      {
                        backgroundColor:
                          hasReminder
                            ? theme.primary
                            : "transparent",
                      },
                    ]}
                  />

                </Pressable>
              );
            }
          )}

        </ScrollView>


        {/* =================================================
            SELECTED DAY
        ================================================= */}

        <View
          style={
            styles.selectedHeader
          }
        >

          <View>

            <Text
              style={[
                styles.selectedTitle,
                {
                  color:
                    theme.text,
                },
              ]}
            >
              {selectedDate.toLocaleDateString(
                "en-IN",
                {
                  weekday:
                    "long",

                  day:
                    "numeric",

                  month:
                    "long",
                }
              )}
            </Text>


            <Text
              style={[
                styles.selectedSubtitle,
                {
                  color:
                    theme.textSecondary,
                },
              ]}
            >
              {selectedReminders.length ===
              0
                ? "A quiet day."
                : `${selectedReminders.length} ${
                    selectedReminders.length ===
                    1
                      ? "thing"
                      : "things"
                  } on your radar`}
            </Text>

          </View>


          <Text
            style={[
              styles.selectedCount,
              {
                color:
                  theme.primary,
              },
            ]}
          >
            {selectedReminders.length}
          </Text>

        </View>


        {/* =================================================
            EMPTY
        ================================================= */}

        {selectedReminders.length ===
        0 ? (

          <View
            style={[
              styles.empty,
              {
                borderColor:
                  theme.divider,
              },
            ]}
          >

            <Text
              style={[
                styles.emptyMark,
                {
                  color:
                    theme.primary,
                },
              ]}
            >
              ✦
            </Text>

            <Text
              style={[
                styles.emptyTitle,
                {
                  color:
                    theme.text,
                },
              ]}
            >
              Nothing scheduled
            </Text>

            <Text
              style={[
                styles.emptyText,
                {
                  color:
                    theme.textSecondary,
                },
              ]}
            >
              Enjoy the space.
            </Text>

          </View>

        ) : (

          selectedReminders.map(
            (item) => {

              const days =
                daysUntil(
                  item.dueDate
                );


              return (
                <View
                  key={item.id}
                  style={[
                    styles.item,
                    {
                      borderBottomColor:
                        theme.divider,
                    },
                  ]}
                >

                  <View
                    style={[
                      styles.itemDot,
                      {
                        backgroundColor:
                          days < 0
                            ? theme.danger
                            : theme.primary,
                      },
                    ]}
                  />


                  <View
                    style={
                      styles.itemInfo
                    }
                  >

                    <Text
                      style={[
                        styles.itemTitle,
                        {
                          color:
                            theme.text,
                        },
                      ]}
                    >
                      {item.title}
                    </Text>

                    <Text
                      style={[
                        styles.itemMeta,
                        {
                          color:
                            theme.textSecondary,
                        },
                      ]}
                    >
                      {item.category}
                      {" · "}
                      {getDueLabel(
                        item.dueDate
                      )}
                    </Text>

                  </View>


                  <Ionicons
                    name="chevron-forward"
                    size={17}
                    color={
                      theme.textMuted
                    }
                  />

                </View>
              );
            }
          )

        )}

      </ScrollView>

    </View>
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
      letterSpacing: 1.5,
    },


    headerRow: {
      marginTop: 4,
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent:
        "space-between",
    },


    title: {
      fontSize: 32,
      lineHeight: 37,
      fontWeight: "800",
      letterSpacing: -1.3,
    },


    subtitle: {
      maxWidth: 265,
      marginTop: 4,
      fontSize: 12,
      lineHeight: 18,
    },


    dateStrip: {
      paddingTop: 25,
      paddingBottom: 4,
      paddingRight: 15,
      gap: 16,
    },


    dateItem: {
      width: 39,
      alignItems: "center",
    },


    dayName: {
      fontSize: 10,
      fontWeight: "700",
      marginBottom: 7,
    },


    dayCircle: {
      width: 38,
      height: 38,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
    },


    dayNumber: {
      fontSize: 16,
      fontWeight: "800",
    },


    dot: {
      width: 4,
      height: 4,
      borderRadius: 2,
      marginTop: 6,
    },


    selectedHeader: {
      marginTop: 28,
      marginBottom: 8,
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
    },


    selectedTitle: {
      fontSize: 20,
      fontWeight: "800",
      letterSpacing: -0.4,
    },


    selectedSubtitle: {
      marginTop: 3,
      fontSize: 11,
    },


    selectedCount: {
      fontSize: 24,
      fontWeight: "800",
    },


    empty: {
      minHeight: 130,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      alignItems: "center",
      justifyContent:
        "center",
    },


    emptyMark: {
      fontSize: 24,
    },


    emptyTitle: {
      marginTop: 5,
      fontSize: 14,
      fontWeight: "800",
    },


    emptyText: {
      marginTop: 2,
      fontSize: 10.5,
    },


    item: {
      minHeight: 77,
      borderBottomWidth: 1,
      flexDirection: "row",
      alignItems: "center",
    },


    itemDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginRight: 13,
    },


    itemInfo: {
      flex: 1,
    },


    itemTitle: {
      fontSize: 14,
      fontWeight: "800",
    },


    itemMeta: {
      marginTop: 4,
      fontSize: 10.5,
    },

  });
