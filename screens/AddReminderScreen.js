import React, { useState } from "react";

import {
  View,
  Text,
  ScrollView,
  TextInput,
  Pressable,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { styles } from "../theme/styles";

export default function AddReminderScreen({ theme }) {
  const [selected, setSelected] = useState([
    "30",
    "7",
    "1",
  ]);

  const toggleReminder = (value) => {
    setSelected((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value]
    );
  };

  return (
    <ScrollView
      style={{
        backgroundColor: theme.background,
      }}
      contentContainerStyle={styles.addContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}

      <View style={styles.screenTitleRow}>
        <Pressable>
          <Ionicons
            name="arrow-back"
            size={23}
            color={theme.text}
          />
        </Pressable>

        <Text
          style={[
            styles.screenTitle,
            { color: theme.text },
          ]}
        >
          Add Reminder
        </Text>

        <View style={{ width: 23 }} />
      </View>

      {/* Upload */}

      <LinearGradient
        colors={
          theme.dark
            ? ["#181528", "#171322"]
            : ["#FAF8FF", "#FFFFFF"]
        }
        style={[
          styles.uploadBox,
          { borderColor: "#BBA8FF" },
        ]}
      >
        <View style={styles.uploadIcon}>
          <Ionicons
            name="cloud-upload-outline"
            size={31}
            color="#7655FF"
          />
        </View>

        <Text
          style={[
            styles.uploadTitle,
            { color: theme.text },
          ]}
        >
          Scan / Upload Document
        </Text>

        <Text
          style={[
            styles.uploadDescription,
            { color: theme.secondaryText },
          ]}
        >
          Upload a bill, warranty, policy or any
          document. LifeOS will extract details
          automatically.
        </Text>

        <Pressable style={styles.uploadButton}>
          <Text style={styles.uploadButtonText}>
            Upload Now
          </Text>
        </Pressable>

        <Text
          style={[
            styles.uploadFormats,
            { color: theme.secondaryText },
          ]}
        >
          PDF, JPG, PNG up to 10MB
        </Text>
      </LinearGradient>

      {/* Divider */}

      <View style={styles.orRow}>
        <View style={styles.orLine} />

        <Text
          style={[
            styles.orLabel,
            { color: theme.secondaryText },
          ]}
        >
          or fill the details below
        </Text>

        <View style={styles.orLine} />
      </View>

      {/* Title */}

      <FormField
        label="Title"
        placeholder="e.g. Car Insurance"
        theme={theme}
      />

      {/* Category */}

      <FormField
        label="Category"
        placeholder="Choose category"
        theme={theme}
        icon="chevron-down"
      />

      {/* Due Date */}

      <FormField
        label="Due Date"
        placeholder="Select date"
        theme={theme}
        icon="calendar-outline"
      />

      {/* Reminder Schedule */}

      <Text
        style={[
          styles.formLabel,
          { color: theme.text },
        ]}
      >
        Reminder Schedule
      </Text>

      <Text
        style={[
          styles.formHint,
          { color: theme.secondaryText },
        ]}
      >
        Choose when you want to be reminded
      </Text>

      <ReminderOption
        label="30 days before"
        active={selected.includes("30")}
        onPress={() => toggleReminder("30")}
        theme={theme}
      />

      <ReminderOption
        label="7 days before"
        active={selected.includes("7")}
        onPress={() => toggleReminder("7")}
        theme={theme}
      />

      <ReminderOption
        label="1 day before"
        active={selected.includes("1")}
        onPress={() => toggleReminder("1")}
        theme={theme}
      />

      <ReminderOption
        label="Custom"
        active={selected.includes("custom")}
        onPress={() => toggleReminder("custom")}
        theme={theme}
      />

      {/* Notes */}

      <FormField
        label="Notes (Optional)"
        placeholder="Add any notes here..."
        theme={theme}
        multiline
      />

      {/* Save */}

      <Pressable style={styles.saveButton}>
        <Text style={styles.saveButtonText}>
          Save Reminder
        </Text>
      </Pressable>

      <View style={{ height: 80 }} />
    </ScrollView>
  );
}


/* =========================================================
   FORM FIELD
   ========================================================= */

function FormField({
  label,
  placeholder,
  theme,
  icon,
  multiline = false,
}) {
  return (
    <View style={styles.formGroup}>
      <Text
        style={[
          styles.formLabel,
          { color: theme.text },
        ]}
      >
        {label}
      </Text>

      <View
        style={[
          styles.formInput,
          {
            backgroundColor: theme.card,
            borderColor: theme.border,
          },
          multiline && styles.multiline,
        ]}
      >
        <TextInput
          placeholder={placeholder}
          placeholderTextColor={theme.secondaryText}
          multiline={multiline}
          style={[
            styles.formInputText,
            { color: theme.text },
            multiline && {
              textAlignVertical: "top",
            },
          ]}
        />

        {icon && (
          <Ionicons
            name={icon}
            size={19}
            color={theme.secondaryText}
          />
        )}
      </View>
    </View>
  );
}


/* =========================================================
   REMINDER OPTION
   ========================================================= */

function ReminderOption({
  label,
  active,
  onPress,
  theme,
}) {
  return (
    <Pressable
      onPress={onPress}
      style={styles.optionRow}
    >
      <View
        style={[
          styles.checkbox,
          active && styles.checkboxActive,
          !active && {
            borderColor: theme.border,
          },
        ]}
      >
        {active && (
          <Ionicons
            name="checkmark"
            size={14}
            color="#FFFFFF"
          />
        )}
      </View>

      <Text
        style={[
          styles.optionText,
          { color: theme.text },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}