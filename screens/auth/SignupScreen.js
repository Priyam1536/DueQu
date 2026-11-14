import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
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
import {
  signUpWithEmail,
  signInWithGoogle,
} from "../../services/authService";

const { width } = Dimensions.get("window");

// Modern Non-AI Palette (Unified)
const PRIMARY = "#5B45FF"; // Electric Royal Indigo
const BACKGROUND = "#FAF9FC"; // Titanium Alabaster
const TEXT_PRIMARY = "#0E0E14"; // Jet Obsidian
const TEXT_SECONDARY = "#5C586B"; // Refined Slate
const TEXT_MUTED = "#8E8A9C";
const BORDER = "#E6E2EE";
const GREEN = "#10B981"; // Emerald
const CARD_BG = "#FFFFFF";

export default function SignupScreen({ onLogin }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  const passwordHasLength = password.length >= 8;
  const passwordHasNumber = /\d/.test(password);
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  const validAccount =
    name.trim().length >= 2 &&
    email.trim().length > 0 &&
    passwordHasLength &&
    passwordHasNumber &&
    passwordsMatch;

  /* =====================================================
     CREATE ACCOUNT
  ===================================================== */
  const handleCreateAccount = async () => {
    if (!validAccount) {
      Alert.alert(
        "Complete your details",
        "Please fill in all fields correctly."
      );
      return;
    }

    if (loading) return;

    try {
      setLoading(true);
      await signUpWithEmail({
        email: email.trim().toLowerCase(),
        password,
        name: name.trim(),
      });

      Alert.alert(
        "Account created!",
        "Please check your email inbox to verify your account.",
        [{ text: "Sign In", onPress: onLogin }]
      );
    } catch (error) {
      console.error("Signup error:", error);
      Alert.alert(
        "Couldn't create account",
        error?.message || "Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /* =====================================================
     GOOGLE SIGN UP
  ===================================================== */
  const handleGoogle = async () => {
    if (googleLoading) return;

    try {
      setGoogleLoading(true);
      await signInWithGoogle();
      onLogin?.();
    } catch (error) {
      console.error("Google signup error:", error);
      Alert.alert(
        "Google sign up failed",
        error?.message || "Please try again."
      );
    } finally {
      setGoogleLoading(false);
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
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          {/* Heading */}
          <View style={styles.headingArea}>
            <Text style={styles.heading}>Create account 🌱</Text>
            <Text style={styles.quote}>
              Set things once. Let LifeOS remember.
            </Text>
          </View>

          {/* Mode Switcher */}
          <View style={styles.modeSwitch}>
            <Pressable
              style={styles.modeInactive}
              onPress={onLogin}
              hitSlop={8}
            >
              <Text style={styles.modeInactiveText}>Sign In</Text>
            </Pressable>

            <View style={styles.modeActive}>
              <Text style={styles.modeActiveText}>Sign Up</Text>
            </View>
          </View>

          {/* Full Name */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Full name</Text>
            <View
              style={[
                styles.inputBox,
                focusedField === "name" && styles.inputBoxFocused,
              ]}
            >
              <Ionicons
                name="person-outline"
                size={19}
                color={focusedField === "name" ? PRIMARY : TEXT_MUTED}
              />
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={TEXT_MUTED}
                autoCapitalize="words"
                returnKeyType="next"
                style={styles.input}
                onFocus={() => setFocusedField("name")}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>

          {/* Email */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <View
              style={[
                styles.inputBox,
                focusedField === "email" && styles.inputBoxFocused,
              ]}
            >
              <Ionicons
                name="mail-outline"
                size={19}
                color={focusedField === "email" ? PRIMARY : TEXT_MUTED}
              />
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                placeholderTextColor={TEXT_MUTED}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                style={styles.input}
                onFocus={() => setFocusedField("email")}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Password</Text>
            <View
              style={[
                styles.inputBox,
                focusedField === "password" && styles.inputBoxFocused,
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={19}
                color={focusedField === "password" ? PRIMARY : TEXT_MUTED}
              />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Create a password"
                placeholderTextColor={TEXT_MUTED}
                secureTextEntry={!showPassword}
                returnKeyType="next"
                style={styles.input}
                onFocus={() => setFocusedField("password")}
                onBlur={() => setFocusedField(null)}
              />
              <Pressable
                onPress={() => setShowPassword(!showPassword)}
                hitSlop={10}
              >
                <Ionicons
                  name={showPassword ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color={TEXT_MUTED}
                />
              </Pressable>
            </View>

            {/* Password Validation Hints */}
            <View style={styles.requirements}>
              <Requirement
                valid={passwordHasLength}
                text="At least 8 characters"
              />
              <Requirement
                valid={passwordHasNumber}
                text="At least one number"
              />
            </View>
          </View>

          {/* Confirm Password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Confirm password</Text>
            <View
              style={[
                styles.inputBox,
                confirmPassword.length > 0 &&
                  !passwordsMatch &&
                  styles.inputError,
                focusedField === "confirm" && styles.inputBoxFocused,
              ]}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={19}
                color={
                  confirmPassword.length > 0 && passwordsMatch
                    ? GREEN
                    : focusedField === "confirm"
                    ? PRIMARY
                    : TEXT_MUTED
                }
              />
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Repeat your password"
                placeholderTextColor={TEXT_MUTED}
                secureTextEntry={!showConfirmPassword}
                returnKeyType="done"
                onSubmitEditing={handleCreateAccount}
                style={styles.input}
                onFocus={() => setFocusedField("confirm")}
                onBlur={() => setFocusedField(null)}
              />
              <Pressable
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                hitSlop={10}
              >
                <Ionicons
                  name={showConfirmPassword ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color={TEXT_MUTED}
                />
              </Pressable>
            </View>
          </View>

          {/* Create CTA Button */}
          <Pressable
            style={({ pressed }) => [
              styles.primaryButton,
              !validAccount && styles.primaryButtonDisabled,
              pressed && validAccount && styles.primaryButtonPressed,
            ]}
            disabled={!validAccount || loading}
            onPress={handleCreateAccount}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.primaryButtonText}>Create Account</Text>
                <Ionicons
                  name="arrow-forward"
                  size={19}
                  color="#FFFFFF"
                />
              </>
            )}
          </Pressable>

          {/* Divider */}
          <View style={styles.dividerRow}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>or continue with</Text>
            <View style={styles.divider} />
          </View>

          {/* Google Button */}
          <Pressable
            style={({ pressed }) => [
              styles.googleButton,
              googleLoading && styles.googleDisabled,
              pressed && styles.googleButtonPressed,
            ]}
            onPress={handleGoogle}
            disabled={googleLoading}
          >
            {googleLoading ? (
              <ActivityIndicator color={PRIMARY} />
            ) : (
              <>
                <Image
                  source={require("../../assets/google.png")}
                  style={styles.googleLogo}
                />
                <Text style={styles.googleText}>Continue with Google</Text>
              </>
            )}
          </Pressable>

          {/* Bottom Link to Sign In */}
          <View style={styles.bottomLinkRow}>
            <Text style={styles.bottomLinkText}>Already have an account?</Text>
            <Pressable onPress={onLogin} hitSlop={8}>
              <Text style={styles.bottomLinkAccent}>Sign in</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Requirement({ valid, text }) {
  return (
    <View style={styles.reqRow}>
      <Ionicons
        name={valid ? "checkmark-circle" : "ellipse-outline"}
        size={14}
        color={valid ? GREEN : TEXT_MUTED}
      />
      <Text style={[styles.reqText, valid && styles.reqTextValid]}>
        {text}
      </Text>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 26,
    paddingTop: 32,
    paddingBottom: 28,
  },

  headingArea: {
    alignItems: "center",
    marginTop: 10,
    marginBottom: 6,
  },
  heading: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    color: TEXT_PRIMARY,
    letterSpacing: -1.2,
    textAlign: "center",
  },
  quote: {
    marginTop: 6,
    maxWidth: 290,
    fontSize: 14,
    lineHeight: 20,
    fontStyle: "italic",
    fontWeight: "500",
    color: TEXT_SECONDARY,
    textAlign: "center",
  },

  /* Mode Switcher */
  modeSwitch: {
    flexDirection: "row",
    alignSelf: "center",
    width: 224,
    height: 44,
    padding: 3,
    marginTop: 20,
    borderRadius: 24,
    backgroundColor: "rgba(230, 224, 242, 0.75)",
  },
  modeActive: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
    backgroundColor: TEXT_PRIMARY,
  },
  modeActiveText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.1,
  },
  modeInactive: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 21,
  },
  modeInactiveText: {
    fontSize: 13,
    fontWeight: "600",
    color: TEXT_SECONDARY,
    letterSpacing: -0.1,
  },

  /* Fields */
  fieldGroup: {
    marginTop: 14,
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
  inputError: {
    borderColor: "#EF4444",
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

  requirements: {
    marginTop: 7,
    flexDirection: "row",
    columnGap: 14,
  },
  reqRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  reqText: {
    marginLeft: 5,
    fontSize: 11,
    color: TEXT_MUTED,
    fontWeight: "500",
  },
  reqTextValid: {
    color: GREEN,
    fontWeight: "600",
  },

  /* CTA Button */
  primaryButton: {
    height: 56,
    borderRadius: 28,
    marginTop: 20,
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
  primaryButtonDisabled: {
    opacity: 0.50,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: -0.2,
  },

  /* Divider */
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 18,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: "#E6E2EE",
  },
  dividerText: {
    marginHorizontal: 10,
    fontSize: 11,
    color: TEXT_MUTED,
    fontWeight: "500",
  },

  /* Google Button */
  googleButton: {
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: CARD_BG,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#251849",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  googleButtonPressed: {
    backgroundColor: "#F7F5FC",
  },
  googleDisabled: {
    opacity: 0.65,
  },
  googleLogo: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  googleText: {
    fontSize: 13,
    fontWeight: "600",
    color: TEXT_PRIMARY,
  },

  /* Bottom Link */
  bottomLinkRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
  },
  bottomLinkText: {
    fontSize: 12,
    color: TEXT_SECONDARY,
    fontWeight: "500",
  },
  bottomLinkAccent: {
    marginLeft: 6,
    fontSize: 12,
    fontWeight: "700",
    color: PRIMARY,
  },
});
