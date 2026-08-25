import React, {
  useState,
} from "react";

import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import DateTimePicker from
  "@react-native-community/datetimepicker";

import {
  Ionicons,
} from "@expo/vector-icons";

import {
  useReminders,
} from "../context/ReminderContext";

import {
  parseDisplayDate,
} from "../utils/dateUtils";


const CATEGORIES = [
  "Bills",
  "Subscriptions",
  "Warranties",
  "Insurance",
  "EMI",
  "Other",
];


const SCHEDULES = [
  {
    value: 30,
    label: "30 days before",
  },
  {
    value: 7,
    label: "7 days before",
  },
  {
    value: 1,
    label: "1 day before",
  },
];


export default function AddReminderScreen({
  theme,
  onBack,
  onDone,
}) {

  const {
    addReminder,
  } = useReminders();


  const [title, setTitle] =
    useState("");

  const [category, setCategory] =
    useState("Bills");

  const [amount, setAmount] =
    useState("");

  const [dateText, setDateText] =
    useState("");

  const [selectedDate, setSelectedDate] =
    useState(null);

  const [showCalendar, setShowCalendar] =
    useState(false);

  const [notes, setNotes] =
    useState("");

  const [selectedDays, setSelectedDays] =
    useState([
      30,
      7,
      1,
    ]);


  const handleDateTextChange = (
    value
  ) => {

    const cleaned =
      value.replace(
        /[^0-9-]/g,
        ""
      );

    setDateText(cleaned);


    const normalized =
      parseDisplayDate(
        cleaned
      );


    if (normalized) {

      const [
        year,
        month,
        day,
      ] = normalized
        .split("-")
        .map(Number);

      setSelectedDate(
        new Date(
          year,
          month - 1,
          day
        )
      );

    } else {

      setSelectedDate(null);
    }
  };


  const handleCalendarChange = (
    event,
    date
  ) => {

    setShowCalendar(false);


    if (
      event.type ===
        "dismissed" ||
      !date
    ) {
      return;
    }


    setSelectedDate(date);


    const day =
      String(
        date.getDate()
      ).padStart(2, "0");


    const month =
      String(
        date.getMonth() + 1
      ).padStart(2, "0");


    const year =
      date.getFullYear();


    setDateText(
      `${day}-${month}-${year}`
    );
  };


  const toggleSchedule = (
    value
  ) => {

    setSelectedDays(
      (current) => {

        if (
          current.includes(
            value
          )
        ) {

          return current.filter(
            (item) =>
              item !== value
          );

        }


        return [
          ...current,
          value,
        ].sort(
          (a, b) =>
            b - a
        );

      }
    );
  };


  const handleSave = () => {

    if (!title.trim()) {

      Alert.alert(
        "Almost there",
        "Give this reminder a name first."
      );

      return;
    }


    let normalizedDate =
      null;


    if (dateText.trim()) {

      normalizedDate =
        parseDisplayDate(
          dateText
        );


      if (!normalizedDate) {

        Alert.alert(
          "Check the date",
          "Please enter DD-MM-YYYY."
        );

        return;
      }
    }


    addReminder({

      title,

      category,

      amount,

      dueDate:
        normalizedDate,

      notes,

      reminderDays:
        selectedDays,

    });


    Alert.alert(
      "Reminder saved",
      "LifeOS will keep an eye on this for you.",
      [
        {
          text: "Done",
          onPress: () =>
            onDone?.(),
        },
      ]
    );
  };


  return (
    <View
      style={styles.root}
    >

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : "height"
        }
      >

        <ScrollView
          contentContainerStyle={
            styles.content
          }
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >

          {/* =================================================
              HEADER
          ================================================= */}

          <View
            style={styles.header}
          >

            <Pressable
              style={[
                styles.backButton,
                {
                  backgroundColor:
                    theme.surfaceGlass,

                  borderColor:
                    theme.border,
                },
              ]}
              onPress={onBack}
              hitSlop={10}
            >

              <Ionicons
                name="arrow-back"
                size={20}
                color={
                  theme.text
                }
              />

            </Pressable>


            <View
              style={
                styles.headerText
              }
            >

              <Text
                style={[
                  styles.eyebrow,
                  {
                    color:
                      theme.primary,
                  },
                ]}
              >
                REMINDER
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
                Add something
              </Text>

            </View>

          </View>


          {/* =================================================
              TITLE
          ================================================= */}

          <FieldLabel
            label="What do you need to remember?"
            theme={theme}
          />


          <View
            style={[
              styles.inputBox,
              {
                backgroundColor:
                  theme.surfaceGlass,

                borderColor:
                  theme.border,
              },
            ]}
          >

            <TextInput
              value={title}
              onChangeText={
                setTitle
              }
              placeholder="Electricity bill"
              placeholderTextColor={
                theme.textMuted
              }
              style={[
                styles.input,
                {
                  color:
                    theme.text,
                },
              ]}
            />

          </View>


          {/* =================================================
              CATEGORY
          ================================================= */}

          <FieldLabel
            label="Category"
            theme={theme}
          />


          <View
            style={
              styles.chips
            }
          >

            {CATEGORIES.map(
              (item) => {

                const active =
                  category === item;


                return (
                  <Pressable
                    key={item}
                    onPress={() =>
                      setCategory(
                        item
                      )
                    }
                    style={[
                      styles.categoryChip,
                      {
                        backgroundColor:
                          active
                            ? theme.primary
                            : theme.surfaceGlass,

                        borderColor:
                          active
                            ? theme.primary
                            : theme.border,
                      },
                    ]}
                  >

                    <Text
                      style={[
                        styles.categoryText,
                        {
                          color:
                            active
                              ? "#FFFFFF"
                              : theme.textSecondary,
                        },
                      ]}
                    >
                      {item}
                    </Text>

                  </Pressable>
                );
              }
            )}

          </View>


          {/* =================================================
              AMOUNT
          ================================================= */}

          <FieldLabel
            label="Amount"
            optional
            theme={theme}
          />


          <View
            style={[
              styles.inputBox,
              {
                backgroundColor:
                  theme.surfaceGlass,

                borderColor:
                  theme.border,
              },
            ]}
          >

            <Text
              style={[
                styles.currency,
                {
                  color:
                    theme.textSecondary,
                },
              ]}
            >
              ₹
            </Text>


            <TextInput
              value={amount}
              onChangeText={
                setAmount
              }
              placeholder="1,500"
              placeholderTextColor={
                theme.textMuted
              }
              keyboardType="numeric"
              style={[
                styles.input,
                {
                  color:
                    theme.text,
                },
              ]}
            />

          </View>


          {/* =================================================
              DATE
          ================================================= */}

          <FieldLabel
            label="Due date"
            theme={theme}
          />


          <View
            style={[
              styles.dateRow,
              {
                backgroundColor:
                  theme.surfaceGlass,

                borderColor:
                  theme.border,
              },
            ]}
          >

            <Ionicons
              name="calendar-outline"
              size={19}
              color={
                theme.primary
              }
            />


            <TextInput
              value={dateText}
              onChangeText={
                handleDateTextChange
              }
              placeholder="DD-MM-YYYY"
              placeholderTextColor={
                theme.textMuted
              }
              keyboardType={
                "numbers-and-punctuation"
              }
              maxLength={10}
              style={[
                styles.dateInput,
                {
                  color:
                    theme.text,
                },
              ]}
            />


            <Pressable
              style={[
                styles.calendarButton,
                {
                  backgroundColor:
                    theme.primarySoft,
                },
              ]}
              onPress={() =>
                setShowCalendar(true)
              }
            >

              <Ionicons
                name="calendar"
                size={18}
                color={
                  theme.primary
                }
              />

            </Pressable>

          </View>


          <Text
            style={[
              styles.helper,
              {
                color:
                  theme.textMuted,
              },
            ]}
          >
            Type DD-MM-YYYY or use the calendar.
          </Text>


          {showCalendar && (
            <DateTimePicker
              value={
                selectedDate ||
                new Date()
              }
              mode="date"
              display={
                Platform.OS === "ios"
                  ? "inline"
                  : "default"
              }
              minimumDate={
                new Date()
              }
              onChange={
                handleCalendarChange
              }
            />
          )}


          {/* =================================================
              SCHEDULE
          ================================================= */}

          <FieldLabel
            label="Remind me"
            theme={theme}
          />


          <Text
            style={[
              styles.helper,
              {
                color:
                  theme.textSecondary,
              },
            ]}
          >
            Choose the reminders that feel useful.
          </Text>


          <View
            style={[
              styles.scheduleCard,
              {
                backgroundColor:
                  theme.surfaceGlass,

                borderColor:
                  theme.border,
              },
            ]}
          >

            {SCHEDULES.map(
              (item, index) => {

                const active =
                  selectedDays.includes(
                    item.value
                  );


                return (
                  <Pressable
                    key={item.value}
                    onPress={() =>
                      toggleSchedule(
                        item.value
                      )
                    }
                    style={[
                      styles.scheduleRow,

                      index <
                        SCHEDULES.length - 1 && {
                          borderBottomWidth: 1,
                          borderBottomColor:
                            theme.border,
                        },
                    ]}
                  >

                    <View
                      style={[
                        styles.checkbox,
                        {
                          backgroundColor:
                            active
                              ? theme.primary
                              : "transparent",

                          borderColor:
                            active
                              ? theme.primary
                              : theme.border,
                        },
                      ]}
                    >

                      {active && (
                        <Ionicons
                          name="checkmark"
                          size={13}
                          color="#FFFFFF"
                        />
                      )}

                    </View>


                    <Text
                      style={[
                        styles.scheduleText,
                        {
                          color:
                            theme.text,
                        },
                      ]}
                    >
                      {item.label}
                    </Text>

                  </Pressable>
                );
              }
            )}

          </View>


          {/* =================================================
              NOTES
          ================================================= */}

          <FieldLabel
            label="Notes"
            optional
            theme={theme}
          />


          <View
            style={[
              styles.notesBox,
              {
                backgroundColor:
                  theme.surfaceGlass,

                borderColor:
                  theme.border,
              },
            ]}
          >

            <TextInput
              value={notes}
              onChangeText={
                setNotes
              }
              placeholder="Anything useful to remember..."
              placeholderTextColor={
                theme.textMuted
              }
              multiline
              textAlignVertical="top"
              style={[
                styles.notesInput,
                {
                  color:
                    theme.text,
                },
              ]}
            />

          </View>


          {/* =================================================
              SAVE
          ================================================= */}

          <Pressable
            style={[
              styles.saveButton,
              {
                backgroundColor:
                  theme.primary,
              },
            ]}
            onPress={handleSave}
          >

            <Text
              style={
                styles.saveText
              }
            >
              Save reminder
            </Text>


            <Ionicons
              name="arrow-forward"
              size={20}
              color="#FFFFFF"
            />

          </Pressable>


          <View
            style={
              styles.bottomSpace
            }
          />

        </ScrollView>

      </KeyboardAvoidingView>

    </View>
  );
}


/* =====================================================
   LABEL
===================================================== */

function FieldLabel({
  label,
  optional = false,
  theme,
}) {
  return (
    <View
      style={
        styles.labelRow
      }
    >

      <Text
        style={[
          styles.label,
          {
            color:
              theme.text,
          },
        ]}
      >
        {label}
      </Text>


      {optional && (
        <Text
          style={[
            styles.optional,
            {
              color:
                theme.textMuted,
            },
          ]}
        >
          Optional
        </Text>
      )}

    </View>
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


    keyboard: {
      flex: 1,
    },


    content: {
      paddingHorizontal: 22,
      paddingTop: 16,
      paddingBottom: 25,
    },


    header: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 13,
    },


    backButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      borderWidth: 1,
      alignItems: "center",
      justifyContent: "center",

      shadowColor: "#000",
      shadowOpacity: 0.07,
      shadowRadius: 12,
      shadowOffset: {
        width: 0,
        height: 4,
      },

      elevation: 3,
    },


    headerText: {
      marginLeft: 12,
    },


    eyebrow: {
      fontSize: 9,
      fontWeight: "800",
      letterSpacing: 1.5,
    },


    title: {
      marginTop: 2,
      fontSize: 23,
      fontWeight: "800",
      letterSpacing: -0.6,
    },


    labelRow: {
      flexDirection: "row",
      alignItems: "baseline",
      marginTop: 18,
      marginBottom: 7,
    },


    label: {
      fontSize: 13,
      fontWeight: "800",
    },


    optional: {
      marginLeft: 7,
      fontSize: 10,
      fontWeight: "500",
    },


    inputBox: {
      height: 53,
      borderRadius: 16,
      borderWidth: 1,
      paddingHorizontal: 14,
      flexDirection: "row",
      alignItems: "center",
    },


    input: {
      flex: 1,
      fontSize: 13,
      paddingVertical: 0,
    },


    chips: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 7,
    },


    categoryChip: {
      paddingHorizontal: 13,
      paddingVertical: 9,
      borderRadius: 18,
      borderWidth: 1,
    },


    categoryText: {
      fontSize: 11,
      fontWeight: "700",
    },


    currency: {
      fontSize: 17,
      fontWeight: "700",
    },


    dateRow: {
      height: 53,
      borderRadius: 16,
      borderWidth: 1,
      paddingLeft: 14,
      paddingRight: 6,
      flexDirection: "row",
      alignItems: "center",
    },


    dateInput: {
      flex: 1,
      marginLeft: 9,
      fontSize: 13,
      paddingVertical: 0,
    },


    calendarButton: {
      width: 40,
      height: 40,
      borderRadius: 13,
      alignItems: "center",
      justifyContent: "center",
    },


    helper: {
      marginTop: 5,
      fontSize: 10.5,
    },


    scheduleCard: {
      borderRadius: 18,
      borderWidth: 1,
      overflow: "hidden",
    },


    scheduleRow: {
      minHeight: 53,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
    },


    checkbox: {
      width: 20,
      height: 20,
      borderRadius: 6,
      borderWidth: 1.5,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 11,
    },


    scheduleText: {
      fontSize: 12.5,
      fontWeight: "600",
    },


    notesBox: {
      minHeight: 95,
      borderRadius: 16,
      borderWidth: 1,
      padding: 13,
    },


    notesInput: {
      minHeight: 70,
      fontSize: 13,
    },


    saveButton: {
      height: 57,
      marginTop: 25,
      borderRadius: 29,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 10,
    },


    saveText: {
      color: "#FFFFFF",
      fontSize: 16,
      fontWeight: "800",
    },


    bottomSpace: {
      height: 20,
    },

  });