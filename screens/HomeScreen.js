import React, {
  useMemo,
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
  getDueLabel,
  isOverdue,
  isDueSoon,
} from "../utils/dateUtils";


export default function HomeScreen({
  theme,
  onAdd,
  onProfile,
  savedAccount,
}) {

  const {
    reminders,
    loading,
    toggleReminder,
  } = useReminders();


  const activeReminders =
    reminders.filter(
      (item) =>
        !item.completed
    );


  const attention =
    activeReminders.filter(
      (item) =>
        isOverdue(item.dueDate) ||
        isDueSoon(
          item.dueDate,
          7
        )
    );


  const upcoming =
    activeReminders.filter(
      (item) =>
        !isOverdue(item.dueDate) &&
        !isDueSoon(
          item.dueDate,
          7
        )
    );


  const firstName =
    savedAccount?.name
      ?.trim()
      ?.split(" ")
      ?.filter(Boolean)[0] ||
    "there";


  const greeting =
    useMemo(() => {

      const hour =
        new Date().getHours();

      if (hour < 12) {
        return "Good morning";
      }

      if (hour < 18) {
        return "Good afternoon";
      }

      return "Good evening";

    }, []);


  const todayDate =
    new Date().toLocaleDateString(
      "en-IN",
      {
        weekday: "long",
        day: "numeric",
        month: "long",
      }
    );


  const visibleAttention =
    attention.slice(0, 3);

  const visibleUpcoming =
    upcoming.slice(0, 3);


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

        <View
          style={styles.header}
        >

          <View
            style={styles.headerText}
          >

            <Text
              style={[
                styles.date,
                {
                  color:
                    theme.textMuted,
                },
              ]}
            >
              {todayDate}
            </Text>

            <Text
              style={[
                styles.greeting,
                {
                  color:
                    theme.text,
                },
              ]}
            >
              {greeting},{" "}
              {firstName}.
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
              Here's what deserves your attention.
            </Text>

          </View>


          <Pressable
            style={[
              styles.profileButton,
              {
                backgroundColor:
                  theme.surfaceGlass,

                borderColor:
                  theme.border,
              },
            ]}
            onPress={
              onProfile
            }
            hitSlop={8}
          >

            <Text
              style={[
                styles.profileInitial,
                {
                  color:
                    theme.primary,
                },
              ]}
            >
              {(
                firstName[0] ||
                "P"
              ).toUpperCase()}
            </Text>

          </Pressable>

        </View>


        {/* =================================================
            HERO
        ================================================= */}

        <View
          style={[
            styles.hero,
            {
              backgroundColor:
                theme.surfaceSoft,
            },
          ]}
        >

          <Text
            style={[
              styles.heroEyebrow,
              {
                color:
                  theme.textSecondary,
              },
            ]}
          >
            YOUR DAY
          </Text>


          <Text
            style={[
              styles.heroQuote,
              {
                color:
                  theme.text,
              },
            ]}
          >
            Let LifeOS carry
            {"\n"}
            the mental load.
          </Text>


          <View
            style={styles.heroBottom}
          >

            <View>

              <Text
                style={[
                  styles.heroNumber,
                  {
                    color:
                      theme.primary,
                  },
                ]}
              >
                {attention.length}
              </Text>

              <Text
                style={[
                  styles.heroLabel,
                  {
                    color:
                      theme.textSecondary,
                  },
                ]}
              >
                need attention
              </Text>

            </View>


            <View
              style={[
                styles.heroOrb,
                {
                  backgroundColor:
                    theme.primary,
                },
              ]}
            >

              <Ionicons
                name="arrow-forward"
                size={23}
                color="#FFFFFF"
              />

            </View>

          </View>

        </View>


        {/* =================================================
            QUICK NUMBERS
        ================================================= */}

        <View
          style={styles.quickRow}
        >

          <QuickNumber
            number={
              attention.length
            }
            label="Needs attention"
            theme={theme}
          />

          <QuickNumber
            number={
              upcoming.length
            }
            label="Coming up"
            theme={theme}
          />

          <QuickNumber
            number={
              activeReminders.length
            }
            label="All active"
            theme={theme}
          />

        </View>


        {/* =================================================
            NEED ATTENTION
        ================================================= */}

        <SectionHeading
          title="Needs your attention"
          count={
            attention.length
          }
          action={
            attention.length > 3
              ? "See all"
              : null
          }
          theme={theme}
        />


        {loading ? (

          <PlainMessage
            text="Loading your reminders..."
            theme={theme}
          />

        ) : visibleAttention.length === 0 ? (

          <ClearState
            theme={theme}
          />

        ) : (

          visibleAttention.map(
            (item) => (
              <ReminderRow
                key={item.id}
                reminder={item}
                theme={theme}
                onToggle={() =>
                  toggleReminder(
                    item.id
                  )
                }
              />
            )
          )

        )}


        {/* =================================================
            COMING UP
        ================================================= */}

        <SectionHeading
          title="Coming up"
          count={
            upcoming.length
          }
          action={
            upcoming.length > 3
              ? "See all"
              : null
          }
          theme={theme}
          style={{
            marginTop: 34,
          }}
        />


        {visibleUpcoming.length === 0 ? (

          <PlainMessage
            text="Nothing else is coming up."
            theme={theme}
          />

        ) : (

          visibleUpcoming.map(
            (item) => (
              <ReminderRow
                key={item.id}
                reminder={item}
                theme={theme}
                onToggle={() =>
                  toggleReminder(
                    item.id
                  )
                }
              />
            )
          )

        )}


        {/* =================================================
            ADD
        ================================================= */}

        <Pressable
          style={[
            styles.addButton,
            {
              backgroundColor:
                theme.primary,
            },
          ]}
          onPress={onAdd}
        >

          <Ionicons
            name="add"
            size={21}
            color="#FFFFFF"
          />

          <Text
            style={
              styles.addButtonText
            }
          >
            Add reminder
          </Text>

        </Pressable>


        <View
          style={
            styles.bottomSpace
          }
        />

      </ScrollView>

    </View>
  );
}


/* =====================================================
   QUICK NUMBER
===================================================== */

function QuickNumber({
  number,
  label,
  theme,
}) {
  return (
    <View
      style={[
        styles.quickItem,
        {
          borderBottomColor:
            theme.divider,
        },
      ]}
    >

      <Text
        style={[
          styles.quickNumber,
          {
            color:
              theme.text,
          },
        ]}
      >
        {number}
      </Text>

      <Text
        style={[
          styles.quickLabel,
          {
            color:
              theme.textSecondary,
          },
        ]}
      >
        {label}
      </Text>

    </View>
  );
}


/* =====================================================
   SECTION HEADING
===================================================== */

function SectionHeading({
  title,
  count,
  action,
  theme,
  style,
}) {
  return (
    <View
      style={[
        styles.sectionHeading,
        style,
      ]}
    >

      <View
        style={
          styles.sectionTitleWrap
        }
      >

        <Text
          style={[
            styles.sectionTitle,
            {
              color:
                theme.text,
            },
          ]}
        >
          {title}
        </Text>

        <View
          style={[
            styles.countDot,
            {
              backgroundColor:
                theme.primarySoft,
            },
          ]}
        >

          <Text
            style={[
              styles.countDotText,
              {
                color:
                  theme.primary,
              },
            ]}
          >
            {count}
          </Text>

        </View>

      </View>


      {action && (
        <Text
          style={[
            styles.sectionAction,
            {
              color:
                theme.primary,
            },
          ]}
        >
          {action}
        </Text>
      )}

    </View>
  );
}


/* =====================================================
   REMINDER ROW
===================================================== */

function ReminderRow({
  reminder,
  theme,
  onToggle,
}) {

  const overdue =
    isOverdue(
      reminder.dueDate
    );


  return (
    <View
      style={[
        styles.reminderRow,
        {
          borderBottomColor:
            theme.divider,
        },
      ]}
    >

      <View
        style={[
          styles.reminderAccent,
          {
            backgroundColor:
              overdue
                ? theme.danger
                : theme.primary,
          },
        ]}
      />

      <View
        style={
          styles.reminderMain
        }
      >

        <Text
          style={[
            styles.reminderTitle,
            {
              color:
                theme.text,
            },
          ]}
        >
          {reminder.title}
        </Text>

        <Text
          style={[
            styles.reminderMeta,
            {
              color:
                theme.textSecondary,
            },
          ]}
        >
          {reminder.category}
          {"  ·  "}
          {getDueLabel(
            reminder.dueDate
          )}
        </Text>

        {reminder.amount ? (
          <Text
            style={[
              styles.reminderAmount,
              {
                color:
                  theme.text,
              },
            ]}
          >
            ₹{reminder.amount}
          </Text>
        ) : null}

      </View>


      <Pressable
        style={[
          styles.doneButton,
          {
            backgroundColor:
              theme.primarySoft,
          },
        ]}
        onPress={onToggle}
        hitSlop={8}
      >
        <Ionicons
          name="checkmark"
          size={18}
          color={
            theme.primary
          }
        />
      </Pressable>

    </View>
  );
}


/* =====================================================
   CLEAR
===================================================== */

function ClearState({
  theme,
}) {
  return (
    <View
      style={[
        styles.clearState,
        {
          borderBottomColor:
            theme.divider,
        },
      ]}
    >

      <Text
        style={[
          styles.clearBig,
          {
            color:
              theme.primary,
          },
        ]}
      >
        ✓
      </Text>

      <View>

        <Text
          style={[
            styles.clearTitle,
            {
              color:
                theme.text,
            },
          ]}
        >
          You're clear.
        </Text>

        <Text
          style={[
            styles.clearSubtitle,
            {
              color:
                theme.textSecondary,
            },
          ]}
        >
          Nothing urgent today.
        </Text>

      </View>

    </View>
  );
}


/* =====================================================
   PLAIN MESSAGE
===================================================== */

function PlainMessage({
  text,
  theme,
}) {
  return (
    <Text
      style={[
        styles.plainMessage,
        {
          color:
            theme.textSecondary,
        },
      ]}
    >
      {text}
    </Text>
  );
}


/* =====================================================
   STYLES
===================================================== */

const styles =
  StyleSheet.create({

    root: {
      flex: 1,
      backgroundColor:
        "transparent",
    },


    content: {
      paddingHorizontal: 23,
      paddingTop: 20,
      paddingBottom: 110,
    },


    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
    },


    headerText: {
      flex: 1,
    },


    date: {
      fontSize: 10.5,
      fontWeight: "600",
      marginBottom: 5,
    },


    greeting: {
      fontSize: 30,
      lineHeight: 35,
      fontWeight: "800",
      letterSpacing: -1.2,
    },


    subtitle: {
      marginTop: 5,
      fontSize: 12,
      lineHeight: 18,
    },


    profileButton: {
      width: 47,
      height: 47,
      borderRadius: 24,
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 14,
    },


    profileInitial: {
      fontSize: 16,
      fontWeight: "800",
    },


    hero: {
      marginTop: 25,
      minHeight: 204,
      borderRadius: 35,
      padding: 24,
      justifyContent:
        "space-between",
    },


    heroEyebrow: {
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 1.6,
    },


    heroQuote: {
      marginTop: 8,
      fontSize: 25,
      lineHeight: 30,
      fontWeight: "800",
      letterSpacing: -0.8,
    },


    heroBottom: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent:
        "space-between",
      marginTop: 12,
    },


    heroNumber: {
      fontSize: 43,
      lineHeight: 43,
      fontWeight: "900",
      letterSpacing: -2,
    },


    heroLabel: {
      marginTop: 2,
      fontSize: 11,
    },


    heroOrb: {
      width: 50,
      height: 50,
      borderRadius: 25,
      alignItems: "center",
      justifyContent: "center",
    },


    quickRow: {
      flexDirection: "row",
      marginTop: 21,
    },


    quickItem: {
      flex: 1,
      paddingBottom: 12,
      borderBottomWidth: 1,
      marginRight: 13,
    },


    quickNumber: {
      fontSize: 24,
      lineHeight: 27,
      fontWeight: "800",
    },


    quickLabel: {
      marginTop: 4,
      fontSize: 9.5,
      lineHeight: 13,
    },


    sectionHeading: {
      marginTop: 30,
      marginBottom: 7,
      flexDirection: "row",
      alignItems: "center",
      justifyContent:
        "space-between",
    },


    sectionTitleWrap: {
      flexDirection: "row",
      alignItems: "center",
    },


    sectionTitle: {
      fontSize: 20,
      fontWeight: "800",
      letterSpacing: -0.5,
    },


    countDot: {
      minWidth: 25,
      height: 25,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 8,
      paddingHorizontal: 7,
    },


    countDotText: {
      fontSize: 10,
      fontWeight: "800",
    },


    sectionAction: {
      fontSize: 11,
      fontWeight: "700",
    },


    reminderRow: {
      minHeight: 81,
      borderBottomWidth: 1,
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: 12,
    },


    reminderAccent: {
      width: 4,
      height: 46,
      borderRadius: 4,
      marginRight: 13,
    },


    reminderMain: {
      flex: 1,
    },


    reminderTitle: {
      fontSize: 14,
      fontWeight: "800",
    },


    reminderMeta: {
      marginTop: 4,
      fontSize: 10.5,
    },


    reminderAmount: {
      marginTop: 4,
      fontSize: 10.5,
      fontWeight: "700",
    },


    doneButton: {
      width: 37,
      height: 37,
      borderRadius: 19,
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 8,
    },


    clearState: {
      minHeight: 72,
      borderBottomWidth: 1,
      flexDirection: "row",
      alignItems: "center",
    },


    clearBig: {
      fontSize: 25,
      fontWeight: "700",
      marginRight: 12,
    },


    clearTitle: {
      fontSize: 13,
      fontWeight: "800",
    },


    clearSubtitle: {
      marginTop: 2,
      fontSize: 10.5,
    },


    plainMessage: {
      paddingVertical: 14,
      fontSize: 11,
    },


    addButton: {
      height: 54,
      borderRadius: 27,
      marginTop: 27,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },


    addButtonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "800",
    },


    bottomSpace: {
      height: 25,
    },

  });