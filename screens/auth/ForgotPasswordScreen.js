import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { sendPasswordResetEmail } from "../../services/authService";

const { width } = Dimensions.get("window");

// Modern Non-AI Palette (Unified)
const PRIMARY = "#5B45FF"; // Electric Royal Indigo
const BACKGROUND = "#FAF9FC"; // Titanium Alabaster
const TEXT_PRIMARY = "#0E0E14"; // Jet Obsidian
const TEXT_SECONDARY = "#5C586B"; // Refined Slate
const TEXT_MUTED = "#8E8A9C";
const BORDER = "#E6E2EE";
const CARD_BG = "#FFFFFF";

export default function ForgotPasswordScreen({ onBack }) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const handleReset = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      Alert.alert(
        "Email required",
        "Enter the email associated with your LifeOS account."
      );
      return;
    }

    try {
      setLoading(true);
      await sendPasswordResetEmail(cleanEmail);
      setSent(true);
    } catch (error) {
      console.error("Password reset error:", error);
      Alert.alert(
        "Couldn't send reset email",
        error?.message || "Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      {/* Cohesive Ambient Canvas */}
      <View style={styles.topBlob} />
      <View style={styles.bottomBlob} />

      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Back Button */}
          <Pressable
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.backButtonPressed,
            ]}
            onPress={onBack}
            hitSlop={12}
          >
            <Ionicons name="arrow-back" size={20} color={TEXT_PRIMARY} />
          </Pressable>

          {!sent ? (
            <>
              {/* Heading */}
              <View style={styles.headingArea}>
                <Text style={styles.heading}>Reset password 🔐</Text>
                <Text style={styles.subheading}>
                  Enter the email associated with your LifeOS account and we'll
                  send you recovery instructions.
                </Text>
              </View>

              {/* Email Input */}
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Email</Text>
                <View
                  style={[
                    styles.inputBox,
                    isFocused && styles.inputBoxFocused,
                  ]}
                >
                  <Ionicons
                    name="mail-outline"
                    size={19}
                    color={isFocused ? PRIMARY : TEXT_MUTED}
                  />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor={TEXT_MUTED}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    returnKeyType="done"
                    onSubmitEditing={handleReset}
                    style={styles.input}
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                  />
                </View>
              </View>

              {/* Submit Button */}
              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  loading && styles.disabledButton,
                  pressed && styles.primaryButtonPressed,
                ]}
                onPress={handleReset}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text style={styles.primaryButtonText}>
                      Send Reset Instructions
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={19}
                      color="#FFFFFF"
                    />
                  </>
                )}
              </Pressable>
            </>
          ) : (
            /* Sent Confirmation View */
            <View style={styles.successCard}>
              <View style={styles.successIconWrap}>
                <Ionicons
                  name="mail-open-outline"
                  size={36}
                  color={PRIMARY}
                />
              </View>

              <Text style={styles.successTitle}>Check your inbox</Text>
              <Text style={styles.successBody}>
                We sent a password reset link to{"\n"}
                <Text style={styles.successEmail}>{email}</Text>
              </Text>

              <Pressable
                style={styles.primaryButton}
                onPress={onBack}
              >
                <Text style={styles.primaryButtonText}>Back to Sign In</Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/* =====================================================
   STYLES
===================================================== */
const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BACKGROUND,
    overflow: "hidden",
  },

  /* Cohesive Ambient Blobs */
  topBlob: {
    position: "absolute",
    width: width * 0.72,
    height: width * 0.50,
    top: -width * 0.22,
    right: -width * 0.20,
    backgroundColor: "rgba(91, 69, 255, 0.20)",
    borderBottomLeftRadius: width,
  },
  bottomBlob: {
    position: "absolute",
    width: width * 0.65,
    height: width * 0.48,
    bottom: -width * 0.24,
    left: -width * 0.22,
    backgroundColor: "rgba(91, 69, 255, 0.16)",
    borderTopRightRadius: width,
  },

  keyboard: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 26,
    paddingTop: 36,
    paddingBottom: 28,
  },

  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: CARD_BG,
    borderWidth: 1,
    borderColor: BORDER,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
    shadowColor: "#251849",
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  backButtonPressed: {
    backgroundColor: "#F2EFF8",
  },

  headingArea: {
    marginBottom: 20,
  },
  heading: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    color: TEXT_PRIMARY,
    letterSpacing: -1.2,
  },
  subheading: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 22,
    color: TEXT_SECONDARY,
    fontWeight: "500",
  },

  fieldGroup: {
    marginTop: 10,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: "#2C2838",
    marginBottom: 6,
    letterSpacing: -0.1,
  },
  inputBox: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD_BG,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    shadowColor: "#251849",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  inputBoxFocused: {
    borderColor: PRIMARY,
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  input: {
    flex: 1,
    marginLeft: 10,
    marginRight: 8,
    paddingVertical: 0,
    fontSize: 14,
    color: TEXT_PRIMARY,
    fontWeight: "500",
  },

  primaryButton: {
    height: 56,
    borderRadius: 28,
    marginTop: 24,
    backgroundColor: TEXT_PRIMARY,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    columnGap: 10,
    shadowColor: TEXT_PRIMARY,
    shadowOpacity: 0.18,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  primaryButtonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  disabledButton: {
    opacity: 0.65,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },

  /* Success View */
  successCard: {
    alignItems: "center",
    paddingVertical: 20,
  },
  successIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(91, 69, 255, 0.10)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: "800",
    color: TEXT_PRIMARY,
    letterSpacing: -0.6,
  },
  successBody: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 22,
    color: TEXT_SECONDARY,
    textAlign: "center",
    marginBottom: 20,
  },
  successEmail: {
    color: TEXT_PRIMARY,
    fontWeight: "700",
  },
});
